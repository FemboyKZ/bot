const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/automodRules.js");
const { automodRuleDoc } = require("../../../utils/docs.js");
const { changeField, joinLimited } = require("../../../utils/fields.js");

const list = (values) => values?.join(", ");
// Mentions don't render in code spans; 500 keeps both sides in one field.
const mentions = (prefix, ids) =>
	joinLimited(
		(ids ?? []).map((id) => `<${prefix}${id}>`),
		", ",
		500,
	);

// [name, read from a rule doc, format]; the trigger type can't change.
const FIELDS = [
	["Name", (d) => d.Name],
	["Enabled?", (d) => String(d.Enabled)],
	["Actions", (d) => list(d.Actions.map((a) => a.Type))],
	["Keywords", (d) => list(d.Triggers[0]?.Keywords)],
	["Regex", (d) => list(d.Triggers[0]?.RegexPatterns)],
	["Presets", (d) => list(d.Triggers[0]?.Presets)],
	["Allowed", (d) => list(d.Triggers[0]?.AllowList)],
	["Mention Limit", (d) => d.Triggers[0]?.MentionLimit],
	["Exempt Roles", (d) => mentions("@&", d.ExemptRoles), String],
	["Exempt Channels", (d) => mentions("#", d.ExemptChannels), String],
];

module.exports = {
	name: Events.AutoModerationRuleUpdate,
	async execute(oldRule, newRule, client) {
		const filter = { Guild: newRule.guild.id, Rule: newRule.id };
		const next = automodRuleDoc(newRule);
		// oldRule is null when uncached; fall back to the stored record.
		const prev = oldRule
			? automodRuleDoc(oldRule)
			: await logs.findOne(filter).lean();
		await logs.updateOne(filter, next, { upsert: true });
		if (!prev) return;

		const changes = FIELDS.map(([name, get, format]) =>
			changeField(name, get(prev), get(next), format),
		).filter(Boolean);
		if (!changes.length) return;

		const embed = fkzEmbed({ id: newRule.id })
			.setTitle("Automod Rule Updated")
			.addFields(changes);

		await logAudit(newRule.guild, client, embed);
	},
};
