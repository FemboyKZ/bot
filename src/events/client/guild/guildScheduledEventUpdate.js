const { Events, GuildScheduledEventStatus } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { changeField } = require("../../../utils/fields.js");

const STATUS = {
	[GuildScheduledEventStatus.Scheduled]: "Scheduled",
	[GuildScheduledEventStatus.Active]: "Active",
	[GuildScheduledEventStatus.Completed]: "Completed",
	[GuildScheduledEventStatus.Canceled]: "Canceled",
};

module.exports = {
	name: Events.GuildScheduledEventUpdate,
	async execute(oldGuildScheduledEvent, newGuildScheduledEvent, client) {
		const oldE = oldGuildScheduledEvent;
		const newE = newGuildScheduledEvent;
		if (!newE?.guild) return;

		const timestamp = (ms) => `<t:${Math.floor(ms / 1000)}:F>`;
		const location = (e) =>
			e?.channelId ? `<#${e.channelId}>` : e?.entityMetadata?.location;
		const changes = [
			changeField("Name", oldE?.name, newE.name),
			changeField("Description", oldE?.description, newE.description),
			changeField(
				"Status",
				STATUS[oldE?.status] ?? oldE?.status,
				STATUS[newE.status] ?? newE.status,
			),
			changeField(
				"Starts",
				oldE?.scheduledStartTimestamp,
				newE.scheduledStartTimestamp,
				timestamp,
			),
			changeField("Location", location(oldE), location(newE), String),
		].filter(Boolean);

		if (!changes.length) return;

		const channel = await getAuditChannel(newE.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Scheduled Event Updated")
			.setFooter({ text: `FKZ • ID: ${newE.id}` })
			.addFields(changes);

		await sendAudit(channel, { embeds: [embed] });
	},
};
