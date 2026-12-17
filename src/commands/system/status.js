const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
	ActivityType,
} = require("discord.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const { savePresence } = require("../../utils/presence.js");
const { requireOwner } = require("../../utils/permissions.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("status")
		.setDescription("[Owner] Set/Change the bot presence/status")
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
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction, client) {
		if (!(await requireOwner(interaction))) return;
		const name = interaction.options.getString("status");
		const type = interaction.options.getInteger("type");

		await savePresence(client, { Name: name, Type: type });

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
