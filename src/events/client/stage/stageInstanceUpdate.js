const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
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

		const embed = fkzEmbed({ id: newStageInstance.id })
			.setTitle("Stage Updated")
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

		await logAudit(newStageInstance.guild, client, embed);
	},
};
