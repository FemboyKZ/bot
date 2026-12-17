const { resolvePartialEmoji } = require("discord.js");
const reactions = require("../schemas/reactionRoles.js");
const guilds = require("../schemas/events/guilds.js");
const members = require("../schemas/events/members.js");
const requests = require("../schemas/requestStatus.js");
const systems = require("../schemas/baseSystem.js");
const { emojiKey } = require("./emoji.js");

// One-off data fixes, run at startup.
// Each only touches records still in the old shape, so later runs are no-ops.

// Keys used to be "<a?:name:id>" (broken by renames) or raw unicode with U+FE0F.
async function migrateEmojiKeys() {
	// From a string so U+FE0F reaches MongoDB as the character itself;
	// its regex engine (PCRE2) rejects \u escapes.
	const legacy = await reactions.find({
		Emoji: new RegExp("^<a?:\\w+:\\d+>$|\uFE0F"),
	});
	for (const doc of legacy) {
		doc.Emoji = emojiKey(resolvePartialEmoji(doc.Emoji));
		await doc
			.save()
			.catch((error) =>
				console.error(`Failed to migrate reaction role ${doc._id}:`, error),
			);
	}
}

// Guild records used to copy every channel/emoji/sticker/role/member id.
// Raw driver: mongoose drops $unset of paths no longer in the schema.
async function dropGuildIdLists() {
	await guilds.collection.updateMany(
		{ Members: { $exists: true } },
		{
			$unset: {
				Channels: "",
				Emojis: "",
				Stickers: "",
				Roles: "",
				Members: "",
			},
		},
	);
}

// Member records used to have a Banner, which user updates never carried.
async function dropMemberBanners() {
	await members.collection.updateMany(
		{ Banner: { $exists: true } },
		{ $unset: { Banner: "" } },
	);
}

// Requests used to be unique per user across guilds.
// The old index would keep enforcing that, and old records need the guild whose channel got them.
async function scopeRequestsToGuilds(client) {
	await requests.collection.dropIndex("User_1_Type_1").catch((error) => {
		if (!["IndexNotFound", "NamespaceNotFound"].includes(error.codeName)) {
			throw error;
		}
	});

	const legacy = await requests.find({ Guild: { $exists: false } }).lean();
	const channelsByType = new Map();
	for (const doc of legacy) {
		if (!channelsByType.has(doc.Type)) {
			channelsByType.set(
				doc.Type,
				await systems.find({ ID: doc.Type, Channel: { $ne: null } }).lean(),
			);
		}
		const candidates = channelsByType.get(doc.Type);
		let guild = candidates.length === 1 ? candidates[0].Guild : null;
		for (const system of guild ? [] : candidates) {
			const channel = client.channels.cache.get(system.Channel);
			if (await channel?.messages.fetch(doc.Message).catch(() => null)) {
				guild = system.Guild;
				break;
			}
		}
		// null marks it as tried, so later startups skip it.
		await requests.updateOne({ _id: doc._id }, { $set: { Guild: guild } });
		if (!guild) console.warn(`Request ${doc._id} matched no guild.`);
	}
}

async function runMigrations(client) {
	for (const migration of [
		migrateEmojiKeys,
		dropGuildIdLists,
		dropMemberBanners,
		scopeRequestsToGuilds,
	]) {
		await migration(client).catch((error) =>
			console.error(`Migration ${migration.name} failed:`, error),
		);
	}
}

module.exports = { runMigrations };
