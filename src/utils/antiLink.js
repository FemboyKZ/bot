const antiLink = require("../schemas/moderation/antiLink.js");
const { cached } = require("./cache.js");

const configs = cached((guildId) =>
	antiLink.findOne({ Guild: guildId }).lean(),
);

// Bare domains only match common TLDs so text like "file.js" isn't a link.
const LINK_REGEX =
	/(https?:\/\/|www\.|discord\.gg\/|discord\.com\/invite\/|\b[a-z0-9-]+\.(?:com|net|org|io|gg|co|me|tv|xyz|ru|de|uk|us|eu|info|biz|app|dev|ly|link|site|online|shop|store|club|live|fun|top|pw|cc|to|tk|ml|ga|cf|gq|ws|su|cn)\b)/i;

// For the ghost-ping check. Added before delete(): the event can arrive first.
const removedIds = new Set();

async function enforceAntiLink(message) {
	if (
		!message.guild ||
		!message.author ||
		message.author.bot ||
		message.system ||
		message.webhookId ||
		!LINK_REGEX.test(message.content)
	) {
		return;
	}

	const config = await configs.get(message.guild.id);
	if (!config) return;

	const member =
		message.member ||
		(await message.guild.members.fetch(message.author.id).catch(() => null));
	if (!member || member.permissions.has(config.Perms)) return;
	// Without Manage Messages every link would throw here.
	if (!message.deletable) return;

	removedIds.add(message.id);
	setTimeout(() => removedIds.delete(message.id), 60_000);
	// Fails if already deleted, e.g. by AutoMod.
	const deleted = await message.delete().then(
		() => true,
		() => false,
	);
	if (!deleted) return;

	const notice = await message.channel
		.send(`${message.author}, you can't send links here!`)
		.catch(() => null);
	if (notice) setTimeout(() => notice.delete().catch(() => {}), 3000);
}

module.exports = {
	enforceAntiLink,
	invalidateAntiLink: configs.invalidate,
	removedByAntiLink: (id) => removedIds.has(id),
};
