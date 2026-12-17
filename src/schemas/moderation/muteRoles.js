const { model, Schema } = require("mongoose");

const muteRoles = new Schema({
	Guild: { type: String, unique: true, required: true },
	Role: { type: String, required: true },
});

module.exports = model("muteRoles", muteRoles);
