const { SlashCommandBuilder, GuildVerificationLevel } = require("discord.js");
const { fkzEmbed } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("server-info")
		.setDescription("Displays current server info"),

	async execute(interaction) {
		const guild = interaction.guild;
		const { name, ownerId, createdTimestamp, memberCount } = guild;
		const icon =
			guild.iconURL() ?? "https://files.femboykz.com/web/images/logo.png";
		const roles = guild.roles.cache.size;
		const emojis = guild.emojis.cache.size;
		const id = guild.id;
		const channels = guild.channels.cache.filter((c) => !c.isThread()).size;

		const baseVerification =
			GuildVerificationLevel[guild.verificationLevel] ?? "Unknown";

		const embed = fkzEmbed()
			.setThumbnail(icon)
			.setAuthor({ name, iconURL: icon })
			.setFooter({ text: `ServerID: ${id}` })
			.addFields([
				{
					name: "Server Name",
					value: name,
					inline: false,
				},
				{
					name: "Date Created",
					value: `<t:${Math.floor(createdTimestamp / 1000)}:R>`,
					inline: true,
				},
				{
					name: "Server Owner",
					value: `<@${ownerId}>`,
					inline: true,
				},
				{
					name: "Member Count",
					value: String(memberCount),
					inline: true,
				},
				{
					name: "Role Count",
					value: String(roles),
					inline: true,
				},
				{
					name: "Emoji Count",
					value: String(emojis),
					inline: true,
				},
				{
					name: "Verification Level",
					value: baseVerification,
					inline: true,
				},
				{
					name: "Server Boost Count",
					value: String(guild.premiumSubscriptionCount ?? 0),
					inline: true,
				},
				{
					name: "Channel Count",
					value: String(channels),
					inline: true,
				},
			]);

		await interaction.reply({ embeds: [embed] });
	},
};
