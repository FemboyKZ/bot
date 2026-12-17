// Discord's embed field value cap.
const FIELD_MAX = 1024;

// Mentions and timestamps don't render inside code spans;
// 480 keeps two of them in one field.
const codeSpan = (value) => `\`${String(value).slice(0, 480)}\``;

const isEmpty = (value) =>
	value === null || value === undefined || value === "";

// An "old -> new" field, or null when nothing changed.
function changeField(name, before, after, format = codeSpan) {
	if (before === after || (isEmpty(before) && isEmpty(after))) return null;
	const show = (value) => (isEmpty(value) ? "none" : format(value));
	return { name, value: `${show(before)} -> ${show(after)}`, inline: false };
}

// Joins whole items only, so the cut can't split a mention.
function joinLimited(items, separator = ", ", max = FIELD_MAX) {
	let text = "";
	for (const item of items) {
		const next = text ? `${text}${separator}${item}` : String(item);
		if (next.length > max - 2) return `${text} …`;
		text = next;
	}
	return text;
}

// Breaks up ``` in the text so it can't close the block early.
// Cut to `max` with "…", never mid surrogate pair.
function codeBlock(text, max = Infinity) {
	let body = text.replace(/```/g, "`\u200b``");
	if (body.length + 6 > max) {
		body = `${body.slice(0, max - 7).replace(/[\uD800-\uDBFF]$/, "")}\u2026`;
	}
	return `\`\`\`${body}\`\`\``;
}

module.exports = { FIELD_MAX, changeField, joinLimited, codeBlock };
