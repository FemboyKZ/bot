const {
	SlashCommandBuilder,
	ButtonBuilder,
	ButtonStyle,
	ActionRowBuilder,
} = require("discord.js");
const { fkzEmbed } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("avatar")
		.setDescription("Show a user's avatar")
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("User whose avatar you want to show (default: you)")
				.setRequired(false),
		),

	async execute(interaction) {
		const user = interaction.options.getUser("user") ?? interaction.user;
		const avatarUrl = user.displayAvatarURL({ size: 512 });

		const embed = fkzEmbed()
			.setTitle(`${user.username}'s Avatar`)
			.setImage(avatarUrl);

		const row = new ActionRowBuilder().addComponents(
			new ButtonBuilder()
				.setLabel("Avatar Link")
				.setStyle(ButtonStyle.Link)
				.setURL(avatarUrl),
		);

		await interaction.reply({ embeds: [embed], components: [row] });
	},
};
