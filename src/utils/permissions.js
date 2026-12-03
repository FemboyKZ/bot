const { PermissionFlagsBits, MessageFlags } = require("discord.js");

/**
 * Gate a command on a permission (Administrator passes every check). Returns
 * true if allowed; otherwise replies with an ephemeral denial and returns false.
 *
 * Usage: `if (!(await requirePermission(interaction, flag))) return;`
 *
 * @param {import("discord.js").Interaction} interaction
 * @param {bigint} permission
 * @returns {Promise<boolean>}
 */
async function requirePermission(interaction, permission) {
	if (interaction.memberPermissions?.has(permission)) return true;
	await interaction
		.reply({
			content: "You don't have perms to use this command.",
			flags: MessageFlags.Ephemeral,
		})
		.catch(() => {});
	return false;
}

const requireAdmin = (interaction) =>
	requirePermission(interaction, PermissionFlagsBits.Administrator);

// Moderators act through the bot's role, so check their own rank against the
// target or they could ban staff above them.
function outranks(interaction, target) {
	if (interaction.guild.ownerId === interaction.user.id) return true;
	return (
		interaction.member.roles.highest.comparePositionTo(target.roles.highest) > 0
	);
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

module.exports = { requireAdmin, requirePermission, outranks, roleProblem };
