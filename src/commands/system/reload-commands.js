const {
	SlashCommandBuilder,
	MessageFlags,
	PermissionFlagsBits,
} = require("discord.js");
const path = require("path");
const { fkzEmbed } = require("../../utils/embeds.js");

const COMMANDS_PATH = path.join(__dirname, "..");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("reload-commands")
		.setDescription("[Owner] Reload all commands")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

	async execute(interaction, client) {
		const embed = fkzEmbed().setTitle("Reload Bot Commands");

		if (interaction.user.id !== process.env.OWNER_ID) {
			embed
				.setDescription("This command is restricted to the bot owner!")
				.setColor("Red");
			return interaction.reply({
				embeds: [embed],
				flags: MessageFlags.Ephemeral,
			});
		}

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		// Only commands (and their JSON configs) are re-read; utils/schemas stay cached.
		for (const key of Object.keys(require.cache)) {
			if (key.startsWith(COMMANDS_PATH)) delete require.cache[key];
		}

		try {
			client.loadCommands(COMMANDS_PATH);
			await client.registerCommands();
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
