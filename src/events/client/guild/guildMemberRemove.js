const { Events } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

const UNKNOWN_AVATAR =
	"https://files.femboykz.com/web/images/avatars/unknown.png?raw=1";

module.exports = {
	name: Events.GuildMemberRemove,
	async execute(member, client) {
		// Flag as left instead of deleting the record.
		const logData = await logs.findOneAndUpdate(
			{ Guild: member.guild.id, User: member.id },
			{ Left: true, LeftAt: new Date() },
		);

		const channel = await getAuditChannel(member.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle(`${member.user.username} has left the server`)
			.setDescription(`<@${member.id}> has left the Server`)
			.setAuthor({
				name: `Member Left`,
				iconURL:
					member.user.avatarURL({ size: 256 }) ||
					logData?.Avatar ||
					UNKNOWN_AVATAR,
			});

		await channel.send({ embeds: [embed] });
	},
};
