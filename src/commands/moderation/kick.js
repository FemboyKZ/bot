const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { outranks } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("kick")
		.setDescription("Kick a user")
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user to kick")
				.setRequired(true),
		)
		.addStringOption((option) =>
			option
				.setName("reason")
				.setDescription("Reason for the kick")
				// 512 audit-log limit minus the "Requested by moderator: " prefix.
				.setMaxLength(480)
				.setRequired(false),
		),
	permission: PermissionFlagsBits.KickMembers,

	async execute(interaction) {
		const user = interaction.options.getUser("user");
		const reason =
			interaction.options.getString("reason") || "No reason provided";
		const fail = (description) =>
			interaction.reply({
				embeds: [fkzEmbed().setTitle("Error").setDescription(description)],
				flags: MessageFlags.Ephemeral,
			});

		const member = await interaction.guild.members
			.fetch(user.id)
			.catch(() => null);
		if (!member) return fail(`User <@${user.id}> is not in the server`);
		if (!outranks(interaction, member)) {
			return fail(`You can't kick <@${user.id}>, their role is above yours.`);
		}

		try {
			await member.kick(`Requested by moderator: ${reason}`);
		} catch (error) {
			console.error("Failed to kick user:", error);
			return fail(`Failed to kick <@${user.id}>`);
		}

		await interaction.reply({
			embeds: [
				fkzEmbed()
					.setTitle("Successfully Kicked")
					.setDescription(
						`Successfully kicked <@${user.id}> Reason: ${reason}`,
					),
			],
			flags: MessageFlags.Ephemeral,
		});
	},
};
