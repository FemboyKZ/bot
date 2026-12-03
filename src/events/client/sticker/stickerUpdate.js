const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/stickers.js");
const { stickerDoc } = require("../../../utils/docs.js");
const { changeField } = require("../../../utils/fields.js");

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
			.map(([name, key]) => changeField(name, oldSticker[key], newSticker[key]))
			.filter(Boolean);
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
