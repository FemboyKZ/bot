const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/roles.js");
const { roleDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.GuildRoleCreate,
	async execute(role, client) {
		await logs.updateOne(
			{ Guild: role.guild.id, Role: role.id },
			roleDoc(role),
			{
				upsert: true,
			},
		);

		const channel = await getAuditChannel(role.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${role.id}` })
			.setTitle("Role Created")
			.addFields(
				{ name: "Name", value: role.name, inline: false },
				{ name: "Role", value: `<@&${role.id}>`, inline: false },
				{ name: "Color", value: role.hexColor, inline: false },
				{ name: "Hoisted?", value: `${role.hoist}`, inline: false },
				{ name: "Mentionable?", value: `${role.mentionable}`, inline: false },
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
