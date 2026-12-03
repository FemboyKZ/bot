const { Events } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/emojis.js");
const { emojiDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.GuildEmojiUpdate,
	async execute(oldEmoji, newEmoji, client) {
		const filter = { Guild: newEmoji.guild.id, Emoji: newEmoji.id };
		const doc = emojiDoc(newEmoji);
		// author is only set after fetchAuthor; don't overwrite the stored one.
		if (!doc.User) delete doc.User;
		const logData = await logs.findOneAndUpdate(filter, doc, { upsert: true });

		// Only renames are logged (role restriction edits are not).
		if (oldEmoji.name === newEmoji.name) return;

		const channel = await getAuditChannel(newEmoji.guild, client);
		if (!channel) return;

		const authorId = newEmoji.author?.id ?? logData?.User;
		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${newEmoji.id}` })
			.setTitle("Emoji Edited")
			.setImage(newEmoji.imageURL({ size: 128 }))
			.addFields(
				{
					name: "Author",
					value: authorId ? `<@${authorId}>` : "Unknown",
					inline: false,
				},
				{
					name: "Name",
					value: `\`${oldEmoji.name}\` → \`${newEmoji.name}\``,
					inline: false,
				},
			);

		await channel.send({ embeds: [embed] });
	},
};
