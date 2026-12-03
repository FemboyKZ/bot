const { model, Schema } = require("mongoose");

const requestStatus = new Schema({
	User: { type: String, required: true },
	Type: { type: String, required: true },
	Message: { type: String, required: true },
	Status: { type: Boolean, default: null },
	Created: { type: Date, default: null },
	Reviewer: { type: String, default: null },
	Reviewed: { type: Date, default: null },
});

requestStatus.index({ User: 1, Type: 1 }, { unique: true });

module.exports = model("requestStatus", requestStatus);
