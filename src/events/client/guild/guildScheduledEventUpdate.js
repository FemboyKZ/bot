const { Events, GuildScheduledEventStatus } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

// Mentions and timestamps don't render inside code spans.
const code = (value) => `\`${String(value).slice(0, 480)}\``;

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

		const changes = [];
		const push = (name, before, after, format = code) => {
			if (before === after) return;
			const show = (value) => (value == null ? "none" : format(value));
			changes.push({
				name,
				value: `${show(before)} → ${show(after)}`,
				inline: false,
			});
		};

		push("Name", oldE?.name, newE.name);
		push("Description", oldE?.description, newE.description);
		push(
			"Status",
			STATUS[oldE?.status] ?? oldE?.status,
			STATUS[newE.status] ?? newE.status,
		);
		const timestamp = (ms) => `<t:${Math.floor(ms / 1000)}:F>`;
		push(
			"Starts",
			oldE?.scheduledStartTimestamp,
			newE.scheduledStartTimestamp,
			timestamp,
		);
		const location = (e) =>
			e?.channelId ? `<#${e.channelId}>` : e?.entityMetadata?.location;
		push("Location", location(oldE), location(newE), String);

		if (!changes.length) return;

		const channel = await getAuditChannel(newE.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Scheduled Event Updated")
			.setFooter({ text: `FKZ • ID: ${newE.id}` })
			.addFields(changes);

		await channel
			.send({ embeds: [embed] })
			.catch((e) => console.error("GuildScheduledEventUpdate send failed:", e));
	},
};
