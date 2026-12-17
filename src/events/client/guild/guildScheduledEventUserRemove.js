const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { scheduledEventUserEmbed } = require("../../../utils/auditEmbeds.js");

module.exports = {
	name: Events.GuildScheduledEventUserRemove,
	async execute(event, user, client) {
		await logAudit(
			event.guild,
			client,
			scheduledEventUserEmbed(
				"Scheduled Event - User No Longer Interested",
				event,
				user,
			),
		);
	},
};
