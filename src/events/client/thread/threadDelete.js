const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/threads.js");

module.exports = {
	name: Events.ThreadDelete,
	async execute(thread, client) {
		const logData = await logs.findOneAndDelete({
			Guild: thread.guild.id,
			Thread: thread.id,
		});

		const channel = await getAuditChannel(thread.guild, client);
		if (!channel) return;

		// Uncached threads arrive with ids only.
		const ownerId = thread.ownerId ?? logData?.User;
		const parentId = thread.parentId ?? logData?.Parent;
		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${thread.id}` })
			.setTitle("Thread Deleted")
			.addFields(
				{
					name: "Name",
					value: thread.name ?? logData?.Name ?? "unknown",
					inline: false,
				},
				{
					name: "Creator",
					value: ownerId ? `<@${ownerId}>` : "unknown",
					inline: false,
				},
				{
					name: "Channel",
					value: parentId ? `<#${parentId}>` : "none",
					inline: false,
				},
				{
					name: "Auto Archive Time",
					value: `${thread.autoArchiveDuration ?? logData?.Auto ?? "unknown"}`,
					inline: false,
				},
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
