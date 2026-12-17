const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.GuildIntegrationsUpdate,
	async execute(guild, client) {
		if (!guild) return;

		const embed = fkzEmbed({ id: guild.id })
			.setTitle("Integrations Updated")
			.setDescription(
				"A server integration was added, removed or changed. See the audit log for details.",
			);

		await logAudit(guild, client, embed);
	},
};
