const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
	ActivityType,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("status")
		.setDescription("[Admin] Set/Change the bot presence/status")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addStringOption((option) =>
			option
				.setName("status")
				.setDescription("Status text")
				.setMaxLength(128)
				.setRequired(true),
		)
		.addIntegerOption((option) =>
			option
				.setName("type")
				.setDescription("Status type")
				.addChoices(
					{ name: "Playing", value: ActivityType.Playing },
					{ name: "Streaming", value: ActivityType.Streaming },
					{ name: "Listening", value: ActivityType.Listening },
					{ name: "Watching", value: ActivityType.Watching },
					{ name: "Competing", value: ActivityType.Competing },
				)
				.setRequired(true),
		),

	async execute(interaction, client) {
		if (!(await requireAdmin(interaction))) return;

		const name = interaction.options.getString("status");
		const type = interaction.options.getInteger("type");

		client.user.setActivity({
			name,
			type,
			url:
				type === ActivityType.Streaming
					? "https://www.twitch.tv/FemboyKZ"
					: undefined,
		});

		await interaction.reply({
			embeds: [
				fkzEmbed().setDescription(
					`The bot's status has been set to \`${ActivityType[type]} ${name}\`.`,
				),
			],
			flags: MessageFlags.Ephemeral,
		});
	},
};
