const { Events } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.GuildMemberRemove,
	async execute(member, client) {
		// Flag as left instead of deleting the record.
		await logs.updateOne(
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
				iconURL: member.user.displayAvatarURL({ size: 256 }),
			});

		await channel.send({ embeds: [embed] });
	},
};
