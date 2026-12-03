const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const schema = require("../../schemas/autoRoles.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("autorole-add")
		.setDescription("[Admin] Add a role to the autoroles")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addRoleOption((option) =>
			option
				.setName("role")
				.setDescription("The role new members get automatically")
				.setRequired(true),
		),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const role = interaction.options.getRole("role");
		await schema.updateOne(
			{ Guild: interaction.guild.id },
			{ $addToSet: { Roles: role.id } },
			{ upsert: true },
		);

		await interaction.reply({
			embeds: [
				fkzEmbed().setDescription(`${role} has been added to the autoroles.`),
			],
			flags: MessageFlags.Ephemeral,
		});
	},
};
