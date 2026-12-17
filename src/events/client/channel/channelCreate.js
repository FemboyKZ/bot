const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { channelEmbed } = require("../../../utils/auditEmbeds.js");
const logs = require("../../../schemas/events/channels.js");
const { channelDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.ChannelCreate,
	async execute(channel, client) {
		if (!channel.guild) return;

		await logs.updateOne(
			{ Guild: channel.guild.id, Channel: channel.id },
			channelDoc(channel),
			{ upsert: true },
		);

		await logAudit(
			channel.guild,
			client,
			channelEmbed("Channel Created", channel),
		);
	},
};
