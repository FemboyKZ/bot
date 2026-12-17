const { MessageFlags } = require("discord.js");

const ephemeral = (interaction, content) =>
	interaction.reply({ content, flags: MessageFlags.Ephemeral });

module.exports = { ephemeral };
