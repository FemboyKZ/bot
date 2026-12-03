const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/roles.js");

module.exports = {
	name: Events.GuildRoleDelete,
	async execute(role, client) {
		await logs.deleteOne({ Guild: role.guild.id, Role: role.id });

		const channel = await getAuditChannel(role.guild, client);
		if (!channel) return;

		// A mention of a deleted role renders as "@deleted-role", so show the name.
		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${role.id}` })
			.setTitle("Role Deleted")
			.addFields({ name: "Role", value: role.name, inline: false });

		await sendAudit(channel, { embeds: [embed] });
	},
};
