const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/roles.js");
const { pruneRoleConfigs } = require("../../../utils/roleConfigs.js");

module.exports = {
	name: Events.GuildRoleDelete,
	async execute(role, client) {
		await logs.deleteOne({ Guild: role.guild.id, Role: role.id });
		// The role is already out of the cache here.
		await pruneRoleConfigs(role.guild);

		// A mention of a deleted role renders as "@deleted-role", so show the name.
		const embed = fkzEmbed({ id: role.id })
			.setTitle("Role Deleted")
			.addFields({ name: "Role", value: role.name, inline: false });

		await logAudit(role.guild, client, embed);
	},
};
