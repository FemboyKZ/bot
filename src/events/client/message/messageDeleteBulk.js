const { Events, AttachmentBuilder } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/messages.js");
const {
	isLoggable,
	hasLoggableContent,
	deletionUpdate,
	transcript,
} = require("../../../utils/messageLog.js");
const { joinLimited } = require("../../../utils/fields.js");

module.exports = {
	name: Events.MessageBulkDelete,
	async execute(messages, channel, client) {
		if (!channel?.guild) return;
		const guildId = channel.guild.id;

		// Uncached messages can only flag an existing record.
		const recorded = messages.filter(
			(msg) => isLoggable(msg) && hasLoggableContent(msg),
		);
		const uncached = [...messages.keys()].filter((id) => !recorded.has(id));
		await logs.bulkWrite([
			...recorded.map((msg) => ({
				updateOne: {
					filter: { Guild: guildId, Message: msg.id },
					update: deletionUpdate(msg),
					upsert: true,
				},
			})),
			{
				updateMany: {
					filter: { Guild: guildId, Message: { $in: uncached } },
					update: { $set: { Deleted: new Date() } },
				},
			},
		]);

		const auditChannel = await getAuditChannel(channel.guild, client);
		if (!auditChannel) return;

		const byAuthor = new Map();
		for (const msg of messages.values()) {
			const author = msg.author;
			if (!author) continue;
			const key = `<@${author.id}> - \`${author.username}\``;
			byAuthor.set(key, (byAuthor.get(key) || 0) + 1);
		}

		const breakdown =
			joinLimited(
				[...byAuthor.entries()]
					.sort((a, b) => b[1] - a[1])
					.map(([who, count]) => `${who}: ${count}`),
				"\n",
			) || "Unknown (uncached messages)";

		const embed = fkzEmbed()
			.setFooter({ text: "FKZ" })
			.setTitle("Bulk Messages Deleted")
			.addFields(
				{ name: "Channel", value: `<#${channel.id}>`, inline: true },
				{ name: "Count", value: `${messages.size}`, inline: true },
				{ name: "Authors", value: breakdown, inline: false },
			);

		// Only cached messages have content to save.
		const text = transcript(messages.values());
		const files = text
			? [
					new AttachmentBuilder(Buffer.from(text), {
						name: `bulk-delete-${channel.id}.txt`,
					}),
				]
			: [];

		await sendAudit(auditChannel, { embeds: [embed], files });
	},
};
