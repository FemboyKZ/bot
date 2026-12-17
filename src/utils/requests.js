const {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	MessageFlags,
} = require("discord.js");
const { ephemeral } = require("./interactions.js");
const status = require("../schemas/requestStatus.js");
const { fkzEmbed, FKZ_BANNER } = require("./embeds.js");
const { requireAdmin } = require("./permissions.js");
const { getSystem } = require("./systemConfig.js");
const { isSteamCustomUrl, resolveSteamID64 } = require("./validators.js");

// Shows the form unless it's off, or, with `statusMessages` (keyed by the stored Status),
// the user already has a request of `type` in this guild.
// With `renewAccepted`, an accepted request doesn't block a new one.
async function showRequestForm(
	interaction,
	{ type, modal, disabled, statusMessages, renewAccepted },
) {
	const [system, existing] = await Promise.all([
		getSystem(interaction.guild.id, type),
		statusMessages &&
			status.findOne({
				Guild: interaction.guild.id,
				User: interaction.user.id,
				Type: type,
			}),
	]);
	if (existing && !(renewAccepted && existing.Status === true)) {
		return ephemeral(interaction, statusMessages[existing.Status]);
	}
	if (!system) return ephemeral(interaction, disabled);
	return interaction.showModal(modal);
}

// The SteamID64 typed into `fieldId`, or null after telling the user why not.
async function readSteamId(interaction, fieldId) {
	const input = interaction.fields.getTextInputValue(fieldId);
	const steamId = resolveSteamID64(input);
	if (steamId) return steamId;
	await ephemeral(
		interaction,
		isSteamCustomUrl(input)
			? "Please enter a valid SteamID or Profile URL, not a custom URL."
			: "Please enter a valid SteamID or Profile URL",
	);
	return null;
}

// With `review`, adds accept/deny buttons and a pending requestStatus record,
// replacing an accepted one with `renewAccepted`.
async function submitRequest(
	interaction,
	{ type, title, fields, review, color, renewAccepted },
) {
	const data = await getSystem(interaction.guild.id, type);
	const channel = data && interaction.guild.channels.cache.get(data.Channel);
	if (!channel) {
		return ephemeral(
			interaction,
			"This form is currently disabled, please try again later.",
		);
	}

	const embed = fkzEmbed()
		.setTitle(title)
		.setImage(FKZ_BANNER)
		.setDescription(
			`Requesting member: ${interaction.user.username} (${interaction.user.id})\nIn Server: ${interaction.guild.name} (${interaction.guild.id})`,
		)
		.addFields(fields.map((field) => ({ ...field, inline: false })));
	if (color) embed.setColor(color);

	const components = review
		? [
				new ActionRowBuilder().addComponents(
					new ButtonBuilder()
						.setCustomId("accept-request")
						.setLabel("Accept Request")
						.setStyle(ButtonStyle.Success),
					new ButtonBuilder()
						.setCustomId("deny-request")
						.setLabel("Deny Request")
						.setStyle(ButtonStyle.Danger),
				),
			]
		: [];

	const msg = await channel.send({ embeds: [embed], components });
	if (review) {
		const filter = {
			Guild: interaction.guild.id,
			User: interaction.user.id,
			Type: type,
		};
		try {
			if (renewAccepted) await status.deleteOne({ ...filter, Status: true });
			await status.create({
				...filter,
				Message: msg.id,
				Status: null,
				Created: new Date(),
			});
		} catch (error) {
			await msg.delete().catch(() => {});
			// Two modals opened before either was submitted.
			if (error.code !== 11000) throw error;
			return ephemeral(interaction, "You have already submitted this request.");
		}
	}

	return ephemeral(interaction, "Your request has been submitted.");
}

// Extra work on accept per request type, registered by the request commands.
// An action may return a note to show on the reviewed request.
const acceptActions = new Map();

function onAccept(type, action) {
	acceptActions.set(type, action);
}

function reviewButton(accepted) {
	return async (interaction) => {
		if (!(await requireAdmin(interaction))) return;
		// The accept action and the DM can outlast the 3s response window.
		await interaction.deferUpdate();

		const data = await status.findOneAndUpdate(
			{ Message: interaction.message.id, Status: null },
			{
				Status: accepted,
				Reviewer: interaction.user.id,
				Reviewed: new Date(),
			},
		);
		if (!data) {
			return interaction.followUp({
				content: "No pending request found for this message.",
				flags: MessageFlags.Ephemeral,
			});
		}

		const notes = [];
		const action = accepted && acceptActions.get(data.Type);
		if (action) {
			const note = await action(interaction.guild, data.User).catch((error) => {
				console.error(`Accept action for ${data.Type} failed:`, error);
				return `Accept action failed: ${error.message}`;
			});
			if (note) notes.push(note);
		}

		const verdict = accepted ? "accepted" : "denied";
		await interaction.client.users
			.send(
				data.User,
				`Your ${data.Type} request in ${interaction.guild.name} has been ${verdict}.`,
			)
			.catch(() => notes.push("Couldn't DM the requester."));

		await interaction.editReply({
			content: [
				`**REQUEST ${verdict.toUpperCase()}** by ${interaction.user}`,
				...notes,
			].join("\n"),
			components: [],
			allowedMentions: { parse: [] },
		});
	};
}

const reviewButtons = {
	"accept-request": reviewButton(true),
	"deny-request": reviewButton(false),
};

module.exports = {
	showRequestForm,
	readSteamId,
	submitRequest,
	reviewButtons,
	onAccept,
};
