const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const schema = require("../../schemas/reactionRoles.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("reaction-roles")
		.setDescription("[Admin] Setup the reaction roles")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addSubcommand((command) =>
			command
				.setName("add")
				.setDescription("Add a reaction role to a message")
				.addStringOption((option) =>
					option
						.setName("message-id")
						.setDescription("The message to react to")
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
						.setName("message-id")
						.setDescription("The message to remove the react from")
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName("emoji")
						.setDescription("Select the emoji to unreact with")
						.setRequired(true),
				),
		),
	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const { options, guild, channel } = interaction;
		const emoji = options.getString("emoji");
		const reply = (content) =>
			interaction.reply({ content, flags: MessageFlags.Ephemeral });

		// The schema stores no channel, so the message must be in this channel.
		const message = await channel.messages
			.fetch(options.getString("message-id"))
			.catch(() => null);
		if (!message) return reply(`Be sure to get a message from ${channel}`);

		const filter = { Guild: guild.id, Message: message.id, Emoji: emoji };

		if (options.getSubcommand() === "add") {
			if (await schema.exists(filter)) {
				return reply(
					`You already have this reaction setup, using ${emoji}, on this message.`,
				);
			}

			// React first: an emoji Discord rejects would never match a reaction.
			const reacted = await message.react(emoji).then(
				() => true,
				() => false,
			);
			if (!reacted) return reply(`\`${emoji}\` is not an emoji I can use.`);

			const role = options.getRole("role");
			await schema.create({ ...filter, Role: role.id });
			return interaction.reply({
				embeds: [
					fkzEmbed().setDescription(
						`A Reaction role has been added to ${message.url} with ${emoji} and the role ${role}`,
					),
				],
				flags: MessageFlags.Ephemeral,
			});
		}

		const { deletedCount } = await schema.deleteMany(filter);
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
