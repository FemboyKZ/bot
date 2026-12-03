const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("poll")
		.setDescription("[Admin] Create a vote poll")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addStringOption((option) =>
			option
				.setName("description")
				.setDescription("specify the thing to vote for")
				.setRequired(true),
		)
		.addChannelOption((option) =>
			option
				.setName("channel")
				.setDescription("channel you would like to send the vote poll to")
				.addChannelTypes(ChannelType.GuildText)
				.setRequired(true),
		),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const channel = interaction.options.getChannel("channel");
		const description = interaction.options.getString("description");

		const message = await channel.send({
			embeds: [fkzEmbed().setDescription(description)],
		});
		await message.react("✅");
		await message.react("❌");

		await interaction.reply({
			content: `Poll created: ${message.url}`,
			flags: MessageFlags.Ephemeral,
		});
	},
};
