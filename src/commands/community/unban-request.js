const {
	SlashCommandBuilder,
	ModalBuilder,
	TextInputBuilder,
	TextInputStyle,
	ActionRowBuilder,
	MessageFlags,
} = require("discord.js");
const schema = require("../../schemas/baseSystem.js");
const status = require("../../schemas/requestStatus.js");
const { createCooldown } = require("../../utils/cooldown.js");
const { submitRequest, reviewButtons } = require("../../utils/requests.js");
const {
	isSteamCustomUrl,
	resolveSteamID64,
} = require("../../utils/validators.js");

const cooldown = createCooldown(10000);

const STATUS_MESSAGE = {
	false:
		"Unfortunately your unban request has been denied, you can request again later.",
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

	async execute(interaction) {
		if (!interaction.guild) return;

		const [statusData, data] = await Promise.all([
			status.findOne({ User: interaction.user.id, Type: "unban" }),
			schema.findOne({ Guild: interaction.guild.id, ID: "unban" }),
		]);

		if (statusData) {
			return interaction.reply({
				content: STATUS_MESSAGE[statusData.Status],
				flags: MessageFlags.Ephemeral,
			});
		}
		if (!data) {
			return interaction.reply({
				content: "The unban requests are currently disabled.",
				flags: MessageFlags.Ephemeral,
			});
		}
		if (cooldown.hit(interaction.user.id)) {
			return interaction.reply({
				content: "You are on a cooldown! Try again in a few seconds.",
				flags: MessageFlags.Ephemeral,
			});
		}

		await interaction.showModal(modal);
	},

	components: {
		...reviewButtons,
		async modalUnban(interaction) {
			const steam = interaction.fields.getTextInputValue("steamUnban");
			const steamId = resolveSteamID64(steam);
			if (!steamId) {
				return interaction.reply({
					content: isSteamCustomUrl(steam)
						? "Please enter a valid SteamID or Profile URL, not a custom URL."
						: "Please enter a valid SteamID or Profile URL",
					flags: MessageFlags.Ephemeral,
				});
			}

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
