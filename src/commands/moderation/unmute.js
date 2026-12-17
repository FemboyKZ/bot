const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { targetProblem, modReason } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const { ephemeral } = require("../../utils/interactions.js");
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

	async execute(interaction) {
		const { guild } = interaction;
		const user = interaction.options.getUser("user");
		const reply = (title, description) =>
			interaction.reply({
				embeds: [fkzEmbed().setTitle(title).setDescription(description)],
				flags: MessageFlags.Ephemeral,
			});
		const fail = (content) => ephemeral(interaction, content);
		const filter = { Guild: guild.id, User: user.id };
		const reason = modReason(interaction, "unmute");

		const member = await guild.members.fetch(user.id).catch(() => null);
		const problem = member && targetProblem(interaction, member, "unmute");
		if (problem) return fail(problem);

		// Read first: guildMemberUpdate drops the record once the role is removed.
		const [hadRecord, roleData] = await Promise.all([
			mutes.exists(filter),
			roles.findOne({ Guild: guild.id }),
		]);

		const timedOut = Boolean(member?.isCommunicationDisabled());
		if (timedOut) {
			if (!member.moderatable)
				return fail(`I can't lift <@${user.id}>'s timeout.`);
			await member.timeout(null, reason);
		}

		// Before the record, so a failed removal keeps it; also clears a hand-added role.
		const role = roleData && guild.roles.cache.get(roleData.Role);
		const hadRole = Boolean(role && member?.roles.cache.has(role.id));
		if (hadRole) await member.roles.remove(role, reason);
		await mutes.deleteOne(filter);

		if (!hadRecord && !timedOut && !hadRole) {
			return fail(`User <@${user.id}> is already unmuted.`);
		}
		return reply("Successfully Unmuted", `Unmuted <@${user.id}>.`);
	},
};
