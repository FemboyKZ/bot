const schema = require("../schemas/baseSystem.js");
const { cached } = require("./cache.js");

// A guild's baseSystem record for `id` (audit-logs, ghostping, ...), or null.
const systems = cached((guildId, id) =>
	schema.findOne({ Guild: guildId, ID: id }).lean(),
);

module.exports = {
	getSystem: systems.get,
	invalidateSystem: systems.invalidate,
};
