const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { channelEmbed } = require("../../../utils/auditEmbeds.js");
const logs = require("../../../schemas/events/channels.js");

module.exports = {
	name: Events.ChannelDelete,
	async execute(channel, client) {
		if (!channel.guild) return;

		await logs.deleteOne({ Guild: channel.guild.id, Channel: channel.id });

		await logAudit(
			channel.guild,
			client,
			channelEmbed("Channel Deleted", channel),
		);
	},
};
