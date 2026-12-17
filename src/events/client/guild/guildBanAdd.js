const { Events } = require("discord.js");
const logs = require("../../../schemas/events/bans.js");
const { banDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.GuildBanAdd,
	async execute(ban, _client) {
		// Visible audit logging is handled by guildAuditLogEntryCreate.
		// The gateway event carries no reason, so fetch the ban for it.
		const full = await ban.fetch(true).catch(() => ban);
		await logs.updateOne(
			{ Guild: ban.guild.id, User: ban.user.id },
			{ $set: banDoc(full), $setOnInsert: { Created: new Date() } },
			{ upsert: true },
		);
	},
};
