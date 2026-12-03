const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { changeField } = require("../../../utils/fields.js");

module.exports = {
	name: Events.StageInstanceUpdate,
	async execute(oldStageInstance, newStageInstance, client) {
		if (!newStageInstance?.guild) return;
		const topic = changeField(
			"Topic",
			oldStageInstance?.topic,
			newStageInstance.topic,
		);
		if (!topic) return;

		const channel = await getAuditChannel(newStageInstance.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Stage Updated")
			.setFooter({ text: `FKZ • ID: ${newStageInstance.id}` })
			.addFields(
				{
					name: "Channel",
					value: newStageInstance.channelId
						? `<#${newStageInstance.channelId}>`
						: "Unknown",
					inline: false,
				},
				topic,
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
