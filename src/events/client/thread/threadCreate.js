const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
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

		const embed = fkzEmbed({ id: thread.id })
			.setTitle("Thread Created")
			.addFields(
				{ name: "Name", value: thread.name, inline: false },
				{
					name: "Creator",
					value: thread.ownerId ? `<@${thread.ownerId}>` : "Unknown",
					inline: false,
				},
				{
					name: "Channel",
					value: thread.parentId ? `<#${thread.parentId}>` : "None",
					inline: false,
				},
				{
					name: "Auto Archive Time",
					value: `${thread.autoArchiveDuration ?? "Unknown"}`,
					inline: false,
				},
				{ name: "Link", value: thread.url, inline: false },
			);

		await logAudit(thread.guild, client, embed);
	},
};
