const { model, Schema } = require("mongoose");

const emojis = new Schema({
	Guild: { type: String, required: true },
	Emoji: { type: String, unique: true, required: true }, // ID
	Name: { type: String, default: null },
	User: { type: String, default: null }, // creator
	Animated: { type: Boolean, default: null },
	Created: { type: Date, default: null },
	Image: { type: String, default: null }, // URL
});

emojis.index({ Guild: 1 });

module.exports = model("emojis", emojis);
