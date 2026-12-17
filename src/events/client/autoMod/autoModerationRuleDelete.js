const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { automodRuleEmbed } = require("../../../utils/auditEmbeds.js");
const logs = require("../../../schemas/events/automodRules.js");

module.exports = {
	name: Events.AutoModerationRuleDelete,
	async execute(rule, client) {
		await logs.deleteOne({ Guild: rule.guild.id, Rule: rule.id });
		await logAudit(
			rule.guild,
			client,
			automodRuleEmbed("Automod Rule Deleted", rule),
		);
	},
};
