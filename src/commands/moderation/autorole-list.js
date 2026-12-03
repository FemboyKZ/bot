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
		.setName("autorole-list")
		.setDescription("[Admin] List all autoroles")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const autoroleData = await schema.findOne({
			Guild: interaction.guild.id,
		});
		const autoroles = autoroleData ? autoroleData.Roles : [];

		const embed = fkzEmbed()
			.setTitle("Autoroles")
			.setDescription(
				autoroles.map((role) => `<@&${role}>`).join("\n") || "None",
			);

		await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
	},
};
