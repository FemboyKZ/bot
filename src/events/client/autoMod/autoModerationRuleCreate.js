const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { automodRuleEmbed } = require("../../../utils/auditEmbeds.js");
const logs = require("../../../schemas/events/automodRules.js");
const { automodRuleDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.AutoModerationRuleCreate,
	async execute(rule, client) {
		await logs.updateOne(
			{ Guild: rule.guild.id, Rule: rule.id },
			automodRuleDoc(rule),
			{ upsert: true },
		);
		await logAudit(
			rule.guild,
			client,
			automodRuleEmbed("Automod Rule Created", rule),
		);
	},
};
