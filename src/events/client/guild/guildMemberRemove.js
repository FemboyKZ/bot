const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { joinLimited } = require("../../../utils/fields.js");
const { memberDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.GuildMemberRemove,
	async execute(member, client) {
		// Flag as left instead of deleting the record;
		// a partial member lacks the fields to create one.
		// Pre-update record; stands in for an uncached member.
		const left = { Left: true, LeftAt: new Date() };
		const data = await logs.findOneAndUpdate(
			{ Guild: member.guild.id, User: member.id },
			member.partial ? left : { ...memberDoc(member), ...left },
			{ upsert: !member.partial },
		);

		const { guild } = member;
		const joined = member.joinedTimestamp ?? data?.Joined?.getTime();
		const roleIds = member.partial
			? (data?.Roles ?? [])
			: member.roles.cache.map((role) => role.id);
		const roles = joinLimited(
			roleIds.filter((id) => id !== guild.id).map((id) => `<@&${id}>`),
		);

		const embed = fkzEmbed()
			.setTitle(`${member.user.username} has left the server`)
			.setDescription(`<@${member.id}> has left the Server`)
			.setAuthor({
				name: `Member Left`,
				iconURL: member.user.displayAvatarURL({ size: 256 }),
			})
			.addFields(
				{
					name: "Joined",
					value: joined ? `<t:${Math.floor(joined / 1000)}:R>` : "Unknown",
					inline: true,
				},
				{ name: "Roles", value: roles || "None", inline: false },
			);

		await logAudit(member.guild, client, embed);
	},
};
