const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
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
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addSubcommand((command) =>
			command
				.setName("setup")
				.setDescription("[Admin] Set up the anti link system")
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
		)
		.addSubcommand((command) =>
			command
				.setName("edit")
				.setDescription("[Admin] Edit the permissions of the anti-link system")
				.addStringOption((option) =>
					option
						.setName("permissions")
						.setRequired(true)
						.setDescription(
							"Choose the permissions to bypass the anti-link system",
						)
						.addChoices(...BYPASS_CHOICES),
				),
		),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const guildId = interaction.guild.id;
		const permissions = interaction.options.getString("permissions");
		const config = await antiLink.findOne({ Guild: guildId });
		const reply = (description) =>
			interaction.reply({
				embeds: [fkzEmbed().setDescription(description)],
				flags: MessageFlags.Ephemeral,
			});

		switch (interaction.options.getSubcommand()) {
			case "setup":
				if (config) return reply("The anti-link system is already set up.");
				await antiLink.create({ Guild: guildId, Perms: permissions });
				invalidateAntiLink(guildId);
				return reply(
					`The anti-link system has been enabled. Members with **${permissions}** can bypass it.`,
				);

			case "disable":
				if (!config) return reply("The anti-link system has not been set up.");
				await antiLink.deleteOne({ Guild: guildId });
				invalidateAntiLink(guildId);
				return reply("The anti-link system has been disabled.");

			case "check":
				if (!config) return reply("The anti-link system has not been set up.");
				return reply(
					`The anti-link system is set up. Members with **${config.Perms}** can bypass it.`,
				);

			case "edit":
				if (!config) return reply("The anti-link system has not been set up.");
				await antiLink.updateOne({ Guild: guildId }, { Perms: permissions });
				invalidateAntiLink(guildId);
				return reply(
					`The anti-link system bypass permission has been set to **${permissions}**.`,
				);
		}
	},
};
