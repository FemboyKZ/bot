const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { scheduledEventEmbed } = require("../../../utils/auditEmbeds.js");

module.exports = {
	name: Events.GuildScheduledEventDelete,
	async execute(event, client) {
		await logAudit(
			event.guild,
			client,
			scheduledEventEmbed("Scheduled Event Deleted", event),
		);
	},
};
