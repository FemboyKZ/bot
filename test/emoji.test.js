const test = require("node:test");
const assert = require("node:assert/strict");
const { emojiKey } = require("../src/utils/emoji.js");

test("emojiKey uses the id of custom emojis", () => {
	assert.equal(emojiKey({ id: "123", name: "blob" }), "123");
});

test("emojiKey drops U+FE0F from unicode emojis", () => {
	assert.equal(emojiKey({ id: null, name: "\u2764\uFE0F" }), "\u2764");
	assert.equal(emojiKey(null), null);
});
