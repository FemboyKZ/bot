const { model, Schema } = require("mongoose");

const threads = new Schema({
	Guild: { type: String, required: true },
	Thread: { type: String, unique: true, required: true }, // ID
	Name: { type: String, default: null },
	Type: { type: Number, default: null }, // ChannelType
	User: { type: String, default: null }, // creator
	Locked: { type: Boolean, default: null },
	Archived: { type: Boolean, default: null },
	Auto: { type: Number, default: null }, // auto archive minutes
	Parent: { type: String, default: null }, // channel
	Created: { type: Date, default: null },
});

threads.index({ Guild: 1 });

module.exports = model("threads", threads);
