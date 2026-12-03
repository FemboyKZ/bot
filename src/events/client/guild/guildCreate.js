const { Events } = require("discord.js");
const { getBotLogChannel } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.GuildCreate,
	async execute(guild, client) {
		const channel = getBotLogChannel(client);
		if (channel) {
			const owner = await client.users.fetch(guild.ownerId).catch(() => null);
			const embed = fkzEmbed()
				.setColor("Green")
				.setTitle("FKZ Bot has joined a new server.")
				.addFields([
					{ name: "Server", value: `> ${guild.name}` },
					{ name: "Server Membercount", value: `> ${guild.memberCount}` },
					{
						name: "Server Owner",
						value: `> ${owner?.username || "Unknown"} / ${guild.ownerId}`,
					},
					{
						name: "Server Age",
						value: `> <t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
					},
				])
				.setFooter({ text: `Guild Joined - ${guild.id}` });
			await channel.send({ embeds: [embed] });
		}

		// Startup backfill; also writes the guild record.
		await client.syncGuildData(guild);
	},
};
