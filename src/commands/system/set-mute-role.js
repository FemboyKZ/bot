const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin, roleProblem } = require("../../utils/permissions.js");
const schema = require("../../schemas/moderation/muteRoles.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("set-mute-role")
		.setDescription("[Admin] Set or update the mute role")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addRoleOption((option) =>
			option
				.setName("role")
				.setDescription("The role given to muted members")
				.setRequired(true),
		),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const role = interaction.options.getRole("role");
		const problem = roleProblem(role);
		if (problem) {
			return interaction.reply({
				content: problem,
				flags: MessageFlags.Ephemeral,
			});
		}
		await schema.updateOne(
			{ Guild: interaction.guild.id },
			{ $set: { Role: role.id } },
			{ upsert: true },
		);

		await interaction.reply({
			content: `The mute role has been set to ${role}.`,
			flags: MessageFlags.Ephemeral,
		});
	},
};
