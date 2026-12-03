const { model, Schema } = require("mongoose");

// Single document of bot-wide state.
const botState = new Schema({
	CommandsHash: { type: String, default: null }, // last registered commands
});

module.exports = model("botState", botState);
