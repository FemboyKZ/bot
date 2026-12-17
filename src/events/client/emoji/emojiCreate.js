const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { emojiEmbed } = require("../../../utils/auditEmbeds.js");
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

		await logAudit(
			emoji.guild,
			client,
			emojiEmbed("Emoji Added", emoji, author?.id),
		);
	},
};
