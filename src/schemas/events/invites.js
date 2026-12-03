const { model, Schema } = require("mongoose");

const invites = new Schema({
	Guild: { type: String, required: true },
	Invite: { type: String, unique: true, required: true }, // invite.code
	User: { type: String, default: null }, // creator
	Uses: { type: Number, default: null },
	MaxUses: { type: Number, default: null },
	Permanent: { type: Boolean, default: null },
	Expires: { type: Date, default: null },
	Created: { type: Date, default: null },
});

module.exports = model("invites", invites);
