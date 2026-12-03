const { Events } = require("discord.js");
const logs = require("../../../schemas/events/bans.js");

module.exports = {
	name: Events.GuildBanAdd,
	async execute(ban, _client) {
		// Visible audit logging is handled by guildAuditLogEntryCreate.
		// The gateway event carries no reason, so fetch the ban for it.
		const full = await ban.fetch(true).catch(() => ban);
		await logs.updateOne(
			{ Guild: ban.guild.id, User: ban.user.id },
			{
				$set: { Reason: full.reason ?? null },
				$setOnInsert: { Created: new Date() },
			},
			{ upsert: true },
		);
	},
};
