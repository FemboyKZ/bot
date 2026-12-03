const { model, Schema } = require("mongoose");

const stickers = new Schema({
	Guild: { type: String, required: true },
	Sticker: { type: String, unique: true, required: true },
	Name: { type: String, default: null },
	Description: { type: String, default: null },
	Tags: { type: [String], default: [] },
	Available: { type: Boolean, default: null },
	Created: { type: Date, default: null },
});

stickers.index({ Guild: 1 });

module.exports = model("stickers", stickers);
