const { PermissionFlagsBits } = require("discord.js");

// guildId -> Map(code -> { uses, maxUses, inviterId }), compared on each join to find the invite used.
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
	lookups.delete(guildId);
}

// One lookup at a time per guild, so a stale fetch can't overwrite a newer baseline.
const lookups = new Map();

function findUsedInvite(guild) {
	const lookup = (lookups.get(guild.id) ?? Promise.resolve()).then(() =>
		diffInvites(guild),
	);
	lookups.set(
		guild.id,
		lookup.catch(() => {}),
	);
	return lookup;
}

async function diffInvites(guild) {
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

	const grown = invites
		.filter((i) => i.uses > (before.get(i.code)?.uses ?? 0))
		.map((i) => ({
			code: i.code,
			inviterId: i.inviterId ?? null,
			uses: i.uses,
		}));
	// Discord deletes an invite on its last use.
	const consumed = [...before]
		.filter(
			([code, { uses, maxUses }]) =>
				!invites.has(code) && maxUses && uses + 1 >= maxUses,
		)
		.map(([code, { inviterId }]) => ({ code, inviterId }));
	// More than one candidate: joins landed together and can't be told apart.
	const candidates = [...grown, ...consumed];
	return candidates.length === 1 ? candidates[0] : null;
}

module.exports = { seedInvites, trackInvite, forgetInvites, findUsedInvite };
