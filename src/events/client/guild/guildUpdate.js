const { Events, GuildVerificationLevel } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/guilds.js");
const { guildDoc } = require("../../../utils/docs.js");

// Mentions and timestamps don't render inside code spans.
const code = (value) => `\`${String(value).slice(0, 480)}\``;

module.exports = {
	name: Events.GuildUpdate,
	async execute(oldGuild, newGuild, client) {
		const changes = [];
		const push = (name, before, after, format = code) => {
			if (before === after) return;
			const show = (value) => (value == null ? "none" : format(value));
			changes.push({
				name,
				value: `${show(before)} → ${show(after)}`,
				inline: false,
			});
		};
		const mention = (prefix) => (id) => `<${prefix}${id}>`;

		push("Name", oldGuild.name, newGuild.name);
		push("Owner", oldGuild.ownerId, newGuild.ownerId, mention("@"));
		push("Vanity URL", oldGuild.vanityURLCode, newGuild.vanityURLCode);
		push(
			"Verification Level",
			GuildVerificationLevel[oldGuild.verificationLevel],
			GuildVerificationLevel[newGuild.verificationLevel],
		);
		push("Icon", oldGuild.iconURL(), newGuild.iconURL());
		push("Banner", oldGuild.bannerURL(), newGuild.bannerURL());
		push("Description", oldGuild.description, newGuild.description);
		push(
			"AFK Channel",
			oldGuild.afkChannelId,
			newGuild.afkChannelId,
			mention("#"),
		);

		await logs
			.updateOne({ Guild: newGuild.id }, guildDoc(newGuild), { upsert: true })
			.catch((e) => console.error("GuildUpdate DB sync failed:", e));

		if (!changes.length) return;

		const channel = await getAuditChannel(newGuild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Server Updated")
			.setFooter({ text: `FKZ • ID: ${newGuild.id}` })
			.addFields(changes);

		await sendAudit(channel, { embeds: [embed] });
	},
};
