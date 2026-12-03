const { Events, AuditLogEvent, PermissionFlagsBits } = require("discord.js");
const schema = require("../../../schemas/baseSystem.js");
const count = require("../../../schemas/moderation/actionCounts.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { removedByAntiLink } = require("../../../utils/antiLink.js");

// Only deletes by others leave an audit entry. Discord folds repeats into the
// first entry, hence the wide window.
async function deletedByOther(message) {
	const me = message.guild.members.me;
	if (!me?.permissions.has(PermissionFlagsBits.ViewAuditLog)) return false;
	const logs = await message.guild
		.fetchAuditLogs({ type: AuditLogEvent.MessageDelete, limit: 10 })
		.catch(() => null);
	return Boolean(
		logs?.entries.some(
			(entry) =>
				entry.targetId === message.author.id &&
				entry.extra?.channel?.id === message.channelId &&
				Date.now() - entry.createdTimestamp < 5 * 60_000,
		),
	);
}

// Only cached messages can be checked: uncached deletes carry no mentions.
module.exports = {
	name: Events.MessageDelete,
	async execute(message, _client) {
		if (message.partial || !message.guild || message.author?.bot) return;

		const pinged = [
			...message.mentions.users
				.filter((user) => !user.bot && user.id !== message.author.id)
				.map((user) => `${user}`),
			...message.mentions.roles.map((role) => `${role}`),
			...(message.mentions.everyone ? ["@everyone/@here"] : []),
		];
		if (!pinged.length) return;

		const enabled = await schema.exists({
			Guild: message.guild.id,
			ID: "ghostping",
		});
		if (!enabled) return;
		if (removedByAntiLink(message.id) || (await deletedByOther(message))) {
			return;
		}

		const record = await count.findOneAndUpdate(
			{ Guild: message.guild.id, User: message.author.id, Type: "ghostping" },
			{ $inc: { Number: 1 } },
			{ upsert: true, returnDocument: "after" },
		);

		await message.channel.send({
			embeds: [
				fkzEmbed()
					.setTitle("Ghost ping detected")
					.setDescription(
						`${message.author} pinged ${pinged.join(", ")} and deleted the message.`,
					)
					.setFooter({ text: `Ghost pings by this user: ${record.Number}` }),
			],
			allowedMentions: { parse: [] },
		});
	},
};
