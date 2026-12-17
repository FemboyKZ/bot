const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { stageEmbed } = require("../../../utils/auditEmbeds.js");

module.exports = {
	name: Events.StageInstanceDelete,
	async execute(stageInstance, client) {
		await logAudit(
			stageInstance.guild,
			client,
			stageEmbed("Stage Ended", stageInstance),
		);
	},
};
