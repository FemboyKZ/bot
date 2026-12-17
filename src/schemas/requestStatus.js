const { model, Schema } = require("mongoose");

const requestStatus = new Schema({
	Guild: { type: String, default: null }, // null: legacy record, guild not found
	User: { type: String, required: true },
	Type: { type: String, required: true },
	Message: { type: String, required: true },
	Status: { type: Boolean, default: null },
	Created: { type: Date, default: null },
	Reviewer: { type: String, default: null },
	Reviewed: { type: Date, default: null },
});

requestStatus.index({ Guild: 1, User: 1, Type: 1 }, { unique: true });
requestStatus.index({ Message: 1 }); // review buttons look requests up by message

module.exports = model("requestStatus", requestStatus);
