const { Events, ChannelType } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/channels.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { channelDoc } = require("../../../utils/docs.js");

const show = (value) => `\`${String(value ?? "none").slice(0, 480)}\``;

module.exports = {
	name: Events.ChannelUpdate,
	async execute(oldChannel, newChannel, client) {
		if (!newChannel.guild) return;

		await logs.updateOne(
			{ Guild: newChannel.guild.id, Channel: newChannel.id },
			channelDoc(newChannel),
			{ upsert: true },
		);

		// Permission-only and position-only updates aren't logged.
		const changes = [
			["Name", (c) => c.name],
			["Category", (c) => c.parent?.name ?? c.parentId],
			["Topic", (c) => c.topic || null],
			["Type", (c) => ChannelType[c.type]],
		]
			.filter(([, get]) => get(oldChannel) !== get(newChannel))
			.map(([name, get]) => ({
				name,
				value: `${show(get(oldChannel))} → ${show(get(newChannel))}`,
				inline: false,
			}));
		if (!changes.length) return;

		const auditChannel = await getAuditChannel(newChannel.guild, client);
		if (!auditChannel) return;

		const embed = fkzEmbed()
			.setTitle("Channel Updated")
			.setFooter({ text: `FKZ • ID: ${newChannel.id}` })
			.addFields(changes);

		await sendAudit(auditChannel, { embeds: [embed] });
	},
};
