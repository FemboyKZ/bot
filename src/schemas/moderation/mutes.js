const { model, Schema } = require("mongoose");

const mutes = new Schema({
	Guild: { type: String, required: true },
	User: { type: String, required: true },
	Reason: { type: String, default: null },
	Executor: { type: String, default: null },
	Created: { type: Date, default: null },
});

mutes.index({ Guild: 1, User: 1 }, { unique: true });

module.exports = model("mutes", mutes);
