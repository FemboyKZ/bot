const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { memberDoc } = require("../../../utils/docs.js");
const { changeField, joinLimited } = require("../../../utils/fields.js");
const mutes = require("../../../schemas/moderation/mutes.js");
const muteRoles = require("../../../schemas/moderation/muteRoles.js");

const roleList = (ids) => joinLimited(ids.map((id) => `<@&${id}>`));

// Taking the mute role off by hand ends the mute, or a rejoin would re-add it.
async function clearMuteIfUnmuted(member, removedRoleIds) {
	const muteRole = await muteRoles.findOne({ Guild: member.guild.id });
	if (muteRole && removedRoleIds.includes(muteRole.Role)) {
		await mutes.deleteOne({ Guild: member.guild.id, User: member.id });
	}
}

module.exports = {
	name: Events.GuildMemberUpdate,
	async execute(oldMember, newMember, client) {
		const filter = { Guild: newMember.guild.id, User: newMember.id };
		const next = memberDoc(newMember);
		// Returns the pre-update record.
		const data = await logs.findOneAndUpdate(filter, next, { upsert: true });

		// Guild-level changes only.
		// User-level fields (username, avatar, banner) are handled by the UserUpdate event.
		// A partial oldMember has no nickname or roles, so the DB record stands in.
		const prev = oldMember.partial
			? {
					Nickname: data?.Nickname ?? null,
					Displayname: data?.Displayname ?? null,
					Roles: data?.Roles ?? [],
				}
			: memberDoc(oldMember);

		const embed = fkzEmbed()
			.setAuthor({ name: `${newMember.user.username} (${newMember.id})` })
			.setTitle("Member Profile Updated");

		for (const [field, name] of [
			["Nickname", "Nickname"],
			["Displayname", "Display Name"],
		]) {
			const change = changeField(name, prev[field], next[field]);
			if (change) embed.addFields(change);
		}

		const added = next.Roles.filter((id) => !prev.Roles.includes(id));
		const removed = prev.Roles.filter((id) => !next.Roles.includes(id));
		if (removed.length) await clearMuteIfUnmuted(newMember, removed);
		if (added.length) {
			embed.addFields({
				name: "Roles Added",
				value: roleList(added),
				inline: true,
			});
		}
		if (removed.length) {
			embed.addFields({
				name: "Roles Removed",
				value: roleList(removed),
				inline: true,
			});
		}

		// A partial oldMember has none of these, and the DB doesn't store them.
		if (!oldMember.partial) {
			const wasOut = oldMember.isCommunicationDisabled();
			const isOut = newMember.isCommunicationDisabled();
			const until = newMember.communicationDisabledUntilTimestamp;
			if (
				wasOut !== isOut ||
				(isOut && until !== oldMember.communicationDisabledUntilTimestamp)
			) {
				embed.addFields({
					name: "Timeout",
					value: isOut ? `Until <t:${Math.floor(until / 1000)}:f>` : "Removed",
					inline: false,
				});
			}
			if (oldMember.avatar !== newMember.avatar) {
				embed.addFields({
					name: "Server Avatar",
					value: [
						oldMember.avatar &&
							`[Old](<${oldMember.avatarURL({ size: 128 })}>)`,
						newMember.avatar
							? `[New](<${newMember.avatarURL({ size: 128 })}>)`
							: "Removed",
					]
						.filter(Boolean)
						.join("\n"),
					inline: false,
				});
			}
			if (oldMember.premiumSinceTimestamp !== newMember.premiumSinceTimestamp) {
				embed.addFields({
					name: "Boost",
					value: newMember.premiumSince
						? "Started boosting"
						: "Stopped boosting",
					inline: false,
				});
			}
		}

		if (!embed.data.fields?.length) return;

		await logAudit(newMember.guild, client, embed);
	},
};
