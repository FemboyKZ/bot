const { Events, AuditLogEvent } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

// Only actions no other handler posts to the audit channel (guildBanAdd/Remove only update the DB).
// This handler exists to add the "who did it" for ban/kick/prune/etc.
const REPORTED_ACTIONS = new Set([
	AuditLogEvent.MemberKick,
	AuditLogEvent.MemberPrune,
	AuditLogEvent.MemberBanAdd,
	AuditLogEvent.MemberBanRemove,
	AuditLogEvent.MemberMove,
	AuditLogEvent.MemberDisconnect,
	AuditLogEvent.BotAdd,
]);

function actionName(action) {
	const key = AuditLogEvent[action];
	if (!key) return `Unknown (${action})`;
	return key.replace(/([a-z])([A-Z])/g, "$1 $2");
}

module.exports = {
	name: Events.GuildAuditLogEntryCreate,
	async execute(auditLogEntry, guild, client) {
		if (!REPORTED_ACTIONS.has(auditLogEntry.action)) return;

		const { action, executorId, targetId, reason, extra } = auditLogEntry;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ • Audit ID: ${auditLogEntry.id}` })
			.setTitle("Audit Log Entry")
			.addFields(
				{ name: "Action", value: actionName(action), inline: true },
				{
					name: "Executor",
					value: executorId ? `<@${executorId}>` : "Unknown",
					inline: true,
				},
			);

		if (targetId) {
			embed.addFields({
				name: "Target",
				value: `<@${targetId}>`,
				inline: true,
			});
		}

		const count = extra?.removed ?? extra?.count;
		if (count != null) {
			embed.addFields({ name: "Count", value: `${count}`, inline: true });
		}
		if (extra?.days != null) {
			embed.addFields({ name: "Days", value: `${extra.days}`, inline: true });
		}
		if (extra?.channel) {
			embed.addFields({
				name: "Moved To",
				value: `<#${extra.channel.id}>`,
				inline: true,
			});
		}

		if (reason) {
			embed.addFields({
				name: "Reason",
				value: reason.slice(0, 1024),
				inline: false,
			});
		}

		await logAudit(guild, client, embed);
	},
};
