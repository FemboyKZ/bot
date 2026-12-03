const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("unban")
		.setDescription("Unban a user")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user to unban")
				.setRequired(true),
		)
		.addStringOption((option) =>
			option
				.setName("reason")
				.setDescription("Reason for the unban")
				// 512 audit-log limit minus the "Requested by moderator: " prefix.
				.setMaxLength(480)
				.setRequired(false),
		),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const user = interaction.options.getUser("user");
		const reason =
			interaction.options.getString("reason") || "No reason provided";
		const fail = (description) =>
			interaction.reply({
				embeds: [fkzEmbed().setTitle("Error").setDescription(description)],
				flags: MessageFlags.Ephemeral,
			});

		const existing = await interaction.guild.bans
			.fetch({ user, force: true })
			.catch(() => null);
		if (!existing) return fail(`User <@${user.id}> is not currently banned`);

		try {
			await interaction.guild.bans.remove(
				user,
				`Requested by moderator: ${reason}`,
			);
		} catch (error) {
			console.error("Failed to unban user:", error);
			return fail(`Failed to unban <@${user.id}>`);
		}

		await interaction.reply({
			embeds: [
				fkzEmbed()
					.setTitle("Successfully Unbanned")
					.setDescription(
						`Successfully unbanned <@${user.id}> Reason: ${reason}`,
					),
			],
			flags: MessageFlags.Ephemeral,
		});
	},
};
