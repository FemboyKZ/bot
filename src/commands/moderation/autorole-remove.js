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
		.setName("autorole-remove")
		.setDescription("[Admin] Remove a role from the autoroles")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addRoleOption((option) =>
			option
				.setName("role")
				.setDescription("The role to remove from the autoroles")
				.setRequired(true),
		),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const role = interaction.options.getRole("role");
		const { modifiedCount } = await schema.updateOne(
			{ Guild: interaction.guild.id },
			{ $pull: { Roles: role.id } },
		);

		await interaction.reply({
			embeds: [
				fkzEmbed().setDescription(
					modifiedCount
						? `${role} has been removed from the autoroles.`
						: `${role} is not an autorole.`,
				),
			],
			flags: MessageFlags.Ephemeral,
		});
	},
};
