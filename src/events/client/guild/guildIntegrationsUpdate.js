const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.GuildIntegrationsUpdate,
	async execute(guild, client) {
		if (!guild) return;

		const channel = await getAuditChannel(guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Integrations Updated")
			.setFooter({ text: `FKZ • ID: ${guild.id}` })
			.setDescription(
				"A server integration was added, removed or changed. See the audit log for details.",
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
