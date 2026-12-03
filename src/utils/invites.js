const { PermissionFlagsBits } = require("discord.js");

// guildId -> Map(code -> { uses, maxUses, inviterId }), compared on each join
// to find the invite used.
const guilds = new Map();

const entry = (invite) => ({
	uses: invite.uses,
	maxUses: invite.maxUses,
	inviterId: invite.inviterId ?? null,
});

function seedInvites(guildId, invites) {
	guilds.set(guildId, new Map(invites.map((i) => [i.code, entry(i)])));
}

function trackInvite(invite) {
	guilds.get(invite.guild.id)?.set(invite.code, entry(invite));
}

function forgetInvites(guildId) {
	guilds.delete(guildId);
}

async function findUsedInvite(guild) {
	if (!guild.members.me?.permissions.has(PermissionFlagsBits.ManageGuild)) {
		return null;
	}
	const invites = await guild.invites.fetch().catch((error) => {
		console.warn(`Failed to fetch invites for ${guild.name}:`, error);
		return null;
	});
	if (!invites) return null;

	const before = guilds.get(guild.id);
	seedInvites(guild.id, invites);
	// Without a baseline every used invite would look new.
	if (!before) return null;

	const grown = invites.find((i) => i.uses > (before.get(i.code)?.uses ?? 0));
	if (grown) return { code: grown.code, inviterId: grown.inviterId ?? null };

	// Discord deletes an invite on its last use.
	const consumed = [...before].filter(
		([code, { uses, maxUses }]) =>
			!invites.has(code) && maxUses && uses + 1 >= maxUses,
	);
	if (consumed.length !== 1) return null;
	const [code, { inviterId }] = consumed[0];
	return { code, inviterId };
}

module.exports = { seedInvites, trackInvite, forgetInvites, findUsedInvite };
