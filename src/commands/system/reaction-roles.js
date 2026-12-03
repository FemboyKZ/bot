const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
	resolvePartialEmoji,
} = require("discord.js");
const { roleProblem } = require("../../utils/permissions.js");
const { emojiKey } = require("../../utils/emoji.js");
const { fkzEmbed, resolveMessage } = require("../../utils/embeds.js");
const schema = require("../../schemas/reactionRoles.js");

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
			guild,
			interaction.channel,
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

		const key = emojiKey(resolvePartialEmoji(emoji));
		const { deletedCount } = await schema.deleteOne({
			Guild: guild.id,
			Message: message.id,
			Emoji: key,
		});
		if (!deletedCount) return reply("That reaction role doesn't exist");
		// Its reaction would invite reacts that no longer do anything.
		await message.reactions.cache
			.find((r) => emojiKey(r.emoji) === key)
			?.users.remove(interaction.client.user)
			.catch(() => {});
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
