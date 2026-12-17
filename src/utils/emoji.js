// Reaction-role key: the id for custom emojis (so renames don't break it),
// or the unicode char without U+FE0F (sent with or without it).
function emojiKey(emoji) {
	if (!emoji) return null;
	return emoji.id ?? emoji.name?.replace(/\uFE0F/g, "") ?? null;
}

module.exports = { emojiKey };
