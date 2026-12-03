const { model, Schema } = require("mongoose");

const baseSchema = new Schema({
	Guild: { type: String, required: true },
	Channel: { type: String, default: null },
	ID: { type: String, required: true },
});

baseSchema.index({ Guild: 1, ID: 1 }, { unique: true });

module.exports = model("baseSchema", baseSchema);
