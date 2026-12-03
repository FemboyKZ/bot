const { randomUUID } = require("crypto");
const { Events, InteractionType, MessageFlags } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { requirePermission } = require("../../../utils/permissions.js");
const { createCooldown } = require("../../../utils/cooldown.js");

const cooldowns = new Map();

// Enforces each command's `permission` and `cooldown` (ms).
async function runCommand(command, interaction, client) {
	if (
		command.permission !== undefined &&
		!(await requirePermission(interaction, command.permission))
	) {
		return;
	}
	if (command.cooldown) {
		const name = command.data.name;
		if (!cooldowns.has(name)) {
			cooldowns.set(name, createCooldown(command.cooldown));
		}
		if (cooldowns.get(name).hit(interaction.user.id)) {
			return interaction.reply({
				content: "You are on a cooldown! Try again in a few seconds.",
				flags: MessageFlags.Ephemeral,
			});
		}
	}
	return command.execute(interaction, client);
}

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
		return command && ((i) => runCommand(command, i, client));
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
				// Shown to the user so a report maps to this log line.
				const errorId = randomUUID().slice(0, 8);
				console.error(`[${errorId}] Error handling interaction:`, error);
				await safeReply(
					interaction,
					`There was an error while handling this interaction! (error id: \`${errorId}\`)`,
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

		await sendAudit(channel, { embeds: [embed] });
	},
};
