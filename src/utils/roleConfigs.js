const autoRoles = require("../schemas/autoRoles.js");
const muteRoles = require("../schemas/moderation/muteRoles.js");
const reactionRoles = require("../schemas/reactionRoles.js");

// Drops config references to roles the guild no longer has, deleted live or while offline.
async function pruneRoleConfigs(guild) {
	// @everyone is always cached once the roles are; without it everything would look deleted.
	if (!guild.roles.cache.has(guild.id)) return;
	const live = [...guild.roles.cache.keys()];
	await Promise.all([
		autoRoles.updateOne(
			{ Guild: guild.id },
			{ $pull: { Roles: { $nin: live } } },
		),
		muteRoles.deleteOne({ Guild: guild.id, Role: { $nin: live } }),
		reactionRoles.deleteMany({ Guild: guild.id, Role: { $nin: live } }),
	]);
}

module.exports = { pruneRoleConfigs };
