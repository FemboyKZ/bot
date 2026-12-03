const { Events } = require("discord.js");
const { findReactionRole } = require("../../../utils/reactionRoles.js");

module.exports = {
	name: Events.MessageReactionRemove,
	async execute(reaction, user, _details, client) {
		const match = await findReactionRole(reaction, user, client);
		if (!match) return;
		await match.member.roles
			.remove(match.roleId)
			.catch((err) => console.error("Failed to remove reaction role:", err));
	},
};
