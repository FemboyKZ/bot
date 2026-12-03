const {
	AuditLogEvent,
	PermissionFlagsBits,
	MessageType,
	AttachmentBuilder,
	StickerFormatType,
} = require("discord.js");
const { FIELD_MAX } = require("./fields.js");

const MAX_LOGGED_LENGTH = 512;
// Discord per-message attachment cap.
const MAX_REHOST_FILES = 10;
// Fallback upload limit when guild value is unavailable (10 MiB, tier 0).
const DEFAULT_UPLOAD_LIMIT = 10 * 1024 * 1024;

const STICKER_CONTENT_TYPE = {
	[StickerFormatType.PNG]: "image/png",
	[StickerFormatType.APNG]: "image/png",
	[StickerFormatType.GIF]: "image/gif",
	[StickerFormatType.Lottie]: "application/json",
};

/**
 * Collect every media item on a message: attachments + stickers.
 * Full CDN url is preserved (incl. the signed ?ex=&is=&hm= params that
 * Discord now requires) so the stored/linked url stays valid.
 *
 * @returns {{ name: string, url: string, contentType: string|null, size: number|null, isImage: boolean, spoiler: boolean }[]}
 */
function collectMedia(message) {
	const media = [];

	for (const a of message.attachments.values()) {
		media.push({
			name: a.name || "attachment",
			url: a.url,
			contentType: a.contentType || null,
			size: a.size ?? null,
			// width alone is not enough: videos have dimensions too.
			isImage: a.contentType
				? a.contentType.startsWith("image/")
				: /\.(png|jpe?g|gif|webp)$/i.test(a.name ?? ""),
			spoiler: a.spoiler ?? false,
		});
	}

	for (const s of message.stickers.values()) {
		const contentType = STICKER_CONTENT_TYPE[s.format] ?? null;
		media.push({
			name: `${s.name} (sticker)`,
			url: s.url,
			contentType,
			size: null,
			isImage: contentType?.startsWith("image/") ?? false,
			spoiler: false,
		});
	}

	return media;
}

/** Plain url list for DB storage (schema `Images`). */
function mediaUrls(message) {
	return collectMedia(message).map((m) => m.url);
}

/** First displayable image url, for embed `.setImage()` preview. */
function previewImageUrl(media) {
	return media.find((m) => m.isImage && !m.spoiler)?.url || null;
}

/**
 * Build the "Attachments" embed field value. Markdown links keep the visible
 * text short while the (long, signed) url stays clickable. Capped to 1024.
 *
 * @returns {string|null} null when no media
 */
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

	return lines.join("\n");
}

/**
 * Resolve reply info. Only true replies (MessageType.Reply) - pins/crossposts
 * also set `reference` but are not replies.
 *
 * @returns {Promise<{ messageId: string, userId: string|null, username: string|null, jump: string }|null>}
 */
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

/** "Reply To" embed field value, or null. */
function replyField(reply) {
	if (!reply) return null;
	const who = reply.userId
		? `<@${reply.userId}> - \`${reply.username}\``
		: "`unknown / deleted user`";
	return `${who}\n[jump to replied message](${reply.jump})`;
}

const executorLookups = new Map();

// Deleter's id, null for the author (only others' deletes are audited),
// undefined if the audit log is unreadable. Shared with the ghost-ping check.
function findDeleteExecutor(message) {
	let lookup = executorLookups.get(message.id);
	if (!lookup) {
		lookup = lookupDeleteExecutor(message);
		executorLookups.set(message.id, lookup);
		setTimeout(() => executorLookups.delete(message.id), 60_000);
	}
	return lookup;
}

// Discord folds repeat deletes into the first entry, hence the wide window.
async function lookupDeleteExecutor(message) {
	const me = message.guild.members.me;
	if (!me?.permissions.has(PermissionFlagsBits.ViewAuditLog)) return undefined;
	const logs = await message.guild
		.fetchAuditLogs({ type: AuditLogEvent.MessageDelete, limit: 10 })
		.catch(() => null);
	if (!logs) return undefined;
	const entry = logs.entries.find(
		(e) =>
			e.targetId === message.author.id &&
			e.extra?.channel?.id === message.channelId &&
			Date.now() - e.createdTimestamp < 5 * 60_000,
	);
	return entry?.executorId ?? null;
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

// Breaks up ``` in the text so it can't close the block early.
function codeBlock(text) {
	return `\`\`\`${text.replace(/```/g, "`\u200b``")}\`\`\``;
}

/** Filesystem/attachment-safe name, deduped by index. */
function safeFileName(name, i) {
	const cleaned = (name || "file")
		.replace(/[^\w.-]+/g, "_")
		.replace(/^_+/, "")
		.slice(-80);
	return `${i}_${cleaned || "file"}`;
}

/**
 * Download each media item and wrap it as a re-uploadable attachment, so the
 * audit message keeps a copy after the deleted original is purged. Its url is
 * signed and expires (~24h) too: link the audit message, not the file url.
 * Failures (dead url, oversize, >10 files) are skipped, not fatal — the log
 * still posts with whatever re-hosted successfully.
 *
 * The original `media` items are tagged in place: `rehosted` (bool) and
 * `fileName` (the attachment name) so callers can mark them in the field list
 * and point the embed preview at `attachment://<fileName>`.
 *
 * @returns {Promise<{ files: AttachmentBuilder[], previewName: string|null }>}
 */
async function prepareMediaUpload(media, guild) {
	const files = [];
	let previewName = null;
	// The upload limit doubles as the memory budget for all buffered files.
	let budget = guild?.maximumUploadLimit ?? DEFAULT_UPLOAD_LIMIT;

	for (let i = 0; i < media.length; i++) {
		const m = media[i];
		if (files.length >= MAX_REHOST_FILES) break;
		if (m.size != null && m.size > budget) continue; // known-oversize, skip early

		try {
			const res = await fetch(m.url, { signal: AbortSignal.timeout(15_000) });
			if (!res.ok) continue;
			if (Number(res.headers.get("content-length")) > budget) continue;
			const buf = Buffer.from(await res.arrayBuffer());
			if (buf.length > budget) continue; // oversize after download
			budget -= buf.length;

			const name = safeFileName(m.name, i);
			const file = new AttachmentBuilder(buf, { name });
			if (m.spoiler) file.setSpoiler(true);
			files.push(file);

			m.rehosted = true;
			m.fileName = name;
			if (!previewName && m.isImage && !m.spoiler) previewName = name;
		} catch {
			// network error / aborted — leave this item url-only
		}
	}

	return { files, previewName };
}

module.exports = {
	MAX_LOGGED_LENGTH,
	collectMedia,
	mediaUrls,
	previewImageUrl,
	attachmentsField,
	resolveReply,
	replyField,
	codeBlock,
	findDeleteExecutor,
	prepareMediaUpload,
	transcript,
};
