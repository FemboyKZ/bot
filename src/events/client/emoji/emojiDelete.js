const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { emojiEmbed } = require("../../../utils/auditEmbeds.js");
const logs = require("../../../schemas/events/emojis.js");

module.exports = {
	name: Events.GuildEmojiDelete,
	async execute(emoji, client) {
		const logData = await logs.findOneAndDelete({
			Guild: emoji.guild.id,
			Emoji: emoji.id,
		});

		const authorId = emoji.author?.id ?? logData?.User;
		await logAudit(
			emoji.guild,
			client,
			emojiEmbed("Emoji Deleted", emoji, authorId),
		);
	},
};
