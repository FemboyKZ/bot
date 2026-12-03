const {
	SlashCommandBuilder,
	ButtonBuilder,
	ButtonStyle,
	ActionRowBuilder,
} = require("discord.js");
const { fkzEmbed, DEVELOPER_ID } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("bot-info")
		.setDescription("Displays current bot status and info"),

	async execute(interaction, client) {
		const icon = client.user.displayAvatarURL();
		const memberCount = client.guilds.cache.reduce(
			(sum, guild) => sum + guild.memberCount,
			0,
		);

		let totalSeconds = Math.floor(client.uptime / 1000);
		const days = Math.floor(totalSeconds / 86400);
		totalSeconds %= 86400;
		const hours = Math.floor(totalSeconds / 3600);
		totalSeconds %= 3600;
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = totalSeconds % 60;
		const uptime = `${days} Days, ${hours} Hours, ${minutes} Minutes & ${seconds} Seconds`;

		const row = new ActionRowBuilder().addComponents(
			new ButtonBuilder()
				.setLabel("Femboy KZ Discord")
				.setStyle(ButtonStyle.Link)
				.setURL("https://discord.gg/fkz/"),
			new ButtonBuilder()
				.setLabel("Femboy KZ Steam Group")
				.setStyle(ButtonStyle.Link)
				.setURL("https://steamcommunity.com/groups/FemboyKZ"),
		);

		const embed = fkzEmbed()
			.setThumbnail(icon)
			.setAuthor({ name: client.user.tag, iconURL: icon })
			.setFooter({ text: `BotID: ${client.user.id}` })
			.addFields([
				{
					name: "Server Count",
					value: `${client.guilds.cache.size}`,
					inline: true,
				},
				{ name: "Server Members", value: `${memberCount}`, inline: true },
				{ name: "Latency", value: `${client.ws.ping}ms`, inline: true },
				{ name: "Uptime", value: `\`\`\`${uptime}\`\`\``, inline: true },
				{ name: "Developer", value: `<@${DEVELOPER_ID}>`, inline: false },
			]);

		await interaction.reply({ embeds: [embed], components: [row] });
	},
};
