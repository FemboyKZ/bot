const {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	MessageFlags,
} = require("discord.js");
const schema = require("../schemas/baseSystem.js");
const status = require("../schemas/requestStatus.js");
const { fkzEmbed } = require("./embeds.js");
const { requireAdmin } = require("./permissions.js");

const IMAGE = "https://files.femboykz.com/web/images/wide.png?raw=1";

// With `review`, adds accept/deny buttons and a pending requestStatus record.
async function submitRequest(
	interaction,
	{ type, title, fields, review, color },
) {
	const data = await schema.findOne({ Guild: interaction.guild.id, ID: type });
	const channel = data && interaction.guild.channels.cache.get(data.Channel);
	if (!channel) {
		return interaction.reply({
			content: "This form is currently disabled, please try again later.",
			flags: MessageFlags.Ephemeral,
		});
	}

	const embed = fkzEmbed()
		.setTitle(title)
		.setImage(IMAGE)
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
		try {
			await status.create({
				User: interaction.user.id,
				Type: type,
				Message: msg.id,
				Status: null,
				Created: new Date(),
			});
		} catch (error) {
			await msg.delete().catch(() => {});
			// Two modals opened before either was submitted.
			if (error.code !== 11000) throw error;
			return interaction.reply({
				content: "You have already submitted this request.",
				flags: MessageFlags.Ephemeral,
			});
		}
	}

	await interaction.reply({
		content: "Your request has been submitted.",
		flags: MessageFlags.Ephemeral,
	});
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

		const data = await status.findOneAndUpdate(
			{ Message: interaction.message.id, Status: null },
			{
				Status: accepted,
				Reviewer: interaction.user.id,
				Reviewed: new Date(),
			},
		);
		if (!data) {
			return interaction.reply({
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

		await interaction.update({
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

module.exports = { submitRequest, reviewButtons, onAccept };
