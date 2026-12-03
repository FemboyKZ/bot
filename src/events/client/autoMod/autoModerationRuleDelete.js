const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/automodRules.js");
const { automodRuleDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.AutoModerationRuleDelete,
	async execute(rule, client) {
		await logs.deleteOne({ Rule: rule.id });

		const channel = await getAuditChannel(rule.guild, client);
		if (!channel) return;

		const doc = automodRuleDoc(rule);
		const embed = fkzEmbed()
			.setTitle("Automod Rule Deleted")
			.setFooter({ text: `FKZ • ID: ${rule.id}` })
			.addFields(
				{ name: "Creator", value: `<@${rule.creatorId}>`, inline: false },
				{ name: "Name", value: rule.name, inline: false },
				{ name: "Trigger", value: doc.Triggers[0].Type, inline: false },
				{
					name: "Actions",
					value: doc.Actions.map((a) => a.Type).join(", ") || "None",
					inline: false,
				},
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
