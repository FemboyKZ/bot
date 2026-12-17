const { Events } = require("discord.js");
const { logBotGuild } = require("../../../utils/auditChannel.js");
const { syncGuildData } = require("../../../utils/syncGuildData.js");

module.exports = {
	name: Events.GuildCreate,
	async execute(guild, client) {
		await logBotGuild(guild, client, true);
		// Startup backfill; also writes the guild record.
		await syncGuildData(guild);
	},
};
