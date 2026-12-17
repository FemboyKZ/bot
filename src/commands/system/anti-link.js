const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const antiLink = require("../../schemas/moderation/antiLink.js");
const { invalidateAntiLink } = require("../../utils/antiLink.js");

// Values are PermissionFlagsBits keys, checked with member.permissions.has().
const BYPASS_CHOICES = [
	{ name: "Manage Channel", value: "ManageChannels" },
	{ name: "Manage Server", value: "ManageGuild" },
	{ name: "Embed Links", value: "EmbedLinks" },
	{ name: "Attach File", value: "AttachFiles" },
	{ name: "Manage Messages", value: "ManageMessages" },
	{ name: "Administrator", value: "Administrator" },
];

module.exports = {
	data: new SlashCommandBuilder()
		.setName("anti-link")
		.setDescription("[Admin] Setup/Disable the anti-link system")
		.addSubcommand((command) =>
			command
				.setName("setup")
				.setDescription(
					"[Admin] Set up the anti-link system, or change its bypass permission",
				)
				.addStringOption((option) =>
					option
						.setName("permissions")
						.setRequired(true)
						.setDescription(
							"Choose the permissions to bypass the anti-link system",
						)
						.addChoices(...BYPASS_CHOICES),
				),
		)
		.addSubcommand((command) =>
			command
				.setName("disable")
				.setDescription("[Admin] Disable the anti-link system"),
		)
		.addSubcommand((command) =>
			command
				.setName("check")
				.setDescription("[Admin] Checks the status of the anti-link system"),
		),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const guildId = interaction.guild.id;
		const reply = (description) =>
			interaction.reply({
				embeds: [fkzEmbed().setDescription(description)],
				flags: MessageFlags.Ephemeral,
			});

		switch (interaction.options.getSubcommand()) {
			case "setup": {
				const permissions = interaction.options.getString("permissions");
				const { upsertedCount } = await antiLink.updateOne(
					{ Guild: guildId },
					{ Perms: permissions },
					{ upsert: true },
				);
				invalidateAntiLink(guildId);
				const status = upsertedCount
					? `The anti-link system has been enabled. Members with **${permissions}** can bypass it.`
					: `The anti-link system bypass permission has been set to **${permissions}**.`;
				// Embed Links and Attach Files are on by default, which would exempt everyone.
				const warning = interaction.guild.roles.everyone.permissions.has(
					permissions,
				)
					? `\n**Warning:** @everyone has **${permissions}**, so no one's links are removed.`
					: "";
				return reply(status + warning);
			}

			case "disable": {
				const { deletedCount } = await antiLink.deleteOne({ Guild: guildId });
				invalidateAntiLink(guildId);
				return reply(
					deletedCount
						? "The anti-link system has been disabled."
						: "The anti-link system has not been set up.",
				);
			}

			case "check": {
				const config = await antiLink.findOne({ Guild: guildId });
				return reply(
					config
						? `The anti-link system is set up. Members with **${config.Perms}** can bypass it.`
						: "The anti-link system has not been set up.",
				);
			}
		}
	},
};
