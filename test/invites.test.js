const test = require("node:test");
const assert = require("node:assert/strict");
const { Collection } = require("discord.js");
const { seedInvites, findUsedInvite } = require("../src/utils/invites.js");

const invite = (code, uses, maxUses = 0) => ({
	code,
	uses,
	maxUses,
	inviterId: `inviter-${code}`,
});

// A guild whose invite list is whatever `current` holds when fetched.
function fakeGuild(id) {
	const guild = {
		id,
		name: id,
		current: [],
		members: { me: { permissions: { has: () => true } } },
		invites: {
			fetch: async () => new Collection(guild.current.map((i) => [i.code, i])),
		},
	};
	return guild;
}

const seed = (guild, invites) =>
	seedInvites(guild.id, new Collection(invites.map((i) => [i.code, i])));

test("no baseline, no guess", async () => {
	const guild = fakeGuild("g1");
	guild.current = [invite("a", 1)];
	assert.equal(await findUsedInvite(guild), null);
});

test("the one invite that grew is the one used", async () => {
	const guild = fakeGuild("g2");
	seed(guild, [invite("a", 1), invite("b", 4)]);
	guild.current = [invite("a", 2), invite("b", 4)];
	assert.deepEqual(await findUsedInvite(guild), {
		code: "a",
		inviterId: "inviter-a",
		uses: 2,
	});
});

test("a single-use invite deleted on its last use", async () => {
	const guild = fakeGuild("g3");
	seed(guild, [invite("a", 0, 1), invite("b", 4)]);
	guild.current = [invite("b", 4)];
	assert.deepEqual(await findUsedInvite(guild), {
		code: "a",
		inviterId: "inviter-a",
	});
});

test("joins that land together are not guessed", async () => {
	const guild = fakeGuild("g4");
	seed(guild, [invite("a", 1), invite("b", 1)]);
	guild.current = [invite("a", 2), invite("b", 2)];
	const [first, second] = await Promise.all([
		findUsedInvite(guild),
		findUsedInvite(guild),
	]);
	assert.equal(first, null);
	assert.equal(second, null);
});
