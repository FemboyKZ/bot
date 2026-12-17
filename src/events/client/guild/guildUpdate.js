const { Events, GuildVerificationLevel } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/guilds.js");
const { guildDoc } = require("../../../utils/docs.js");
const { changeField } = require("../../../utils/fields.js");

module.exports = {
	name: Events.GuildUpdate,
	async execute(oldGuild, newGuild, client) {
		const mention = (prefix) => (id) => `<${prefix}${id}>`;
		const changes = [
			changeField("Name", oldGuild.name, newGuild.name),
			changeField("Owner", oldGuild.ownerId, newGuild.ownerId, mention("@")),
			changeField("Vanity URL", oldGuild.vanityURLCode, newGuild.vanityURLCode),
			changeField(
				"Verification Level",
				GuildVerificationLevel[oldGuild.verificationLevel],
				GuildVerificationLevel[newGuild.verificationLevel],
			),
			changeField("Icon", oldGuild.iconURL(), newGuild.iconURL()),
			changeField("Banner", oldGuild.bannerURL(), newGuild.bannerURL()),
			changeField("Description", oldGuild.description, newGuild.description),
			changeField(
				"AFK Channel",
				oldGuild.afkChannelId,
				newGuild.afkChannelId,
				mention("#"),
			),
		].filter(Boolean);

		await logs
			.updateOne({ Guild: newGuild.id }, guildDoc(newGuild), { upsert: true })
			.catch((e) => console.error("GuildUpdate DB sync failed:", e));

		if (!changes.length) return;

		const embed = fkzEmbed({ id: newGuild.id })
			.setTitle("Server Updated")
			.addFields(changes);

		await logAudit(newGuild, client, embed);
	},
};
