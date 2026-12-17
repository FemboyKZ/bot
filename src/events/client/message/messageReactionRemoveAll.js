const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.MessageReactionRemoveAll,
	async execute(message, _reactions, client) {
		try {
			if (message.partial) await message.fetch();
		} catch {
			return;
		}
		if (!message.guild) return;

		const embed = fkzEmbed({ id: message.id })
			.setTitle("All Reactions Removed")
			.addFields(
				{ name: "Channel", value: `<#${message.channelId}>`, inline: true },
				{
					name: "Message",
					value: `[Jump to message](${message.url})`,
					inline: true,
				},
			);

		await logAudit(message.guild, client, embed);
	},
};
