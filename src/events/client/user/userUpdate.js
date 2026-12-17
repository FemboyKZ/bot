const { Events } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { changeField } = require("../../../utils/fields.js");

// Banners need a forced user fetch, so they aren't tracked.
module.exports = {
	name: Events.UserUpdate,
	async execute(oldUser, newUser, client) {
		const avatarChanged = oldUser.avatar !== newUser.avatar;
		const changes = [
			changeField("Username", oldUser.username, newUser.username),
			changeField("Display Name", oldUser.globalName, newUser.globalName),
		].filter(Boolean);
		if (!changes.length && !avatarChanged) return;

		const embed = fkzEmbed()
			.setAuthor({ name: `${newUser.username} (${newUser.id})` })
			.setTitle("User Profile Updated")
			.addFields(changes);
		if (avatarChanged) {
			const oldAvatar = oldUser.displayAvatarURL({ size: 128 });
			const newAvatar = newUser.displayAvatarURL({ size: 128 });
			embed
				.addFields({
					name: "Avatar",
					value: `[Old](<${oldAvatar}>)\n[New](<${newAvatar}>)`,
					inline: true,
				})
				.setThumbnail(newAvatar);
		}

		// User-level changes are global; mirror them into every guild the user shares with the bot.
		for (const guild of client.guilds.cache.values()) {
			const member = guild.members.cache.get(newUser.id);
			if (!member) continue;
			// No upsert, required fields are seeded by guildMemberAdd/Update.
			await logs.updateOne(
				{ Guild: guild.id, User: newUser.id },
				{
					Name: newUser.username,
					Displayname: member.displayName,
					Avatar: member.displayAvatarURL({ size: 128 }),
				},
			);
			await logAudit(guild, client, embed);
		}
	},
};
