const { Collection, Events } = require("discord.js");
const autoroles = require("../../../schemas/autoRoles.js");
const mutes = require("../../../schemas/moderation/mutes.js");
const muteRoles = require("../../../schemas/moderation/muteRoles.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { memberDoc } = require("../../../utils/docs.js");

const UNKNOWN_AVATAR =
	"https://files.femboykz.com/web/images/avatars/unknown.png?raw=1";

async function findUsedInvite(guild, client) {
	try {
		const invites = await guild.invites.fetch();
		const cached = client.invites.get(guild.id) ?? new Collection();
		client.invites.set(
			guild.id,
			new Collection(invites.map((i) => [i.code, i.uses])),
		);
		return invites.find((i) => i.uses > (cached.get(i.code) ?? 0)) ?? null;
	} catch (error) {
		console.error("Failed to fetch invites (missing ManageGuild?):", error);
		return null;
	}
}

module.exports = {
	name: Events.GuildMemberAdd,
	async execute(member, client) {
		const { guild } = member;

		// Auto roles
		const autoroleData = await autoroles.findOne({ Guild: guild.id });
		for (const roleId of autoroleData?.Roles ?? []) {
			const role = guild.roles.cache.get(roleId);
			if (!role) continue;
			try {
				await member.roles.add(role);
			} catch (e) {
				console.error(`Failed to add autorole ${roleId}:`, e);
			}
		}

		// Re-apply mute role on rejoin.
		if (await mutes.exists({ Guild: guild.id, User: member.id })) {
			const muteRole = await muteRoles.findOne({ Guild: guild.id });
			const role = muteRole && guild.roles.cache.get(muteRole.Role);
			if (role) {
				try {
					await member.roles.add(role);
				} catch (e) {
					console.error("Failed to re-apply mute role:", e);
				}
			}
		}

		const invite = await findUsedInvite(guild, client);

		// memberDoc resets Left/LeftAt, so a returning member is re-flagged.
		await logs.updateOne(
			{ Guild: guild.id, User: member.id },
			memberDoc(member),
			{
				upsert: true,
			},
		);

		const channel = await getAuditChannel(guild, client);
		if (!channel) return;

		const inviterId = invite?.inviterId;
		const embed = fkzEmbed()
			.setTitle(`${member.user.username} Has Joined the Server!`)
			.setFooter({ text: `FKZ • ID: ${member.id}` })
			.setAuthor({
				name: "Member Joined",
				iconURL: member.user.avatarURL({ size: 256 }) || UNKNOWN_AVATAR,
			})
			.addFields(
				{
					name: "User",
					value: `<@${member.id}> - \`${member.user.username}\``,
					inline: true,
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

		await channel.send({ embeds: [embed] });
	},
};
