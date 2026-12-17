const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { fkzEmbed } = require("../../utils/embeds.js");
const schema = require("../../schemas/baseSystem.js");
const { invalidateSystem } = require("../../utils/systemConfig.js");
const { ephemeral } = require("../../utils/interactions.js");
const count = require("../../schemas/moderation/actionCounts.js");

// Detection lives in events/client/message/messageDeleteGhostPing.js.
module.exports = {
	data: new SlashCommandBuilder()
		.setName("anti-ghostping")
		.setDescription("[Admin] Setup the anti-ghostping system")
		.addSubcommand((command) =>
			command
				.setName("setup")
				.setDescription("[Admin] Set up the anti-ghostping system"),
		)
		.addSubcommand((command) =>
			command
				.setName("disable")
				.setDescription("[Admin] Disable the anti-ghostping system"),
		)
		.addSubcommand((command) =>
			command
				.setName("number-reset")
				.setDescription("[Admin] Reset a users ghost ping count")
				.addUserOption((option) =>
					option
						.setName("user")
						.setDescription("The user you want to reset the ghostpings of")
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const { options, guild } = interaction;
		const filter = { Guild: guild.id, ID: "ghostping" };
		const reply = (content) => ephemeral(interaction, content);

		switch (options.getSubcommand()) {
			case "setup": {
				const { upsertedCount } = await schema.updateOne(
					filter,
					{ $setOnInsert: { Channel: null } },
					{ upsert: true },
				);
				if (!upsertedCount) {
					return reply("The anti-ghostping system is already set up.");
				}
				invalidateSystem(guild.id, "ghostping");
				return interaction.reply({
					embeds: [
						fkzEmbed().setDescription(
							guild.members.me.permissions.has(PermissionFlagsBits.ViewAuditLog)
								? "The anti-ghostping system has been set up."
								: "The anti-ghostping system has been set up, but I need **View Audit Log** to tell ghost pings from moderator deletes; until then none are reported.",
						),
					],
					flags: MessageFlags.Ephemeral,
				});
			}

			case "disable": {
				const { deletedCount } = await schema.deleteOne(filter);
				invalidateSystem(guild.id, "ghostping");
				if (!deletedCount) {
					return reply("The anti-ghostping system has not yet been set up.");
				}
				return interaction.reply({
					embeds: [
						fkzEmbed().setDescription(
							"The anti-ghostping system has been disabled.",
						),
					],
					flags: MessageFlags.Ephemeral,
				});
			}

			case "number-reset": {
				const user = options.getUser("user");
				const { deletedCount } = await count.deleteOne({
					Guild: guild.id,
					User: user.id,
					Type: "ghostping",
				});
				if (!deletedCount) {
					return reply("This member does not have any past ghostpings");
				}
				return reply(`${user}'s ghostping count has been reset.`);
			}
		}
	},
};
