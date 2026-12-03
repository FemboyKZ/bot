const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { getAuditChannel, sendAudit } = require("../../utils/auditChannel.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const mutes = require("../../schemas/moderation/mutes.js");
const roles = require("../../schemas/moderation/muteRoles.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("unmute")
		.setDescription("Unmute a user (clears both the mute role and a timeout)")
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription("The user to unmute")
				.setRequired(true),
		),
	permission: PermissionFlagsBits.ModerateMembers,

	async execute(interaction, client) {
		const { guild } = interaction;
		const user = interaction.options.getUser("user");
		const reply = (content) =>
			interaction.reply({ content, flags: MessageFlags.Ephemeral });

		const member = await guild.members.fetch(user.id).catch(() => null);
		const timedOut = Boolean(member?.isCommunicationDisabled());
		if (timedOut) {
			await member.timeout(null, "Requested by moderator: unmute");
		}

		// First, so a failed removal keeps the record; also clears a hand-added role.
		const roleData = await roles.findOne({ Guild: guild.id });
		const role = roleData && guild.roles.cache.get(roleData.Role);
		if (role && member?.roles.cache.has(role.id)) {
			await member.roles.remove(role);
		}

		const mute = await mutes.findOneAndDelete({
			Guild: guild.id,
			User: user.id,
		});

		if (!mute && !timedOut) {
			return reply(`User <@${user.id}> is already unmuted.`);
		}
		await reply(`User <@${user.id}> has been unmuted.`);

		const channel = await getAuditChannel(guild, client);
		await sendAudit(channel, {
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
