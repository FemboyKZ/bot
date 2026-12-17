const { setTimeout: sleep } = require("timers/promises");
const { Events, AutoModerationActionType } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

// One trigger fires this once per action; batch them into one log.
const BATCH_DELAY = 1_000;
const batches = new Map();

module.exports = {
	name: Events.AutoModerationActionExecution,
	async execute(execution, client) {
		const action =
			AutoModerationActionType[execution.action?.type] ?? "Unknown";
		const key = [
			execution.guild.id,
			execution.ruleId,
			execution.userId,
			execution.channelId,
			execution.content,
		].join(":");
		const batch = batches.get(key);
		if (batch) {
			batch.push(action);
			return;
		}
		const actions = [action];
		batches.set(key, actions);
		await sleep(BATCH_DELAY);
		batches.delete(key);

		const embed = fkzEmbed()
			.setTitle("AutoMod Action Executed")
			.setFooter({ text: `FKZ • Rule: ${execution.ruleId}` })
			.addFields(
				{
					name: "User",
					value: execution.userId ? `<@${execution.userId}>` : "Unknown",
					inline: true,
				},
				{ name: "Actions", value: actions.join(", "), inline: true },
			);

		if (execution.channelId) {
			embed.addFields({
				name: "Channel",
				value: `<#${execution.channelId}>`,
				inline: true,
			});
		}

		const matched = execution.matchedKeyword || execution.matchedContent;
		if (matched) {
			embed.addFields({
				name: "Matched",
				value: `\`${matched.toString().slice(0, 1000)}\``,
				inline: false,
			});
		}

		if (execution.content) {
			embed.addFields({
				name: "Message Content",
				value: execution.content.slice(0, 1024),
				inline: false,
			});
		}

		await logAudit(execution.guild, client, embed);
	},
};
