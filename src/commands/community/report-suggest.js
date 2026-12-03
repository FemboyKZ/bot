const {
	SlashCommandBuilder,
	ModalBuilder,
	TextInputBuilder,
	TextInputStyle,
	ActionRowBuilder,
} = require("discord.js");
const { showRequestForm, submitRequest } = require("../../utils/requests.js");

const modal = new ModalBuilder()
	.setCustomId("modalReport")
	.setTitle("Report/Suggestion form")
	.addComponents(
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("issueReport")
				.setLabel("What do you want to report/suggest")
				.setPlaceholder("A cheater? New server? Etc.")
				.setStyle(TextInputStyle.Short)
				.setMaxLength(200),
		),
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("infoReport")
				.setLabel("Explain what/who you're suggesting/reporting.")
				.setPlaceholder(
					"What happened? Where? / What makes your suggestion worth adding.",
				)
				.setStyle(TextInputStyle.Paragraph)
				.setMaxLength(500),
		),
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("moreReport")
				.setLabel("Anything to add?")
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
