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
		.setName("send-message")
		.setDescription("[Admin] Send a message as the FKZ bot")
		.addChannelOption((option) =>
			option
				.setName("channel")
				.setDescription("Channel to send the message in")
				.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
				.setRequired(false),
		)
		.addStringOption((option) =>
			option
				.setName("content")
				.setDescription("Text content of the message")
				.setRequired(false),
		)
		.addStringOption((option) =>
			option
				.setName("embeds")
				.setDescription("JSON array of embeds")
				.setRequired(false),
		)
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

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
		if (!Object.keys(payload).length) {
			return reply("Cannot send an empty message.");
		}

		try {
			const sent = await channel.send(payload);
			return reply(
				`Message sent successfully in ${channel}! [Jump to message](${sent.url})`,
			);
		} catch (error) {
			console.error("Error sending message:", error);
			return reply(`Error: ${error.message}`);
		}
	},
};
