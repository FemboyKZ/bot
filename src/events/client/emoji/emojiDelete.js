const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/emojis.js");

module.exports = {
	name: Events.GuildEmojiDelete,
	async execute(emoji, client) {
		const logData = await logs.findOneAndDelete({
			Guild: emoji.guild.id,
			Emoji: emoji.id,
		});

		const channel = await getAuditChannel(emoji.guild, client);
		if (!channel) return;

		const authorId = emoji.author?.id ?? logData?.User;
		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${emoji.id}` })
			.setTitle("Emoji Deleted")
			.setImage(emoji.imageURL({ size: 128 }))
			.addFields(
				{ name: "Name", value: emoji.name, inline: false },
				{
					name: "Author",
					value: authorId ? `<@${authorId}>` : "Unknown",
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
