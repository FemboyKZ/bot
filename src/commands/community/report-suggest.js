const {
	SlashCommandBuilder,
	ModalBuilder,
	TextInputBuilder,
	TextInputStyle,
	LabelBuilder,
} = require("discord.js");
const { showRequestForm, submitRequest } = require("../../utils/requests.js");

const modal = new ModalBuilder()
	.setCustomId("modalReport")
	.setTitle("Report/Suggestion form")
	.addLabelComponents(
		new LabelBuilder()
			.setLabel("What do you want to report/suggest")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("issueReport")
					.setPlaceholder("A cheater? New server? Etc.")
					.setStyle(TextInputStyle.Short)
					.setMaxLength(200),
			),
		new LabelBuilder()
			.setLabel("Explain what/who you're suggesting/reporting.")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("infoReport")
					.setPlaceholder(
						"What happened? Where? / What makes your suggestion worth adding.",
					)
					.setStyle(TextInputStyle.Paragraph)
					.setMaxLength(500),
			),
		new LabelBuilder()
			.setLabel("Anything to add?")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("moreReport")
					.setPlaceholder("Links to images/videos for proof/concepts? Etc.")
					.setStyle(TextInputStyle.Short)
					.setRequired(false)
					.setMaxLength(500),
			),
	);

module.exports = {
	data: new SlashCommandBuilder()
		.setName("report-or-suggest")
		.setDescription("Report an issue, or suggest an idea/improvement."),
	cooldown: 10_000,

	execute(interaction) {
		return showRequestForm(interaction, {
			type: "report",
			modal,
			disabled: "The reports/suggestions are currently disabled.",
		});
	},

	components: {
		async modalReport(interaction) {
			const value = (id) => interaction.fields.getTextInputValue(id);
			await submitRequest(interaction, {
				type: "report",
				title: "New Report/Suggestion Request",
				color: "Red",
				fields: [
					{ name: "Reported issue / Suggestion", value: value("issueReport") },
					{ name: "Issue/Suggestion in detail", value: value("infoReport") },
					{
						name: "More info, such as links.",
						value: value("moreReport") || "None",
					},
				],
			});
		},
	},
};
