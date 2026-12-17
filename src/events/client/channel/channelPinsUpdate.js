const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.ChannelPinsUpdate,
	async execute(channel, _date, client) {
		// Discord doesn't say which message was (un)pinned, only that the set changed in this channel.
		if (!channel?.guild) return;

		const embed = fkzEmbed({ id: channel.id })
			.setTitle("Channel Pins Updated")
			.addFields({
				name: "Channel",
				value: `<#${channel.id}>`,
				inline: false,
			});

		await logAudit(channel.guild, client, embed);
	},
};
