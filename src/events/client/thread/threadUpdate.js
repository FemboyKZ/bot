const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/threads.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { threadDoc } = require("../../../utils/docs.js");
const { changeField } = require("../../../utils/fields.js");

module.exports = {
	name: Events.ThreadUpdate,
	async execute(oldThread, newThread, client) {
		await logs.updateOne(
			{ Guild: newThread.guild.id, Thread: newThread.id },
			threadDoc(newThread),
			{ upsert: true },
		);

		const changes = [
			["Name", "name"],
			["Archived", "archived"],
			["Locked", "locked"],
			["Auto Archive", "autoArchiveDuration"],
		]
			.map(([name, key]) => changeField(name, oldThread[key], newThread[key]))
			.filter(Boolean);
		// Auto-archives (indistinguishable from manual ones) would flood the log.
		const autoArchived =
			changes.length === 1 && !oldThread.archived && newThread.archived;
		if (!changes.length || autoArchived) return;

		const channel = await getAuditChannel(newThread.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${newThread.id}` })
			.setTitle("Thread Edited")
			.addFields(changes);

		await sendAudit(channel, { embeds: [embed] });
	},
};
