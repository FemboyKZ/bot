const { embedLength } = require("discord.js");
const { getSystem } = require("./systemConfig.js");
const { fkzEmbed } = require("./embeds.js");

// Discord's per-message limits.
const MAX_EMBEDS = 10;
const MAX_EMBED_TOTAL = 6000;
const BATCH_DELAY = 1000;

const queues = new Map();
const warnedMissing = new Set();

// The channel set with /audit-logs setup, or null if unset or gone.
async function getAuditChannel(guild, client) {
	if (!guild) return null;
	const data = await getSystem(guild.id, "audit-logs");
	if (!data?.Channel) return null;
	const channel = client.channels.cache.get(data.Channel) ?? null;
	// Warn once per missing channel; logs would otherwise vanish silently.
	if (!channel && !warnedMissing.has(data.Channel)) {
		warnedMissing.add(data.Channel);
		const text = `Audit log channel ${data.Channel} in ${guild.name} (${guild.id}) is gone; run /audit-logs setup again.`;
		console.warn(text);
		await getBotLogChannel(client)
			?.send(text)
			.catch(() => {});
	}
	return channel;
}

// For events with no guild of their own to log into (bot joining/leaving).
function getBotLogChannel(client) {
	const id = process.env.LOGS_CHAT_ID;
	return id ? (client.channels.cache.get(id) ?? null) : null;
}

// Embed-only payloads are batched for a second so bursts stay under rate limits and resolve to null;
// payloads with files go out at once and resolve to the sent message (null on failure). Never throws.
async function sendAudit(channel, payload) {
	if (!channel) return null;
	if (!payload.files?.length) {
		enqueue(channel, payload.embeds);
		return null;
	}
	await flush(channel.id);
	return channel.send(payload).catch((error) => {
		console.error("Audit log send failed:", error);
		return null;
	});
}

function enqueue(channel, embeds) {
	let queue = queues.get(channel.id);
	if (!queue) {
		queue = {
			channel,
			embeds: [],
			timer: setTimeout(() => flush(channel.id), BATCH_DELAY),
		};
		queues.set(channel.id, queue);
	}
	queue.embeds.push(...embeds);
}

async function flush(channelId) {
	const queue = queues.get(channelId);
	if (!queue) return;
	queues.delete(channelId);
	clearTimeout(queue.timer);

	let batch = [];
	let size = 0;
	const sendBatch = async () => {
		if (!batch.length) return;
		await queue.channel
			.send({ embeds: batch })
			.catch((error) => console.error("Audit log send failed:", error));
		batch = [];
		size = 0;
	};
	for (const embed of queue.embeds) {
		const length = embedLength(embed.data ?? embed);
		if (batch.length === MAX_EMBEDS || size + length > MAX_EMBED_TOTAL) {
			await sendBatch();
		}
		batch.push(embed);
		size += length;
	}
	await sendBatch();
}

// Sends everything still queued; called on shutdown.
function flushAudits() {
	return Promise.all([...queues.keys()].map(flush));
}

async function logAudit(guild, client, embed) {
	const channel = await getAuditChannel(guild, client);
	if (channel) await sendAudit(channel, { embeds: [embed] });
}

async function logBotGuild(guild, client, joined) {
	const channel = getBotLogChannel(client);
	if (!channel) return;
	const owner = await client.users.fetch(guild.ownerId).catch(() => null);
	const embed = fkzEmbed()
		.setColor(joined ? "Green" : "Red")
		.setTitle(`FKZ Bot has ${joined ? "joined a new" : "left a"} server.`)
		.addFields([
			{ name: "Server", value: `> ${guild.name}` },
			{ name: "Server Membercount", value: `> ${guild.memberCount}` },
			{
				name: "Server Owner",
				value: `> ${owner?.username || "Unknown"} / ${guild.ownerId}`,
			},
			{
				name: "Server Age",
				value: `> <t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
			},
		])
		.setFooter({ text: `Guild ${joined ? "Joined" : "Left"} - ${guild.id}` });
	await channel.send({ embeds: [embed] });
}

module.exports = {
	getAuditChannel,
	getBotLogChannel,
	sendAudit,
	flushAudits,
	logAudit,
	logBotGuild,
};
