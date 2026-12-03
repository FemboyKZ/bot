const { Events } = require("discord.js");
const { enforceAntiLink } = require("../../../utils/antiLink.js");

module.exports = {
	name: Events.MessageCreate,
	async execute(message, _client) {
		await enforceAntiLink(message);
	},
};
