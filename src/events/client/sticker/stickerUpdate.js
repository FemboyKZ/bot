const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/stickers.js");
const { stickerDoc } = require("../../../utils/docs.js");

const show = (value) => `\`${String(value ?? "none").slice(0, 480)}\``;

module.exports = {
	name: Events.GuildStickerUpdate,
	async execute(oldSticker, newSticker, client) {
		await logs.updateOne(
			{ Guild: newSticker.guildId, Sticker: newSticker.id },
			stickerDoc(newSticker),
			{ upsert: true },
		);

		const changes = [
			["Name", "name"],
			["Description", "description"],
			["Tags", "tags"],
			["Available", "available"],
		]
			.filter(([, key]) => oldSticker[key] !== newSticker[key])
			.map(([name, key]) => ({
				name,
				value: `${show(oldSticker[key])} → ${show(newSticker[key])}`,
				inline: false,
			}));
		if (!changes.length) return;

		const channel = await getAuditChannel(newSticker.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${newSticker.id}` })
			.setTitle("Sticker Edited")
			.addFields(changes);

		await sendAudit(channel, { embeds: [embed] });
	},
};
