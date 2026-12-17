const {
	SlashCommandBuilder,
	MessageFlags,
	PermissionFlagsBits,
} = require("discord.js");
const path = require("path");
const { fkzEmbed } = require("../../utils/embeds.js");
const { requireOwner } = require("../../utils/permissions.js");
const {
	loadCommands,
	registerCommands,
} = require("../../utils/handleCommands.js");

// Trailing separator so a sibling like commands-old/ isn't matched.
const COMMANDS_PATH = path.join(__dirname, "..") + path.sep;

module.exports = {
	data: new SlashCommandBuilder()
		.setName("reload-commands")
		.setDescription("[Owner] Reload all commands"),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction, client) {
		if (!(await requireOwner(interaction))) return;
		const embed = fkzEmbed().setTitle("Reload Bot Commands");

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		// Only commands (and their JSON configs) are re-read; utils/schemas stay cached.
		for (const key of Object.keys(require.cache)) {
			if (key.startsWith(COMMANDS_PATH)) delete require.cache[key];
		}

		try {
			loadCommands(client, COMMANDS_PATH);
			await registerCommands(client, { force: true });
			embed.setDescription("Commands reloaded successfully!").setColor("Green");
		} catch (error) {
			console.error("Reload error:", error);
			embed
				.setDescription(`Error reloading commands: ${error.message}`)
				.setColor("Red");
		}

		await interaction.editReply({ embeds: [embed] });
	},
};
