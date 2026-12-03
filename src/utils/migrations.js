const { resolvePartialEmoji } = require("discord.js");
const reactions = require("../schemas/reactionRoles.js");
const guilds = require("../schemas/events/guilds.js");
const { emojiKey } = require("./emoji.js");

// One-off data fixes, run at startup. Each only touches records still in the
// old shape, so later runs are no-ops.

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

// Guild records used to copy every channel/emoji/sticker/role/member id. Raw
// driver: mongoose drops $unset of paths no longer in the schema.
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

async function runMigrations() {
	for (const migration of [migrateEmojiKeys, dropGuildIdLists]) {
		await migration().catch((error) =>
			console.error(`Migration ${migration.name} failed:`, error),
		);
	}
}

module.exports = { runMigrations };
