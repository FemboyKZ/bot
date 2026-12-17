const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { scheduledEventUserEmbed } = require("../../../utils/auditEmbeds.js");

module.exports = {
	name: Events.GuildScheduledEventUserAdd,
	async execute(event, user, client) {
		await logAudit(
			event.guild,
			client,
			scheduledEventUserEmbed("Scheduled Event - User Interested", event, user),
		);
	},
};
