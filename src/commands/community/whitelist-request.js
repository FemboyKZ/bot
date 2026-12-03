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
const {
	submitRequest,
	reviewButtons,
	onAccept,
} = require("../../utils/requests.js");
const {
	isSteamCustomUrl,
	resolveSteamID64,
} = require("../../utils/validators.js");

const whitelistRole = process.env.WHITELIST_ROLE;
onAccept("whitelist", async (guild, userId) => {
	if (!whitelistRole) return "WHITELIST_ROLE isn't set; give the role by hand.";
	const member = await guild.members.fetch(userId).catch(() => null);
	if (!member) return "The requester left the server; role not given.";
	await member.roles.add(whitelistRole);
	return `Gave <@&${whitelistRole}>.`;
});

const STATUS_MESSAGE = {
	false:
		"Unfortunately your whitelist request has been denied, you will not be whitelisted.",
	true: "You have already been whitelisted.",
	null: "You have already requested, please check again later.",
};

const modal = new ModalBuilder()
	.setCustomId("modalWhitelist")
	.setTitle("Whitelist Request form")
	.addComponents(
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("steamWhitelist")
				.setLabel("What is your SteamID, or Steam Profile URL")
				.setPlaceholder("STEAM_1:0:XXX, replace X with your ID")
				.setStyle(TextInputStyle.Short)
				.setMaxLength(100),
		),
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("reasonWhitelist")
				.setLabel("Why should you get whitelisted")
				.setPlaceholder(
					"Do the owners know you? Were you whitelisted before? Are you a femboy? Etc.",
				)
				.setStyle(TextInputStyle.Paragraph)
				.setMaxLength(500),
		),
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId("requestWhitelist")
				.setLabel("Have you requested to join the WL SteamGroup?")
				.setPlaceholder("Yes/No")
				.setStyle(TextInputStyle.Short)
				.setMaxLength(20),
		),
	);

module.exports = {
	data: new SlashCommandBuilder()
		.setName("whitelist-request")
		.setDescription("Request to join the whitelist."),
	cooldown: 10_000,

	async execute(interaction) {
		if (interaction.member.roles.cache.has(whitelistRole)) {
			return interaction.reply({
				content: "You have already been whitelisted.",
				flags: MessageFlags.Ephemeral,
			});
		}

		const [statusData, data] = await Promise.all([
			status.findOne({ User: interaction.user.id, Type: "whitelist" }),
			schema.findOne({ Guild: interaction.guild.id, ID: "whitelist" }),
		]);

		if (statusData) {
			return interaction.reply({
				content: STATUS_MESSAGE[statusData.Status],
				flags: MessageFlags.Ephemeral,
			});
		}
		if (!data) {
			return interaction.reply({
				content: "The whitelist requests are currently disabled.",
				flags: MessageFlags.Ephemeral,
			});
		}
		await interaction.showModal(modal);
	},

	components: {
		...reviewButtons,
		async modalWhitelist(interaction) {
			const steam = interaction.fields.getTextInputValue("steamWhitelist");
			const reason = interaction.fields.getTextInputValue("reasonWhitelist");
			const request = interaction.fields.getTextInputValue("requestWhitelist");

			const steamId = resolveSteamID64(steam);
			if (!steamId) {
				return interaction.reply({
					content: isSteamCustomUrl(steam)
						? "Please enter a valid SteamID or Profile URL, not a custom URL."
						: "Please enter a valid SteamID or Profile URL",
					flags: MessageFlags.Ephemeral,
				});
			}

			// Judge the leading word only: "yes, I know" must not read as "no".
			const answer = request
				.trim()
				.toLowerCase()
				.match(/^(yes|y|no|n)\b/)?.[1];
			if (!answer) {
				return interaction.reply({
					content: `Please specify if you have requested to join the group with a simple "yes" or "no".`,
					flags: MessageFlags.Ephemeral,
				});
			}
			if (answer.startsWith("n")) {
				return interaction.reply({
					content:
						"Not requesting to the group will get you automatically denied.\nIf you want to request without joining the group, please create a ticket instead.",
					flags: MessageFlags.Ephemeral,
				});
			}

			await submitRequest(interaction, {
				type: "whitelist",
				title: "New Whitelist Request",
				review: true,
				fields: [
					{ name: "SteamID64", value: steamId },
					{ name: "Reasoning for whitelist", value: reason },
					{ name: "Requested to Group? Yes/No", value: request },
				],
			});
		},
	},
};
