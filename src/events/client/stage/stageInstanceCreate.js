const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { stageEmbed } = require("../../../utils/auditEmbeds.js");

module.exports = {
	name: Events.StageInstanceCreate,
	async execute(stageInstance, client) {
		await logAudit(
			stageInstance.guild,
			client,
			stageEmbed("Stage Started", stageInstance),
		);
	},
};
