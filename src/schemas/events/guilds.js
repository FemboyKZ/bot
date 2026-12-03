const { model, Schema } = require("mongoose");

const guilds = new Schema({
	Guild: { type: String, unique: true, required: true },
	Name: { type: String, default: null },
	User: { type: String, default: null },
	Created: { type: Date, default: null },
	Icon: { type: String, default: null },
	Banner: { type: String, default: null },
	Vanity: { type: String, default: null },
});

module.exports = model("guilds", guilds);
