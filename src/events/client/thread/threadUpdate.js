const { Events } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/threads.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { threadDoc } = require("../../../utils/docs.js");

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
			.filter(
				([, key]) => (oldThread[key] ?? null) !== (newThread[key] ?? null),
			)
			.map(([name, key]) => ({
				name,
				value: `\`${oldThread[key] ?? "none"}\` → \`${newThread[key] ?? "none"}\``,
				inline: false,
			}));
		if (!changes.length) return;

		const channel = await getAuditChannel(newThread.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${newThread.id}` })
			.setTitle("Thread Edited")
			.addFields(changes);

		await channel.send({ embeds: [embed] });
	},
};
