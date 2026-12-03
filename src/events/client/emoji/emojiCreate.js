const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/emojis.js");
const { emojiDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.GuildEmojiCreate,
	async execute(emoji, client) {
		// The create payload has no author; fetchAuthor fills it (needs ManageGuildExpressions).
		const author = await emoji.fetchAuthor().catch(() => null);

		await logs.updateOne(
			{ Guild: emoji.guild.id, Emoji: emoji.id },
			emojiDoc(emoji),
			{ upsert: true },
		);

		const channel = await getAuditChannel(emoji.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${emoji.id}` })
			.setTitle("Emoji Added")
			.setImage(emoji.imageURL({ size: 128 }))
			.addFields(
				{ name: "Name", value: emoji.name, inline: false },
				{
					name: "Author",
					value: author ? `<@${author.id}>` : "Unknown",
					inline: false,
				},
				{
					name: "Animated?",
					value: emoji.animated ? "Yes" : "No",
					inline: false,
				},
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
