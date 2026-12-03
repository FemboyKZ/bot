const { Events } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/messages.js");

module.exports = {
	name: Events.MessageBulkDelete,
	async execute(messages, channel, client) {
		if (!channel?.guild) return;

		// Flag any messages we already had on record as deleted.
		await logs.updateMany(
			{ Guild: channel.guild.id, Message: { $in: [...messages.keys()] } },
			{ Deleted: new Date() },
		);

		const auditChannel = await getAuditChannel(channel.guild, client);
		if (!auditChannel) return;

		// (skip partials/webhooks/bots we can't resolve).
		const byAuthor = new Map();
		for (const msg of messages.values()) {
			const author = msg.author;
			if (!author) continue;
			const key = `<@${author.id}> - \`${author.username}\``;
			byAuthor.set(key, (byAuthor.get(key) || 0) + 1);
		}

		let breakdown = [...byAuthor.entries()]
			.sort((a, b) => b[1] - a[1])
			.map(([who, count]) => `${who}: ${count}`)
			.join("\n");
		if (!breakdown) breakdown = "Unknown (uncached messages)";
		if (breakdown.length > 1024) breakdown = `${breakdown.slice(0, 1000)}\n…`;

		const embed = fkzEmbed()
			.setFooter({ text: "FKZ" })
			.setTitle("Bulk Messages Deleted")
			.addFields(
				{ name: "Channel", value: `<#${channel.id}>`, inline: true },
				{ name: "Count", value: `${messages.size}`, inline: true },
				{ name: "Authors", value: breakdown, inline: false },
			);

		await auditChannel.send({ embeds: [embed] });
	},
};
