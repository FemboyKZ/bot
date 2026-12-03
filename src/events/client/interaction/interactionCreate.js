const { Events, InteractionType, MessageFlags } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

// Reply without risking InteractionAlreadyReplied:
// follow up if we've already responded, otherwise reply.
async function safeReply(interaction, content) {
	try {
		if (interaction.replied || interaction.deferred) {
			await interaction.followUp({ content, flags: MessageFlags.Ephemeral });
		} else {
			await interaction.reply({ content, flags: MessageFlags.Ephemeral });
		}
	} catch (error) {
		console.error("Failed to send interaction response:", error);
	}
}

// A customId may carry data after a colon ("ticket-modal:<topic>").
function resolveHandler(interaction, client) {
	if (interaction.isChatInputCommand()) {
		const command = client.commands.get(interaction.commandName);
		return command && ((i) => command.execute(i, client));
	}
	if (interaction.isMessageComponent() || interaction.isModalSubmit()) {
		const handler = client.components.get(interaction.customId.split(":")[0]);
		return handler && ((i) => handler(i, client));
	}
}

module.exports = {
	name: Events.InteractionCreate,
	async execute(interaction, client) {
		const handler = resolveHandler(interaction, client);
		if (handler) {
			try {
				await handler(interaction);
			} catch (error) {
				console.error("Error handling interaction:", error);
				await safeReply(
					interaction,
					"There was an error while handling this interaction!",
				);
			}
		} else if (interaction.isRepliable()) {
			// Stale registration, or a command the loader skipped.
			await safeReply(interaction, "This interaction is no longer available.");
		}

		// Audit logging below is guild-scoped; DM interactions have no guild.
		if (!interaction.guild) return;

		const channel = await getAuditChannel(interaction.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Interaction Execution Logged.")
			.setFooter({ text: `FKZ` })
			.addFields([
				{
					name: "User",
					value: `<@${interaction.user.id}> - ${interaction.user.username}`,
					inline: false,
				},
				{
					name: "Interaction Type",
					value: InteractionType[interaction.type],
					inline: false,
				},
			]);

		if (interaction.customId) {
			embed.addFields({
				name: "Custom ID",
				value: `\`${interaction.customId}\``,
				inline: false,
			});
		}

		if (interaction.commandName) {
			embed.addFields({
				name: "Command Name",
				value: `\`${interaction.commandName}\``,
				inline: false,
			});
		}

		if (interaction.options && interaction.options.data.length > 0) {
			// Flatten subcommand/group options so we log leaf name=value pairs
			// instead of "undefined" for the subcommand wrappers.
			const flatten = (opts) =>
				opts.flatMap((o) =>
					o.options?.length
						? flatten(o.options)
						: o.value !== undefined
							? [`${o.name}: ${o.value}`]
							: [],
				);
			const summary = flatten(interaction.options.data);
			if (summary.length) {
				embed.addFields({
					name: "Options/Arguments",
					value: summary.join(", ").slice(0, 1024),
					inline: false,
				});
			}
		}

		try {
			await channel.send({ embeds: [embed] });
		} catch (error) {
			console.error("Error sending interaction log message:", error);
		}
	},
};
