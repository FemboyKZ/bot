const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/threads.js");

module.exports = {
	name: Events.ThreadDelete,
	async execute(thread, client) {
		const logData = await logs.findOneAndDelete({
			Guild: thread.guild.id,
			Thread: thread.id,
		});

		// Uncached threads arrive with ids only.
		const ownerId = thread.ownerId ?? logData?.User;
		const parentId = thread.parentId ?? logData?.Parent;
		const embed = fkzEmbed({ id: thread.id })
			.setTitle("Thread Deleted")
			.addFields(
				{
					name: "Name",
					value: thread.name ?? logData?.Name ?? "Unknown",
					inline: false,
				},
				{
					name: "Creator",
					value: ownerId ? `<@${ownerId}>` : "Unknown",
					inline: false,
				},
				{
					name: "Channel",
					value: parentId ? `<#${parentId}>` : "None",
					inline: false,
				},
				{
					name: "Auto Archive Time",
					value: `${thread.autoArchiveDuration ?? logData?.Auto ?? "Unknown"}`,
					inline: false,
				},
			);

		await logAudit(thread.guild, client, embed);
	},
};
