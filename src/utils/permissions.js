const { PermissionFlagsBits } = require("discord.js");
const { ephemeral } = require("./interactions.js");

const deny = (interaction, content) =>
	ephemeral(interaction, content).catch(() => {});

// Administrator passes every check.
async function requirePermission(interaction, permission) {
	if (interaction.memberPermissions?.has(permission)) return true;
	await deny(interaction, "You don't have perms to use this command.");
	return false;
}

const requireAdmin = (interaction) =>
	requirePermission(interaction, PermissionFlagsBits.Administrator);

// Bot-wide actions (presence, reloads) affect every guild, so a guild admin isn't enough.
async function requireOwner(interaction) {
	const owner = process.env.OWNER_ID;
	if (owner && interaction.user.id === owner) return true;
	await deny(interaction, "This command is restricted to the bot owner!");
	return false;
}

// Moderators act through the bot's role, so check their own rank against the target or they could ban staff above them.
// Null if `verb` is allowed.
function targetProblem(interaction, target, verb) {
	if (target.id === interaction.user.id) return `You can't ${verb} yourself.`;
	const outranks =
		interaction.guild.ownerId === interaction.user.id ||
		interaction.member.roles.highest.comparePositionTo(target.roles.highest) >
			0;
	return outranks
		? null
		: `You can't ${verb} <@${target.id}>, their role is above yours.`;
}

// The bot is the executor in Discord's audit log, so the reason names the moderator.
// Reason options cap at REASON_MAX to fit the 512-char limit.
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
	targetProblem,
	modReason,
	REASON_MAX,
	roleProblem,
};
