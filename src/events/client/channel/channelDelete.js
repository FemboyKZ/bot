const { Events, ChannelType } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/channels.js");

module.exports = {
	name: Events.ChannelDelete,
	async execute(channel, client) {
		if (!channel.guild) return;

		await logs.deleteOne({ Guild: channel.guild.id, Channel: channel.id });

		const auditChannel = await getAuditChannel(channel.guild, client);
		if (!auditChannel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${channel.id}` })
			.setTitle("Channel Deleted")
			.addFields(
				{ name: "Name", value: channel.name, inline: false },
				{ name: "Type", value: ChannelType[channel.type], inline: false },
				{
					name: "Topic",
					value: channel.topic?.slice(0, 1024) || "No Topic",
					inline: false,
				},
				{
					name: "Category",
					value: channel.parent?.name ?? "No Category",
					inline: false,
				},
			);

		await sendAudit(auditChannel, { embeds: [embed] });
	},
};
