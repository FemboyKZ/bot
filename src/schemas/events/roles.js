const { model, Schema } = require("mongoose");

const roles = new Schema({
	Guild: { type: String, required: true },
	Role: { type: String, unique: true, required: true },
	Name: { type: String, default: null },
	Color: { type: String, default: null },
	Hoist: { type: Boolean, default: false },
	Mentionable: { type: Boolean, default: false },
	Permissions: { type: [String], default: [] },
	Position: { type: Number, default: 0 },
	Created: { type: Date, default: null },
});

roles.index({ Guild: 1 });

module.exports = model("roles", roles);
