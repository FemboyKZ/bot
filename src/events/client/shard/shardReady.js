const { Events } = require("discord.js");
const { restorePresence } = require("../../../utils/presence.js");

module.exports = {
	name: Events.ShardReady,
	async execute(shardId, unavailableGuilds, client) {
		console.log(
			`[shard ${shardId}] ready${
				unavailableGuilds
					? ` (${unavailableGuilds.size} guilds unavailable)`
					: ""
			}`,
		);
		await restorePresence(client);
	},
};
