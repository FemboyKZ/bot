const { Events } = require("discord.js");
const { getBotLogChannel } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/guilds.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.GuildDelete,
	async execute(guild, client) {
		await logs.deleteOne({ Guild: guild.id });
		client.invites.delete(guild.id);

		const channel = getBotLogChannel(client);
		if (!channel) return;

		const owner = await client.users.fetch(guild.ownerId).catch(() => null);
		const embed = fkzEmbed()
			.setColor("Red")
			.setTitle("FKZ Bot has left a server.")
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
			.setFooter({ text: `Guild Left - ${guild.id}` });
		await channel.send({ embeds: [embed] });
	},
};
