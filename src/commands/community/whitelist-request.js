const {
	SlashCommandBuilder,
	ModalBuilder,
	TextInputBuilder,
	TextInputStyle,
	LabelBuilder,
	MessageFlags,
} = require("discord.js");
const {
	showRequestForm,
	readSteamId,
	submitRequest,
	reviewButtons,
	onAccept,
} = require("../../utils/requests.js");

const whitelistRole = process.env.WHITELIST_ROLE;
onAccept("whitelist", async (guild, userId) => {
	if (!whitelistRole) return "WHITELIST_ROLE isn't set; give the role by hand.";
	if (!guild.roles.cache.has(whitelistRole)) {
		return "WHITELIST_ROLE isn't a role in this server; give a role by hand.";
	}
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
	.addLabelComponents(
		new LabelBuilder()
			.setLabel("What is your SteamID, or Steam Profile URL")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("steamWhitelist")
					.setPlaceholder("STEAM_1:0:XXX, replace X with your ID")
					.setStyle(TextInputStyle.Short)
					.setMaxLength(100),
			),
		new LabelBuilder()
			.setLabel("Why should you get whitelisted")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("reasonWhitelist")
					.setPlaceholder(
						"Do the owners know you? Were you whitelisted before? Are you a femboy? Etc.",
					)
					.setStyle(TextInputStyle.Paragraph)
					.setMaxLength(500),
			),
		new LabelBuilder()
			.setLabel("Have you requested to join the WL SteamGroup?")
			.setTextInputComponent(
				new TextInputBuilder()
					.setCustomId("requestWhitelist")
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

		return showRequestForm(interaction, {
			type: "whitelist",
			modal,
			disabled: "The whitelist requests are currently disabled.",
			statusMessages: STATUS_MESSAGE,
		});
	},

	components: {
		...reviewButtons,
		async modalWhitelist(interaction) {
			const steamId = await readSteamId(interaction, "steamWhitelist");
			if (!steamId) return;
			const reason = interaction.fields.getTextInputValue("reasonWhitelist");
			const request = interaction.fields.getTextInputValue("requestWhitelist");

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
