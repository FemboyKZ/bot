const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/stickers.js");

module.exports = {
	name: Events.GuildStickerDelete,
	async execute(sticker, client) {
		await logs.deleteOne({ Guild: sticker.guildId, Sticker: sticker.id });

		const channel = await getAuditChannel(sticker.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • ID: ${sticker.id}` })
			.setTitle("Sticker Deleted")
			.addFields(
				{ name: "Name", value: sticker.name, inline: false },
				{
					name: "Created",
					value: `<t:${Math.floor(sticker.createdTimestamp / 1000)}:F>`,
					inline: false,
				},
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
