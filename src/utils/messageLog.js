const { setTimeout: sleep } = require("timers/promises");
const {
	AuditLogEvent,
	PermissionFlagsBits,
	MessageType,
	AttachmentBuilder,
	StickerFormatType,
} = require("discord.js");
const { FIELD_MAX, codeBlock } = require("./fields.js");

// Discord per-message attachment cap.
const MAX_REHOST_FILES = 10;
// Unboosted guild upload limit; also caps memory spent buffering files.
const UPLOAD_LIMIT = 10 * 1024 * 1024;
// Discord writes the audit-log entry a moment after the delete event.
const AUDIT_LOG_DELAY = 2_000;
// An unseen entry older than this before the delete predates tracking.
const AUDIT_LOG_SLACK = 10_000;
// Older tracked counts may have grown from deletes nobody looked up.
const AUDIT_STATE_TTL = 60_000;

function isLoggable(message) {
	return (
		!message.partial &&
		Boolean(message.guild) &&
		!message.webhookId &&
		message.author.id !== message.client.user.id
	);
}

function hasLoggableContent(message) {
	return (
		message.content.length > 0 ||
		message.attachments.size > 0 ||
		message.stickers.size > 0
	);
}

function messageRecord(message) {
	const isReply = message.type === MessageType.Reply;
	return {
		User: message.author.id,
		Channel: message.channelId,
		ReplyTo: isReply ? (message.reference?.messageId ?? null) : null,
		ReplyToUser: isReply ? (message.mentions.repliedUser?.id ?? null) : null,
		Created: message.createdAt,
	};
}

function deletionUpdate(message, archive = null) {
	return {
		$set: { Images: mediaUrls(message), Archive: archive, Deleted: new Date() },
		$push: { Content: message.content || "[no text - media only]" },
		$setOnInsert: messageRecord(message),
	};
}

const IMAGE_STICKER_FORMATS = new Set([
	StickerFormatType.PNG,
	StickerFormatType.APNG,
	StickerFormatType.GIF,
]);

// Urls keep the signed ?ex=&is=&hm= params; Discord rejects them without.
function collectMedia(message) {
	const media = [];

	for (const a of message.attachments.values()) {
		media.push({
			name: a.name || "attachment",
			url: a.url,
			size: a.size ?? null,
			// width alone is not enough: videos have dimensions too.
			isImage: a.contentType
				? a.contentType.startsWith("image/")
				: /\.(png|jpe?g|gif|webp)$/i.test(a.name ?? ""),
			spoiler: a.spoiler ?? false,
		});
	}

	for (const s of message.stickers.values()) {
		media.push({
			name: `${s.name} (sticker)`,
			url: s.url,
			size: null,
			isImage: IMAGE_STICKER_FORMATS.has(s.format),
			spoiler: false,
		});
	}

	return media;
}

function mediaUrls(message) {
	return collectMedia(message).map((m) => m.url);
}

function previewImageUrl(media) {
	return media.find((m) => m.isImage && !m.spoiler)?.url || null;
}

// Author and channel fields shared by the delete and edit logs.
function authorFields(message) {
	return [
		{
			name: "Author",
			value: `<@${message.author.id}> - \`${message.author.username}\``,
			inline: true,
		},
		{ name: "Channel", value: `<#${message.channel.id}>`, inline: true },
	];
}

function contentValue(content) {
	return content ? codeBlock(content, FIELD_MAX) : "`No text content.`";
}

// Markdown links keep the visible text short; the long signed url stays clickable.
function attachmentsField(media) {
	if (!media.length) return null;

	const lines = [];
	let used = 0;
	let shown = 0;

	for (const m of media) {
		const icon = m.isImage ? "IMG" : "FILE";
		const spoiler = m.spoiler ? " ‖spoiler‖" : "";
		const saved = m.rehosted ? " · saved" : "";
		const line = `${icon} [${m.name}](${m.url})${spoiler}${saved}`;
		// +1 for the joining newline.
		if (used + line.length + 1 > FIELD_MAX) break;
		lines.push(line);
		used += line.length + 1;
		shown++;
	}

	const remaining = media.length - shown;
	if (remaining > 0) lines.push(`+${remaining} more`);

	return { name: "Attachments", value: lines.join("\n"), inline: false };
}

// Pins and crossposts also set `reference` but aren't replies.
async function resolveReply(message) {
	if (message.type !== MessageType.Reply || !message.reference?.messageId)
		return null;

	const ref = await message.fetchReference().catch(() => null);
	const guildId = message.reference.guildId || message.guild?.id;
	const channelId = message.reference.channelId;
	const jump = `https://discord.com/channels/${guildId}/${channelId}/${message.reference.messageId}`;

	return {
		messageId: message.reference.messageId,
		userId: ref?.author?.id ?? null,
		username: ref?.author?.username ?? null,
		jump,
	};
}

function replyField(reply) {
	if (!reply) return null;
	const who = reply.userId
		? `<@${reply.userId}> - \`${reply.username}\``
		: "`unknown / deleted user`";
	return {
		name: "Reply To",
		value: `${who}\n[jump to replied message](${reply.jump})`,
		inline: false,
	};
}

const executorLookups = new Map();

// Deleter's id, null for the author (only others' deletes are audited),
// undefined if it can't be told. Shared with the ghost-ping check.
function findDeleteExecutor(message) {
	let lookup = executorLookups.get(message.id);
	if (!lookup) {
		lookup = lookupDeleteExecutor(message, Date.now());
		executorLookups.set(message.id, lookup);
		setTimeout(() => executorLookups.delete(message.id), 60_000);
	}
	return lookup;
}

// guildId -> { queue, fetchedAt, entries: Map(entryId -> tracked entry) }
const auditStates = new Map();

async function lookupDeleteExecutor(message, deletedAt) {
	const { guild } = message;
	if (!guild.members.me?.permissions.has(PermissionFlagsBits.ViewAuditLog)) {
		return undefined;
	}
	await sleep(AUDIT_LOG_DELAY);

	let state = auditStates.get(guild.id);
	if (!state) {
		state = { queue: Promise.resolve(), fetchedAt: 0, entries: null };
		auditStates.set(guild.id, state);
	}
	// One at a time per guild, so each delete claims its own share of a count.
	const result = state.queue.then(() =>
		claimDeleteEntry(state, message, deletedAt),
	);
	state.queue = result.catch(() => {});
	return result;
}

// Discord folds repeat deletes (same executor, author and channel) into one entry.
async function claimDeleteEntry(state, message, deletedAt) {
	// A fetch from after this delete's entry was due can be reused.
	if (state.fetchedAt < deletedAt + AUDIT_LOG_DELAY) {
		const logs = await message.guild
			.fetchAuditLogs({ type: AuditLogEvent.MessageDelete, limit: 50 })
			.catch(() => null);
		if (!logs) return undefined;
		const known =
			Date.now() - state.fetchedAt < AUDIT_STATE_TTL ? state.entries : null;
		state.entries = trackEntries(known, logs.entries, deletedAt);
		state.fetchedAt = Date.now();
	}

	let unknown = false;
	for (const entry of state.entries.values()) {
		if (
			entry.targetId !== message.author.id ||
			entry.channelId !== message.channelId
		) {
			continue;
		}
		if (entry.unclaimed > 0) {
			entry.unclaimed -= 1;
			return entry.executorId;
		}
		if (entry.unclaimed === null) unknown = true;
	}
	return unknown ? undefined : null;
}

// `unclaimed` is null for an entry whose count predates tracking.
function trackEntries(known, fetched, deletedAt) {
	const entries = new Map();
	for (const entry of fetched.values()) {
		const count = entry.extra?.count ?? 1;
		const previous = known?.get(entry.id);
		let unclaimed = null;
		if (previous) {
			unclaimed =
				previous.unclaimed === null
					? null
					: previous.unclaimed + count - previous.count;
		} else if (known || entry.createdTimestamp >= deletedAt - AUDIT_LOG_SLACK) {
			unclaimed = count;
		}
		entries.set(entry.id, {
			count,
			unclaimed,
			executorId: entry.executorId,
			targetId: entry.targetId,
			channelId: entry.extra?.channel?.id,
		});
	}
	return entries;
}

// Plain-text log of messages, oldest first (bulk deletes, ticket transcripts).
function transcript(messages) {
	return [...messages]
		.filter((m) => !m.partial)
		.sort((a, b) => a.createdTimestamp - b.createdTimestamp)
		.map((m) => {
			const embeds = m.embeds.map((e) =>
				[
					e.title,
					e.description,
					...e.fields.map((f) => `${f.name}: ${f.value}`),
				]
					.filter(Boolean)
					.join(" | "),
			);
			const files = m.attachments.map((a) => a.url);
			const text = [m.content, ...embeds, ...files].filter(Boolean).join(" ");
			return `[${m.createdAt.toISOString()}] ${m.author.username} (${m.author.id}): ${text}`;
		})
		.join("\n");
}

function safeFileName(name, i) {
	const cleaned = (name || "file")
		.replace(/[^\w.-]+/g, "_")
		.replace(/^_+/, "")
		.slice(-80);
	return `${i}_${cleaned || "file"}`;
}

async function download(url) {
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
		if (!res.ok) return null;
		if (Number(res.headers.get("content-length")) > UPLOAD_LIMIT) return null;
		return Buffer.from(await res.arrayBuffer());
	} catch {
		return null; // network error / aborted
	}
}

// Re-hosts media so the audit message keeps a copy after the original is purged.
// That copy's url expires (~24h) too: link the audit message instead.
// Tags re-hosted `media` items in place with `rehosted`.
async function prepareMediaUpload(media) {
	// Attachment sizes are known up front, so most of the budget is settled before fetching.
	const picked = [];
	let reserved = 0;
	for (const [i, m] of media.entries()) {
		if (picked.length >= MAX_REHOST_FILES) break;
		if (m.size != null && reserved + m.size > UPLOAD_LIMIT) continue;
		reserved += m.size ?? 0;
		picked.push([i, m]);
	}
	const buffers = await Promise.all(picked.map(([, m]) => download(m.url)));

	const files = [];
	let previewName = null;
	let used = 0;
	for (const [j, [i, m]] of picked.entries()) {
		const buf = buffers[j];
		// Sticker sizes are only known now.
		if (!buf || used + buf.length > UPLOAD_LIMIT) continue;
		used += buf.length;

		const name = safeFileName(m.name, i);
		const file = new AttachmentBuilder(buf, { name });
		if (m.spoiler) file.setSpoiler(true);
		files.push(file);

		m.rehosted = true;
		if (!previewName && m.isImage && !m.spoiler) previewName = name;
	}

	return { files, previewName };
}

module.exports = {
	isLoggable,
	hasLoggableContent,
	messageRecord,
	deletionUpdate,
	collectMedia,
	mediaUrls,
	previewImageUrl,
	authorFields,
	contentValue,
	attachmentsField,
	resolveReply,
	replyField,
	findDeleteExecutor,
	prepareMediaUpload,
	transcript,
};
