const {
	SlashCommandBuilder,
	ModalBuilder,
	TextInputBuilder,
	TextInputStyle,
	LabelBuilder,
} = require("discord.js");
const {
	showRequestForm,
	readSteamId,
	submitRequest,
	reviewButtons,
} = require("../../utils/requests.js");

// An accepted request is replaced by a new one, for users banned again.
const STATUS_MESSAGE = {
	false: "Unfortunately your unban request has been denied.",
	null: "You have already requested, please check again later.",
};

const modal = new ModalBuilder()
	.setCustomId("modalUnban")
	.setTitle("Unban Request form")
	.addLabelComponents(
		new LabelBuilder()
			.setLabel("What is your SteamID, or Steam Profile URL")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("steamUnban")
					.setPlaceholder("STEAM_1:0:XXX, replace X with your ID")
					.setStyle(TextInputStyle.Short)
					.setMaxLength(100),
			),
		new LabelBuilder()
			.setLabel("Why should you get unbanned?")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("reasonUnban")
					.setPlaceholder(
						"Why were you banned? Why would we trust that you won't do it again? Etc.",
					)
					.setStyle(TextInputStyle.Paragraph)
					.setMaxLength(500),
			),
		new LabelBuilder()
			.setLabel("Which server were you banned from?")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("serverUnban")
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
			renewAccepted: true,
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
				renewAccepted: true,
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
