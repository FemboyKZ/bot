const { Events } = require("discord.js");

module.exports = {
	name: Events.Invalidated,
	// The client is already destroyed; the restart policy starts a new session.
	async execute(client) {
		console.error("Session invalidated, shutting down.");
		await client.gracefulShutdown(1);
	},
};
