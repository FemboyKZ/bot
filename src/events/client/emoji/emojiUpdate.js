const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/emojis.js");
const { emojiDoc } = require("../../../utils/docs.js");
const { changeField } = require("../../../utils/fields.js");

module.exports = {
	name: Events.GuildEmojiUpdate,
	async execute(oldEmoji, newEmoji, client) {
		const filter = { Guild: newEmoji.guild.id, Emoji: newEmoji.id };
		const logData = await logs.findOneAndUpdate(filter, emojiDoc(newEmoji), {
			upsert: true,
		});

		// Only renames are logged (role restriction edits are not).
		const rename = changeField("Name", oldEmoji.name, newEmoji.name);
		if (!rename) return;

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
				rename,
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
