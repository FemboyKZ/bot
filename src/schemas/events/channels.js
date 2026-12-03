const { model, Schema } = require("mongoose");

const channels = new Schema({
	Guild: { type: String, required: true },
	Channel: { type: String, unique: true, required: true }, // ID
	Name: { type: String, default: null },
	Parent: { type: String, default: null }, // Category
	Type: { type: Number, default: null }, // ChannelType
	Topic: { type: String, default: null },
	Created: { type: Date, default: null },
});

module.exports = model("channels", channels);
