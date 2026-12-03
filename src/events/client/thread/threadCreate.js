const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/threads.js");
const { threadDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.ThreadCreate,
	async execute(thread, newlyCreated, client) {
		await logs.updateOne(
			{ Guild: thread.guild.id, Thread: thread.id },
			threadDoc(thread),
			{ upsert: true },
		);

		// Also emitted when the bot is added to an existing thread.
		if (!newlyCreated) return;

		const channel = await getAuditChannel(thread.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${thread.id}` })
			.setTitle("Thread Created")
			.addFields(
				{ name: "Name", value: thread.name, inline: false },
				{
					name: "Creator",
					value: thread.ownerId ? `<@${thread.ownerId}>` : "unknown",
					inline: false,
				},
				{
					name: "Channel",
					value: thread.parentId ? `<#${thread.parentId}>` : "none",
					inline: false,
				},
				{
					name: "Auto Archive Time",
					value: `${thread.autoArchiveDuration ?? "unknown"}`,
					inline: false,
				},
				{ name: "Link", value: thread.url, inline: false },
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
