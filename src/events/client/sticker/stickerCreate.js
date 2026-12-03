const { Events, StickerFormatType } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/stickers.js");
const { stickerDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.GuildStickerCreate,
	async execute(sticker, client) {
		await logs.updateOne(
			{ Guild: sticker.guildId, Sticker: sticker.id },
			stickerDoc(sticker),
			{ upsert: true },
		);

		const channel = await getAuditChannel(sticker.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${sticker.id}` })
			.setTitle("Sticker Created")
			.addFields(
				{ name: "Name", value: sticker.name, inline: false },
				{
					name: "Description",
					value: (sticker.description || "none").slice(0, 1024),
					inline: false,
				},
				{
					name: "Format",
					value: StickerFormatType[sticker.format],
					inline: false,
				},
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
