const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.WebhooksUpdate,
	async execute(webhookChannel, client) {
		if (!webhookChannel?.guild) return;

		const embed = fkzEmbed({ id: webhookChannel.id })
			.setTitle("Webhooks Updated")
			.addFields({
				name: "Channel",
				value: `<#${webhookChannel.id}>`,
				inline: false,
			});

		await logAudit(webhookChannel.guild, client, embed);
	},
};
