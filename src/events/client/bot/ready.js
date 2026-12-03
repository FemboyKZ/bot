const { Events } = require("discord.js");
const { migrateEmojiKeys } = require("../../../utils/reactionRoles.js");

module.exports = {
	name: Events.ClientReady,
	once: true,
	async execute(client) {
		console.log(`Client ready as ${client.user.tag} (${client.user.id})`);

		await migrateEmojiKeys().catch((error) =>
			console.error("Reaction role key migration failed:", error),
		);

		try {
			await client.registerCommands();
		} catch (error) {
			console.error("Failed to register commands:", error);
		}

		for (const guild of client.guilds.cache.values()) {
			try {
				await client.syncGuildData(guild);
			} catch (error) {
				console.error(`Failed to sync ${guild.name} (${guild.id}):`, error);
			}
		}
		console.log("Guild data sync complete");
	},
};
