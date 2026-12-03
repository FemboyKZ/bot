const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/invites.js");

module.exports = {
	name: Events.InviteDelete,
	async execute(invite, client) {
		const { guild } = invite;
		// Not dropped from the invite-use map: a single-use invite is deleted on
		// use, and guildMemberAdd needs it to attribute that join.
		// The delete payload only carries the code and channel.
		const logData = await logs.findOneAndDelete({
			Guild: guild.id,
			Invite: invite.code,
		});

		const channel = await getAuditChannel(guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ` })
			.setTitle("Invite Deleted")
			.addFields(
				{ name: "Invite", value: invite.url, inline: false },
				{
					name: "Creator",
					value: logData?.User ? `<@${logData.User}>` : "Unknown",
					inline: false,
				},
				{
					name: "Uses",
					value: logData
						? `${logData.Uses}${logData.MaxUses ? ` / ${logData.MaxUses}` : ""}`
						: "Unknown",
					inline: false,
				},
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
