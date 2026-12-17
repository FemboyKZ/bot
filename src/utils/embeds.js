const { EmbedBuilder } = require("discord.js");

const FKZ_COLOR = "#ff00b3";
const FKZ_BANNER = "https://files.femboykz.com/web/images/wide.png?raw=1";
const DEVELOPER_ID = "289767921956290580";

// Static info embeds pass `{ timestamp: false }`; `id` sets the "FKZ • ID: <id>" footer.
function fkzEmbed({ timestamp = true, id } = {}) {
	const embed = new EmbedBuilder().setColor(FKZ_COLOR);
	if (id !== undefined) embed.setFooter({ text: `FKZ • ID: ${id}` });
	return timestamp ? embed.setTimestamp() : embed;
}

module.exports = { fkzEmbed, FKZ_BANNER, DEVELOPER_ID };
