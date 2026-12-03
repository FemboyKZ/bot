const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { getAuditChannel } = require("../../utils/auditChannel.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const mutes = require("../../schemas/moderation/mutes.js");
const roles = require("../../schemas/moderation/muteRoles.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("mute")
		.setDescription("Mute a user")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user to mute")
				.setRequired(true),
		)
		.addStringOption((option) =>
			option
				.setName("reason")
				.setDescription("Reason for the mute")
				.setMaxLength(480)
				.setRequired(false),
		),

	async execute(interaction, client) {
		if (!(await requireAdmin(interaction))) return;

		const { guild } = interaction;
		const user = interaction.options.getUser("user");
		const reason =
			interaction.options.getString("reason") || "No reason provided";
		const reply = (content) =>
			interaction.reply({ content, flags: MessageFlags.Ephemeral });

		const member = await guild.members.fetch(user.id).catch(() => null);
		if (!member) return reply(`User <@${user.id}> is not in this server.`);

		const roleData = await roles.findOne({ Guild: guild.id });
		if (!roleData) {
			return reply(
				"No mute role configured. Set one with `/set-mute-role` first.",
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

		const channel = await getAuditChannel(guild, client);
		await channel?.send({
			embeds: [
				fkzEmbed()
					.setTitle("User Muted")
					.setDescription(
						`**User:** <@${user.id}>\n**Reason:** ${reason}\n**Executor:** <@${interaction.user.id}>`,
					),
			],
		});
	},
};
