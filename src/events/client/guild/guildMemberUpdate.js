const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { memberDoc } = require("../../../utils/docs.js");

const show = (value) => `\`${(value ?? "none").slice(0, 480)}\``;
const roleList = (ids) =>
	ids
		.map((id) => `<@&${id}>`)
		.join(", ")
		.slice(0, 1024);

module.exports = {
	name: Events.GuildMemberUpdate,
	async execute(oldMember, newMember, client) {
		const filter = { Guild: newMember.guild.id, User: newMember.id };
		const next = memberDoc(newMember);
		// Returns the pre-update record.
		const data = await logs.findOneAndUpdate(filter, next, { upsert: true });

		// Guild-level changes only. User-level fields (username, avatar, banner)
		// are handled by the UserUpdate event. A partial oldMember has no
		// nickname or roles, so the DB record stands in.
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
			if (prev[field] === next[field]) continue;
			embed.addFields({
				name,
				value: `${show(prev[field])} → ${show(next[field])}`,
				inline: false,
			});
		}

		const added = next.Roles.filter((id) => !prev.Roles.includes(id));
		const removed = prev.Roles.filter((id) => !next.Roles.includes(id));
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

		// A partial oldMember has neither value, and the DB doesn't store them.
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

		const channel = await getAuditChannel(newMember.guild, client);
		if (!channel) return;

		await sendAudit(channel, { embeds: [embed] });
	},
};
