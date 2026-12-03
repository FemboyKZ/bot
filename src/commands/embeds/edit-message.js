const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { parseEmbeds } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("edit-message")
		.setDescription("[Admin] Edit a message sent by the FKZ bot")
		.addStringOption((option) =>
			option
				.setName("message")
				.setDescription("ID of the message to edit")
				.setRequired(true),
		)
		.addChannelOption((option) =>
			option
				.setName("channel")
				.setDescription("Channel where the message is located")
				.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
				.setRequired(false),
		)
		.addStringOption((option) =>
			option
				.setName("content")
				.setDescription("New text content")
				.setRequired(false),
		)
		.addStringOption((option) =>
			option
				.setName("embeds")
				.setDescription("JSON array of embeds (use [] to remove)")
				.setRequired(false),
		)
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const message = interaction.options.getString("message");
		const channel =
			interaction.options.getChannel("channel") || interaction.channel;
		const content = interaction.options.getString("content");
		const embeds = interaction.options.getString("embeds");
		const reply = (text) =>
			interaction.reply({ content: text, flags: MessageFlags.Ephemeral });

		const payload = {};
		if (content !== null) payload.content = content;
		if (embeds !== null) {
			try {
				payload.embeds = parseEmbeds(embeds);
			} catch (error) {
				return reply(`Embed error: ${error.message}`);
			}
		}
		if (!Object.keys(payload).length) return reply("No changes specified!");

		try {
			const target = await channel.messages.fetch(message);
			if (target.author.id !== interaction.client.user.id) {
				return reply("The specified message is not owned by FKZ bot.");
			}
			await target.edit(payload);
			return reply(
				`Message updated successfully! [Jump to Message](${target.url})`,
			);
		} catch (error) {
			console.error("Error editing message:", error);
			return reply(`Error: ${error.message}`);
		}
	},
};
