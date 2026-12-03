const reactions = require("../schemas/reactionRoles.js");
const { emojiKey } = require("./emoji.js");

// Partial reactions still carry emoji, message id and guild id; only the member is fetched.
async function findReactionRole(reaction, user, client) {
	if (user.bot) return null;
	const guild = client.guilds.cache.get(reaction.message.guildId);
	if (!guild) return null;

	const data = await reactions.findOne({
		Guild: guild.id,
		Message: reaction.message.id,
		Emoji: emojiKey(reaction.emoji),
	});
	if (!data) return null;

	const member = await guild.members.fetch(user.id).catch(() => null);
	if (!member || member.user.bot) return null;

	return { member, roleId: data.Role };
}

module.exports = { findReactionRole };
