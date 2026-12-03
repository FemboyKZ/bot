const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const status = require("../../schemas/requestStatus.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("request-reset")
		.setDescription("[Admin] Let a user submit a request again")
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user whose request to clear")
				.setRequired(true),
		)
		.addStringOption((option) =>
			option
				.setName("type")
				.setDescription("The request type")
				.addChoices(
					{ name: "Whitelist", value: "whitelist" },
					{ name: "Unban", value: "unban" },
				)
				.setRequired(true),
		),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const user = interaction.options.getUser("user");
		const type = interaction.options.getString("type");
		const { deletedCount } = await status.deleteOne({
			Guild: interaction.guild.id,
			User: user.id,
			Type: type,
		});

		await interaction.reply({
			content: deletedCount
				? `${user} can submit a ${type} request again.`
				: `${user} has no ${type} request on record.`,
			flags: MessageFlags.Ephemeral,
		});
	},
};
