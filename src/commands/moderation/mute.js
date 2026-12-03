const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { outranks } = require("../../utils/permissions.js");
const { getAuditChannel, sendAudit } = require("../../utils/auditChannel.js");
const { fkzEmbed } = require("../../utils/embeds.js");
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
				// 512 audit-log limit minus the "Requested by moderator: " prefix.
				.setMaxLength(480)
				.setRequired(false),
		),
	permission: PermissionFlagsBits.ModerateMembers,

	async execute(interaction, client) {
		const { guild } = interaction;
		const user = interaction.options.getUser("user");
		const duration = interaction.options.getInteger("duration");
		const reason =
			interaction.options.getString("reason") || "No reason provided";
		const reply = (content) =>
			interaction.reply({ content, flags: MessageFlags.Ephemeral });

		const member = await guild.members.fetch(user.id).catch(() => null);
		if (!member) return reply(`User <@${user.id}> is not in this server.`);
		if (!outranks(interaction, member)) {
			return reply(`You can't mute <@${user.id}>, their role is above yours.`);
		}

		let until = null;
		if (duration) {
			if (!member.moderatable) return reply(`I can't time out <@${user.id}>.`);
			await member.timeout(
				duration * 1000,
				`Requested by moderator: ${reason}`,
			);
			until = Math.floor(Date.now() / 1000) + duration;
			await reply(
				`User <@${user.id}> has been timed out until <t:${until}:f>.`,
			);
		} else {
			const roleData = await roles.findOne({ Guild: guild.id });
			if (!roleData) {
				return reply(
					"No mute role configured. Set one with `/set-mute-role`, or pick a duration.",
				);
			}
			const role = guild.roles.cache.get(roleData.Role);
			if (!role) return reply("Configured mute role no longer exists.");

			// Before the record so a failed add leaves none; also restores a removed role.
			if (!member.roles.cache.has(role.id)) await member.roles.add(role);

			if (await mutes.exists({ Guild: guild.id, User: user.id })) {
				return reply(`User <@${user.id}> is already muted.`);
			}
			await mutes.create({
				Guild: guild.id,
				User: user.id,
				Reason: reason,
				Executor: interaction.user.id,
				Created: new Date(),
			});
			await reply(`User <@${user.id}> has been muted.`);
		}

		const channel = await getAuditChannel(guild, client);
		await sendAudit(channel, {
			embeds: [
				fkzEmbed()
					.setTitle(until ? "User Timed Out" : "User Muted")
					.setDescription(
						`**User:** <@${user.id}>\n**Reason:** ${reason}\n**Executor:** <@${interaction.user.id}>${
							until ? `\n**Until:** <t:${until}:f>` : ""
						}`,
					),
			],
		});
	},
};
