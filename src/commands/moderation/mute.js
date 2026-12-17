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
const mutes = require("../../schemas/moderation/mutes.js");
const roles = require("../../schemas/moderation/muteRoles.js");

// Seconds; Discord caps timeouts at 28 days.
const DURATIONS = [
	{ name: "60 seconds", value: 60 },
	{ name: "5 minutes", value: 300 },
	{ name: "10 minutes", value: 600 },
	{ name: "1 hour", value: 3600 },
	{ name: "1 day", value: 86400 },
	{ name: "1 week", value: 604800 },
	{ name: "28 days", value: 2419200 },
];

module.exports = {
	data: new SlashCommandBuilder()
		.setName("mute")
		.setDescription("Mute a user (timeout with a duration, else the mute role)")
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user to mute")
				.setRequired(true),
		)
		.addIntegerOption((option) =>
			option
				.setName("duration")
				.setDescription("Time out for this long instead of the mute role")
				.addChoices(...DURATIONS)
				.setRequired(false),
		)
		.addStringOption((option) =>
			option
				.setName("reason")
				.setDescription("Reason for the mute")
				.setMaxLength(REASON_MAX)
				.setRequired(false),
		),
	permission: PermissionFlagsBits.ModerateMembers,

	async execute(interaction) {
		const { guild } = interaction;
		const user = interaction.options.getUser("user");
		const duration = interaction.options.getInteger("duration");
		const reason =
			interaction.options.getString("reason") || "No reason provided";
		const reply = (title, description) =>
			interaction.reply({
				embeds: [fkzEmbed().setTitle(title).setDescription(description)],
				flags: MessageFlags.Ephemeral,
			});
		const fail = (content) => ephemeral(interaction, content);

		const member = await guild.members.fetch(user.id).catch(() => null);
		if (!member) return fail(`User <@${user.id}> is not in this server.`);
		const problem = targetProblem(interaction, member, "mute");
		if (problem) return fail(problem);

		if (duration) {
			if (!member.moderatable) return fail(`I can't time out <@${user.id}>.`);
			await member.timeout(duration * 1000, modReason(interaction, reason));
			const until = Math.floor(Date.now() / 1000) + duration;
			return reply(
				"Successfully Timed Out",
				`Timed out <@${user.id}> until <t:${until}:f>. Reason: ${reason}`,
			);
		}

		const roleData = await roles.findOne({ Guild: guild.id });
		if (!roleData) {
			return fail(
				"No mute role configured. Set one with `/set-mute-role`, or pick a duration.",
			);
		}
		const role = guild.roles.cache.get(roleData.Role);
		if (!role) return fail("Configured mute role no longer exists.");

		// Before the record so a failed add leaves none; also restores a removed role.
		if (!member.roles.cache.has(role.id)) {
			await member.roles.add(role, modReason(interaction, reason));
		}

		if (await mutes.exists({ Guild: guild.id, User: user.id })) {
			return fail(`User <@${user.id}> is already muted.`);
		}
		await mutes.create({
			Guild: guild.id,
			User: user.id,
			Reason: reason,
			Executor: interaction.user.id,
			Created: new Date(),
		});
		return reply(
			"Successfully Muted",
			`Muted <@${user.id}>. Reason: ${reason}`,
		);
	},
};
