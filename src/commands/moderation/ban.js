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
		.setName("ban")
		.setDescription("Ban a user")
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
				.setMaxLength(REASON_MAX)
				.setRequired(false),
		),
	permission: PermissionFlagsBits.BanMembers,

	async execute(interaction) {
		const user = interaction.options.getUser("user");
		const reason =
			interaction.options.getString("reason") || "No reason provided";
		const fail = (content) => ephemeral(interaction, content);

		const existing = await interaction.guild.bans
			.fetch({ user, force: true })
			.catch(() => null);
		if (existing) return fail(`User <@${user.id}> is already banned`);

		const member = await interaction.guild.members
			.fetch(user.id)
			.catch(() => null);
		const problem = member && targetProblem(interaction, member, "ban");
		if (problem) return fail(problem);
		if (member && !member.bannable) return fail(`I can't ban <@${user.id}>.`);

		try {
			await interaction.guild.bans.create(user, {
				reason: modReason(interaction, reason),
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
