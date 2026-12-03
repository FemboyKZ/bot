const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.WebhooksUpdate,
	async execute(webhookChannel, client) {
		if (!webhookChannel?.guild) return;

		const channel = await getAuditChannel(webhookChannel.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Webhooks Updated")
			.setFooter({ text: `FKZ • ID: ${webhookChannel.id}` })
			.addFields({
				name: "Channel",
				value: `<#${webhookChannel.id}>`,
				inline: false,
			});

		await sendAudit(channel, { embeds: [embed] });
	},
};
