const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
	resolvePartialEmoji,
} = require("discord.js");
const { roleProblem } = require("../../utils/permissions.js");
const { emojiKey } = require("../../utils/emoji.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const schema = require("../../schemas/reactionRoles.js");

const MESSAGE_LINK = /channels\/(\d+)\/(\d+)\/(\d+)/;

// A message link anywhere in this server, or a bare id in the current channel.
async function resolveMessage(interaction, input) {
	const link = input.match(MESSAGE_LINK);
	if (link && link[1] !== interaction.guild.id) return null;
	const channel = link
		? await interaction.guild.channels.fetch(link[2]).catch(() => null)
		: interaction.channel;
	const id = link ? link[3] : input.trim();
	return (await channel?.messages?.fetch(id).catch(() => null)) ?? null;
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName("reaction-roles")
		.setDescription("[Admin] Setup the reaction roles")
		.addSubcommand((command) =>
			command
				.setName("add")
				.setDescription("Add a reaction role to a message")
				.addStringOption((option) =>
					option
						.setName("message")
						.setDescription("Message link, or ID of a message in this channel")
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName("emoji")
						.setDescription("Select the emoji to react with")
						.setRequired(true),
				)
				.addRoleOption((option) =>
					option
						.setName("role")
						.setDescription("Select the role for this emoji")
						.setRequired(true),
				),
		)
		.addSubcommand((command) =>
			command
				.setName("remove")
				.setDescription("Remove a reaction role from a message")
				.addStringOption((option) =>
					option
						.setName("message")
						.setDescription("Message link, or ID of a message in this channel")
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName("emoji")
						.setDescription("Select the emoji to unreact with")
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.Administrator,
	async execute(interaction) {
		const { options, guild } = interaction;
		const emoji = options.getString("emoji");
		const reply = (content) =>
			interaction.reply({ content, flags: MessageFlags.Ephemeral });

		const message = await resolveMessage(
			interaction,
			options.getString("message"),
		);
		if (!message) {
			return reply(
				"Message not found. Use a message link, or the ID of a message in this channel.",
			);
		}

		if (options.getSubcommand() === "add") {
			const role = options.getRole("role");
			const problem = roleProblem(role);
			if (problem) return reply(problem);

			// React first: the returned reaction gives the key the events look up.
			const reaction = await message.react(emoji).catch(() => null);
			if (!reaction) return reply(`\`${emoji}\` is not an emoji I can use.`);

			const filter = {
				Guild: guild.id,
				Message: message.id,
				Emoji: emojiKey(reaction.emoji),
			};
			if (await schema.exists(filter)) {
				return reply(
					`You already have this reaction setup, using ${emoji}, on this message.`,
				);
			}

			await schema.create({
				...filter,
				Channel: message.channelId,
				Role: role.id,
			});
			return interaction.reply({
				embeds: [
					fkzEmbed().setDescription(
						`A Reaction role has been added to ${message.url} with ${emoji} and the role ${role}`,
					),
				],
				flags: MessageFlags.Ephemeral,
			});
		}

		const { deletedCount } = await schema.deleteMany({
			Guild: guild.id,
			Message: message.id,
			Emoji: emojiKey(resolvePartialEmoji(emoji)),
		});
		if (!deletedCount) return reply("That reaction role doesn't exist");
		await interaction.reply({
			embeds: [
				fkzEmbed().setDescription(
					`A Reaction role has been removed from ${message.url} with ${emoji}`,
				),
			],
			flags: MessageFlags.Ephemeral,
		});
	},
};
