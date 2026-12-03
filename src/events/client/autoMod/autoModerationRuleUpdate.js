const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/automodRules.js");
const { automodRuleDoc } = require("../../../utils/docs.js");
const { changeField } = require("../../../utils/fields.js");
const actions = (doc) => doc.Actions.map((a) => a.Type).join(", ");

module.exports = {
	name: Events.AutoModerationRuleUpdate,
	async execute(oldRule, newRule, client) {
		const next = automodRuleDoc(newRule);
		// oldRule is null when uncached; fall back to the stored record.
		const prev = oldRule
			? automodRuleDoc(oldRule)
			: await logs.findOne({ Rule: newRule.id }).lean();
		await logs.updateOne({ Rule: newRule.id }, next, { upsert: true });
		if (!prev) return;

		const changes = [
			["Name", (d) => d.Name],
			["Enabled?", (d) => String(d.Enabled)],
			["Trigger", (d) => d.Triggers[0]?.Type],
			["Actions", actions],
		]
			.map(([name, get]) => changeField(name, get(prev), get(next)))
			.filter(Boolean);
		if (!changes.length) return;

		const channel = await getAuditChannel(newRule.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Automod Rule Updated")
			.setFooter({ text: `FKZ • ID: ${newRule.id}` })
			.addFields(changes);

		await sendAudit(channel, { embeds: [embed] });
	},
};
