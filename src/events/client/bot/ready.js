const { Events } = require("discord.js");
const { runMigrations } = require("../../../utils/migrations.js");
const { setErrorSink } = require("../../../utils/handleConsole.js");
const { getBotLogChannel } = require("../../../utils/auditChannel.js");
const { codeBlock } = require("../../../utils/fields.js");
const { startHeartbeat } = require("../../../utils/heartbeat.js");
const { registerCommands } = require("../../../utils/handleCommands.js");
const { syncGuildData } = require("../../../utils/syncGuildData.js");

module.exports = {
	name: Events.ClientReady,
	once: true,
	async execute(client) {
		console.log(`Client ready as ${client.user.tag} (${client.user.id})`);

		setErrorSink((text) =>
			getBotLogChannel(client)?.send({ content: codeBlock(text) }),
		);

		startHeartbeat(client);
		await runMigrations(client);

		try {
			await registerCommands(client);
		} catch (error) {
			console.error("Failed to register commands:", error);
		}

		for (const guild of client.guilds.cache.values()) {
			// Synced by GuildAvailable once it's back.
			if (!guild.available) continue;
			try {
				await syncGuildData(guild);
			} catch (error) {
				console.error(`Failed to sync ${guild.name} (${guild.id}):`, error);
			}
		}
		console.log("Guild data sync complete");
	},
};
