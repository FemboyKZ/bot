const { Events } = require("discord.js");
const { enforceAntiLink } = require("../../../utils/antiLink.js");

module.exports = {
	name: Events.MessageUpdate,
	async execute(oldMessage, newMessage, _client) {
		// Unfurls emit updates too; rechecking would race messageCreate.
		if (oldMessage.content === newMessage.content) return;
		const message = newMessage.partial
			? await newMessage.fetch().catch(() => null)
			: newMessage;
		if (message) await enforceAntiLink(message);
	},
};
