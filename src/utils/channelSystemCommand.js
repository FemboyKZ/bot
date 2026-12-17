const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	MessageFlags,
} = require("discord.js");
const { fkzEmbed } = require("./embeds.js");
const schema = require("../schemas/baseSystem.js");
const { invalidateSystem } = require("./systemConfig.js");

// `/<name> setup|disable`, storing one channel per guild in baseSystem under `id`.
function channelSystemCommand({ name, id, label }) {
	const Label = label[0].toUpperCase() + label.slice(1);

	return {
		data: new SlashCommandBuilder()
			.setName(name)
			.setDescription(`[Admin] Set up the ${label} channel`)
			.addSubcommand((command) =>
				command
					.setName("setup")
					.setDescription(`[Admin] Set or change the channel for ${label}`)
					.addChannelOption((option) =>
						option
							.setName("channel")
							.setDescription(`The channel for ${label}`)
							.setRequired(true)
							.addChannelTypes(ChannelType.GuildText),
					),
			)
			.addSubcommand((command) =>
				command.setName("disable").setDescription(`[Admin] Disable ${label}`),
			),

		permission: PermissionFlagsBits.Administrator,

		async execute(interaction) {
			const { guild, options } = interaction;
			const filter = { Guild: guild.id, ID: id };
			const embed = fkzEmbed().setTitle(`${Label} setup`);

			if (options.getSubcommand() === "setup") {
				const channel = options.getChannel("channel");
				if (
					!channel
						.permissionsFor(guild.members.me)
						?.has([
							PermissionFlagsBits.ViewChannel,
							PermissionFlagsBits.SendMessages,
							PermissionFlagsBits.EmbedLinks,
						])
				) {
					return interaction.reply({
						content: `I need View Channel, Send Messages and Embed Links in ${channel}.`,
						flags: MessageFlags.Ephemeral,
					});
				}
				await schema.updateOne(
					filter,
					{ Channel: channel.id },
					{ upsert: true },
				);
				embed.setDescription(`${Label} will be sent in ${channel}.`);
			} else {
				const { deletedCount } = await schema.deleteOne(filter);
				embed.setDescription(
					deletedCount
						? `${Label} have been disabled.`
						: `${Label} are already disabled.`,
				);
			}

			invalidateSystem(guild.id, id);

			await interaction.reply({
				embeds: [embed],
				flags: MessageFlags.Ephemeral,
			});
		},
	};
}

module.exports = { channelSystemCommand };
