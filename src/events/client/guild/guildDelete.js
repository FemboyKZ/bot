const { Events } = require("discord.js");
const { logBotGuild } = require("../../../utils/auditChannel.js");
const { forgetInvites } = require("../../../utils/invites.js");

module.exports = {
	name: Events.GuildDelete,
	async execute(guild, client) {
		// Stored records stay as history.
		forgetInvites(guild.id);
		await logBotGuild(guild, client, false);
	},
};
