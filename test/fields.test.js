const test = require("node:test");
const assert = require("node:assert/strict");
const {
	changeField,
	joinLimited,
	codeBlock,
} = require("../src/utils/fields.js");

test("changeField is null without a change", () => {
	assert.equal(changeField("Name", "a", "a"), null);
	assert.equal(changeField("Name", null, ""), null);
});

test("changeField shows both sides", () => {
	assert.deepEqual(changeField("Name", "a", "b"), {
		name: "Name",
		value: "`a` -> `b`",
		inline: false,
	});
	assert.equal(changeField("Topic", null, "x", String).value, "none -> x");
});

test("joinLimited keeps whole items within max", () => {
	const items = Array.from({ length: 100 }, (_, i) => `<@&${i}>`);
	const text = joinLimited(items, ", ", 50);
	assert.ok(text.length <= 50);
	assert.ok(text.endsWith(" …"));
	assert.ok(!/<@&\d*$/.test(text.slice(0, -2)), "no split mention");
	assert.equal(joinLimited(["a", "b"]), "a, b");
});

test("codeBlock escapes fences and respects max", () => {
	assert.equal(codeBlock("a```b"), "```a`\u200b``b```");
	const long = codeBlock("x".repeat(2000), 1024);
	assert.equal(long.length, 1024);
	assert.ok(long.endsWith("\u2026```"));
	// "😀" is a surrogate pair; the cut must not leave half of one.
	const emoji = codeBlock("😀".repeat(600), 1024);
	assert.ok(emoji.length <= 1024);
	assert.ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(emoji));
});
