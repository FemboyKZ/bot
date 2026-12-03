const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("./permissions.js");
const { fkzEmbed } = require("./embeds.js");
const schema = require("../schemas/baseSystem.js");

// `/<name> setup|disable`, storing one channel per guild in baseSystem under `id`.
function channelSystemCommand({ name, id, label }) {
	const Label = label[0].toUpperCase() + label.slice(1);

	return {
		data: new SlashCommandBuilder()
			.setName(name)
			.setDescription(`[Admin] Set up the ${label} channel`)
			.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
			.addSubcommand((command) =>
				command
					.setName("setup")
					.setDescription(`[Admin] Set the channel for ${label}`)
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

		async execute(interaction) {
			if (!(await requireAdmin(interaction))) return;

			const { guild, options } = interaction;
			const data = await schema.findOne({ Guild: guild.id, ID: id });
			const embed = fkzEmbed().setTitle(`${Label} setup`);

			if (options.getSubcommand() === "setup") {
				if (data) {
					embed.setDescription(
						`The ${label} channel is already set to <#${data.Channel}>. Disable it first to change it.`,
					);
				} else {
					const channel = options.getChannel("channel");
					await schema.create({ Guild: guild.id, Channel: channel.id, ID: id });
					embed.setDescription(`${Label} will be sent in ${channel}.`);
				}
			} else if (data) {
				await schema.deleteMany({ Guild: guild.id, ID: id });
				embed.setDescription(`${Label} have been disabled.`);
			} else {
				embed.setDescription(`${Label} are already disabled.`);
			}

			await interaction.reply({
				embeds: [embed],
				flags: MessageFlags.Ephemeral,
			});
		},
	};
}

module.exports = { channelSystemCommand };
