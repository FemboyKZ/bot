const { PermissionFlagsBits, MessageFlags } = require("discord.js");

const deny = (interaction, content) =>
	interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => {});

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
	await deny(interaction, "You don't have perms to use this command.");
	return false;
}

const requireAdmin = (interaction) =>
	requirePermission(interaction, PermissionFlagsBits.Administrator);

// Bot-wide actions (presence, reloads) affect every guild, so a guild admin
// isn't enough.
async function requireOwner(interaction) {
	const owner = process.env.OWNER_ID;
	if (owner && interaction.user.id === owner) return true;
	await deny(interaction, "This command is restricted to the bot owner!");
	return false;
}

// Moderators act through the bot's role, so check their own rank against the
// target or they could ban staff above them.
function outranks(interaction, target) {
	if (interaction.guild.ownerId === interaction.user.id) return true;
	return (
		interaction.member.roles.highest.comparePositionTo(target.roles.highest) > 0
	);
}

// The bot is the executor in Discord's audit log, so the reason names the
// moderator. Reason options cap at REASON_MAX to fit the 512-char limit.
const REASON_MAX = 450;
const modReason = (interaction, reason) =>
	`${interaction.user.tag} (${interaction.user.id}): ${reason}`;

// Why the bot can't hand out `role`, or null if it can.
function roleProblem(role) {
	if (role.id === role.guild.id) return "@everyone can't be assigned.";
	if (role.managed) return `${role} is managed by an integration.`;
	if (!role.editable) {
		return `${role} is above my highest role, or I lack Manage Roles.`;
	}
	return null;
}

module.exports = {
	requireAdmin,
	requirePermission,
	requireOwner,
	outranks,
	modReason,
	REASON_MAX,
	roleProblem,
};
