const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const {
	targetProblem,
	modReason,
	REASON_MAX,
} = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const { ephemeral } = require("../../utils/interactions.js");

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
				.setMaxLength(REASON_MAX)
				.setRequired(false),
		),
	permission: PermissionFlagsBits.KickMembers,

	async execute(interaction) {
		const user = interaction.options.getUser("user");
		const reason =
			interaction.options.getString("reason") || "No reason provided";
		const fail = (content) => ephemeral(interaction, content);

		const member = await interaction.guild.members
			.fetch(user.id)
			.catch(() => null);
		if (!member) return fail(`User <@${user.id}> is not in the server`);
		const problem = targetProblem(interaction, member, "kick");
		if (problem) return fail(problem);
		if (!member.kickable) return fail(`I can't kick <@${user.id}>.`);

		try {
			await member.kick(modReason(interaction, reason));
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
