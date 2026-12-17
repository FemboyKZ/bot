const { Events, PermissionFlagsBits } = require("discord.js");
const autoroles = require("../../../schemas/autoRoles.js");
const mutes = require("../../../schemas/moderation/mutes.js");
const muteRoles = require("../../../schemas/moderation/muteRoles.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const inviteData = require("../../../schemas/events/invites.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { memberDoc } = require("../../../utils/docs.js");
const { roleProblem } = require("../../../utils/permissions.js");
const { joinLimited } = require("../../../utils/fields.js");
const { findUsedInvite } = require("../../../utils/invites.js");

// Never handed back on rejoin: a kicked or banned moderator must not regain these just by coming back.
const ELEVATED = [
	PermissionFlagsBits.Administrator,
	PermissionFlagsBits.ManageGuild,
	PermissionFlagsBits.ManageRoles,
	PermissionFlagsBits.ManageChannels,
	PermissionFlagsBits.ManageMessages,
	PermissionFlagsBits.ManageThreads,
	PermissionFlagsBits.ManageWebhooks,
	PermissionFlagsBits.ManageNicknames,
	PermissionFlagsBits.ManageGuildExpressions,
	PermissionFlagsBits.ManageEvents,
	PermissionFlagsBits.BanMembers,
	PermissionFlagsBits.KickMembers,
	PermissionFlagsBits.ModerateMembers,
	PermissionFlagsBits.MuteMembers,
	PermissionFlagsBits.DeafenMembers,
	PermissionFlagsBits.MoveMembers,
	PermissionFlagsBits.MentionEveryone,
	PermissionFlagsBits.ViewAuditLog,
];

const NEW_ACCOUNT_DAYS = 7;

module.exports = {
	name: Events.GuildMemberAdd,
	async execute(member, client) {
		const { guild } = member;

		const [autoroleData, previous, muted, muteRole] = await Promise.all([
			autoroles.findOne({ Guild: guild.id }),
			logs.findOne({ Guild: guild.id, User: member.id, Left: true }),
			mutes.exists({ Guild: guild.id, User: member.id }),
			muteRoles.findOne({ Guild: guild.id }),
		]);
		const restored = (previous?.Roles ?? [])
			.map((id) => guild.roles.cache.get(id))
			.filter(
				(role) => role && !roleProblem(role) && !role.permissions.any(ELEVATED),
			);
		const roleIds = new Set([
			...(autoroleData?.Roles ?? []),
			...restored.map((role) => role.id),
		]);
		if (muted && muteRole) roleIds.add(muteRole.Role);
		const roles = [...roleIds]
			.map((id) => guild.roles.cache.get(id))
			.filter((role) => role && !roleProblem(role));
		if (roles.length) {
			// One request; per-role adds hit the rate limit on raids.
			await member.roles
				.add(roles)
				.catch((e) => console.error("Failed to give roles on join:", e));
		}

		const invite = await findUsedInvite(guild);
		if (invite?.uses !== undefined) {
			await inviteData.updateOne(
				{ Guild: guild.id, Invite: invite.code },
				{ Uses: invite.uses },
			);
		}

		// memberDoc resets Left/LeftAt, so a returning member is re-flagged.
		await logs.updateOne(
			{ Guild: guild.id, User: member.id },
			memberDoc(member),
			{
				upsert: true,
			},
		);

		const inviterId = invite?.inviterId;
		const created = member.user.createdTimestamp;
		const isNew = Date.now() - created < NEW_ACCOUNT_DAYS * 86_400_000;
		const embed = fkzEmbed({ id: member.id })
			.setTitle(`${member.user.username} Has Joined the Server!`)
			.setAuthor({
				name: "Member Joined",
				iconURL: member.user.displayAvatarURL({ size: 256 }),
			})
			.addFields(
				{
					name: "User",
					value: `<@${member.id}> - \`${member.user.username}\``,
					inline: true,
				},
				{
					name: "Account Created",
					value: `<t:${Math.floor(created / 1000)}:R>${isNew ? " - **new account**" : ""}`,
					inline: true,
				},
				{
					name: "Roles Restored",
					value: joinLimited(restored) || "None",
					inline: false,
				},
				{
					name: "Inviter",
					value: inviterId ? `<@${inviterId}>` : "None",
					inline: false,
				},
				{
					name: "Invite",
					value: invite
						? `<https://discord.gg/${invite.code}>`
						: "Unknown / Vanity",
					inline: false,
				},
			);

		await logAudit(guild, client, embed);
	},
};
