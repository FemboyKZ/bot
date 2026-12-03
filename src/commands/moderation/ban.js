const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("ban")
		.setDescription("Ban a user")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user to ban")
				.setRequired(true),
		)
		.addStringOption((option) =>
			option
				.setName("reason")
				.setDescription("Reason for the ban")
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
		if (existing) return fail(`User <@${user.id}> is already banned`);

		try {
			await interaction.guild.bans.create(user, {
				reason: `Requested by moderator: ${reason}`,
			});
		} catch (error) {
			console.error("Failed to ban user:", error);
			return fail(`Failed to ban <@${user.id}>`);
		}

		await interaction.reply({
			embeds: [
				fkzEmbed()
					.setTitle("Successfully Banned")
					.setDescription(
						`Successfully banned <@${user.id}> Reason: ${reason}`,
					),
			],
			flags: MessageFlags.Ephemeral,
		});
	},
};
