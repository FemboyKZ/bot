const { PermissionFlagsBits, MessageFlags } = require("discord.js");

/**
 * Gate a command on the Administrator permission. Returns true if allowed;
 * otherwise replies with an ephemeral denial and returns false.
 *
 * Usage: `if (!(await requireAdmin(interaction))) return;`
 *
 * @param {import("discord.js").Interaction} interaction
 * @returns {Promise<boolean>}
 */
async function requireAdmin(interaction) {
	if (interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
		return true;
	}
	await interaction
		.reply({
			content: "You don't have perms to use this command.",
			flags: MessageFlags.Ephemeral,
		})
		.catch(() => {});
	return false;
}

// Why the bot can't hand out `role`, or null if it can.
function roleProblem(role) {
	if (role.id === role.guild.id) return "@everyone can't be assigned.";
	if (role.managed) return `${role} is managed by an integration.`;
	if (!role.editable) {
		return `${role} is above my highest role, or I lack Manage Roles.`;
	}
	return null;
}

module.exports = { requireAdmin, roleProblem };
