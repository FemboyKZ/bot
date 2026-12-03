const { Events } = require("discord.js");
const { getSystem } = require("../../../utils/systemConfig.js");
const count = require("../../../schemas/moderation/actionCounts.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { removedByAntiLink } = require("../../../utils/antiLink.js");
const { findDeleteExecutor } = require("../../../utils/messageLog.js");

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

		const enabled = await getSystem(message.guild.id, "ghostping");
		if (!enabled) return;
		if (removedByAntiLink(message.id)) return;
		// Only a confirmed self-delete counts: undefined means the audit log is
		// unreadable, so a moderator delete can't be ruled out.
		if ((await findDeleteExecutor(message)) !== null) return;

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
