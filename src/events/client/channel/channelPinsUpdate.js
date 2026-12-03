const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.ChannelPinsUpdate,
	async execute(channel, _date, client) {
		// Discord doesn't say which message was (un)pinned,
		// only that the set changed in this channel.
		if (!channel?.guild) return;

		const auditChannel = await getAuditChannel(channel.guild, client);
		if (!auditChannel) return;

		const embed = fkzEmbed()
			.setTitle("Channel Pins Updated")
			.setFooter({ text: `FKZ • ID: ${channel.id}` })
			.addFields({
				name: "Channel",
				value: `<#${channel.id}>`,
				inline: false,
			});

		await sendAudit(auditChannel, { embeds: [embed] });
	},
};
