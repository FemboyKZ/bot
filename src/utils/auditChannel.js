const schema = require("../schemas/baseSystem.js");

/**
 * Resolve the configured audit-log channel for a guild (set with
 * /audit-logs setup), or null if logging isn't set up / the channel is gone.
 *
 * @param {import("discord.js").Guild | null | undefined} guild
 * @param {import("discord.js").Client} client
 * @returns {Promise<import("discord.js").GuildTextBasedChannel|null>}
 */
async function getAuditChannel(guild, client) {
	if (!guild) return null;
	const data = await schema.findOne({ Guild: guild.id, ID: "audit-logs" });
	if (!data?.Channel) return null;
	return client.channels.cache.get(data.Channel) ?? null;
}

// For events with no guild of their own to log into (bot joining/leaving).
function getBotLogChannel(client) {
	const id = process.env.LOGS_CHAT_ID;
	return id ? (client.channels.cache.get(id) ?? null) : null;
}

module.exports = { getAuditChannel, getBotLogChannel };
