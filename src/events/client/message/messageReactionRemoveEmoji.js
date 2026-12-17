const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	// Fires when every reaction of a single emoji is removed from a message,
	// unlike MessageReactionRemove which is one user un-reacting.
	name: Events.MessageReactionRemoveEmoji,
	async execute(reaction, client) {
		try {
			if (reaction.partial) await reaction.fetch();
			if (reaction.message.partial) await reaction.message.fetch();
		} catch {
			return;
		}
		if (!reaction.message.guild) return;

		const embed = fkzEmbed({ id: reaction.message.id })
			.setTitle("Reaction Emoji Cleared")
			.addFields(
				{ name: "Emoji", value: reaction.emoji.toString(), inline: true },
				{
					name: "Channel",
					value: `<#${reaction.message.channelId}>`,
					inline: true,
				},
				{
					name: "Message",
					value: `[Jump to message](${reaction.message.url})`,
					inline: true,
				},
			);

		await logAudit(reaction.message.guild, client, embed);
	},
};
