const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
} = require("discord.js");
const { messagePayload } = require("../../utils/messages.js");
const { ephemeral } = require("../../utils/interactions.js");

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
		),
	permission: PermissionFlagsBits.Administrator,
	async execute(interaction) {
		const channel =
			interaction.options.getChannel("channel") || interaction.channel;
		const reply = (text) => ephemeral(interaction, text);

		const { payload, error } = messagePayload(interaction.options);
		if (error) return reply(error);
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
