const { model, Schema } = require("mongoose");

// Single document: the activity set with /status.
const botPresence = new Schema({
	Name: { type: String, required: true },
	Type: { type: Number, required: true }, // ActivityType
});

module.exports = model("botPresence", botPresence);
