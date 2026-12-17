const { Events } = require("discord.js");
const { syncGuildData } = require("../../../utils/syncGuildData.js");

module.exports = {
	name: Events.GuildAvailable,
	async execute(guild, client) {
		// Also emitted for every guild while logging in; ClientReady syncs those.
		if (!client.isReady()) return;
		await syncGuildData(guild);
	},
};
