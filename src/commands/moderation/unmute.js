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
		.setName("unmute")
		.setDescription("Unmute a user")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user to unmute")
				.setRequired(true),
		),

	async execute(interaction, client) {
		if (!(await requireAdmin(interaction))) return;

		const { guild } = interaction;
		const user = interaction.options.getUser("user");
		const reply = (content) =>
			interaction.reply({ content, flags: MessageFlags.Ephemeral });

		const roleData = await roles.findOne({ Guild: guild.id });
		if (!roleData) {
			return reply(
				"No mute role configured. Set one with `/set-mute-role` first.",
			);
		}

		// First, so a failed removal keeps the record; also clears a hand-added role.
		const role = guild.roles.cache.get(roleData.Role);
		const member = await guild.members.fetch(user.id).catch(() => null);
		if (role && member?.roles.cache.has(role.id))
			await member.roles.remove(role);

		const mute = await mutes.findOneAndDelete({
			Guild: guild.id,
			User: user.id,
		});

		if (!mute) return reply(`User <@${user.id}> is already unmuted.`);
		await reply(`User <@${user.id}> has been unmuted.`);

		const channel = await getAuditChannel(guild, client);
		await channel?.send({
			embeds: [
				fkzEmbed()
					.setTitle("User Unmuted")
					.setDescription(
						`**User:** <@${user.id}>\n**Executor:** <@${interaction.user.id}>`,
					),
			],
		});
	},
};
