const {
	SlashCommandBuilder,
	ModalBuilder,
	TextInputBuilder,
	TextInputStyle,
	ActionRowBuilder,
} = require("discord.js");
const {
	showRequestForm,
	readSteamId,
	submitRequest,
	reviewButtons,
} = require("../../utils/requests.js");

const STATUS_MESSAGE = {
	false: "Unfortunately your unban request has been denied.",
	true: "You have already been unbanned.",
	null: "You have already requested, please check again later.",
};

const modal = new ModalBuilder()
	.setCustomId("modalUnban")
	.setTitle("Unban Request form")
	.addComponents(
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("steamUnban")
				.setLabel("What is your SteamID, or Steam Profile URL")
				.setPlaceholder("STEAM_1:0:XXX, replace X with your ID")
				.setStyle(TextInputStyle.Short)
				.setMaxLength(100),
		),
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("reasonUnban")
				.setLabel("Why should you get unbanned?")
				.setPlaceholder(
					"Why were you banned? Why would we trust that you won't do it again? Etc.",
				)
				.setStyle(TextInputStyle.Paragraph)
				.setMaxLength(500),
		),
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("serverUnban")
				.setLabel("Which server were you banned from?")
				.setPlaceholder("Server name or ID")
				.setStyle(TextInputStyle.Short)
				.setMaxLength(200),
		),
	);

module.exports = {
	data: new SlashCommandBuilder()
		.setName("unban-request")
		.setDescription("Request to get unbanned from the servers"),
	cooldown: 10_000,

	execute(interaction) {
		return showRequestForm(interaction, {
			type: "unban",
			modal,
			disabled: "The unban requests are currently disabled.",
			statusMessages: STATUS_MESSAGE,
		});
	},

	components: {
		...reviewButtons,
		async modalUnban(interaction) {
			const steamId = await readSteamId(interaction, "steamUnban");
			if (!steamId) return;

			await submitRequest(interaction, {
				type: "unban",
				title: "New Unban Request",
				review: true,
				fields: [
					{ name: "SteamID64", value: steamId },
					{
						name: "Reasoning for unban",
						value: interaction.fields.getTextInputValue("reasonUnban"),
					},
					{
						name: "Server IP/Name",
						value: interaction.fields.getTextInputValue("serverUnban"),
					},
				],
			});
		},
	},
};
