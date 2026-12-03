const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/members.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { changeField } = require("../../../utils/fields.js");

const link = (label, url) => (url ? `[${label}](<${url}>)` : `${label}: none`);

module.exports = {
	name: Events.UserUpdate,
	async execute(oldUser, newUser, client) {
		// User-level changes are global; they don't carry guild context, so
		// mirror them into every guild the user shares with the bot.
		const nameChanged = oldUser.username !== newUser.username;
		const avatarChanged = oldUser.avatar !== newUser.avatar;
		const bannerChanged = oldUser.banner !== newUser.banner;
		const globalNameChanged = oldUser.globalName !== newUser.globalName;

		if (
			!nameChanged &&
			!avatarChanged &&
			!bannerChanged &&
			!globalNameChanged
		) {
			return;
		}

		const oldAvatar = oldUser.displayAvatarURL({ size: 128 });
		const newAvatar = newUser.displayAvatarURL({ size: 128 });
		const newBanner = newUser.bannerURL({ size: 128 }) || null;

		for (const [, guild] of client.guilds.cache) {
			const member = guild.members.cache.get(newUser.id);
			if (!member) continue;

			const update = {};
			if (nameChanged) update.Name = newUser.username;
			if (avatarChanged) update.Avatar = newAvatar;
			if (bannerChanged) update.Banner = newBanner;
			// displayName follows the global name when the member has no nickname.
			if (globalNameChanged || nameChanged) {
				update.Displayname = member.displayName;
			}

			if (Object.keys(update).length > 0) {
				// No upsert, required fields are seeded by guildMemberAdd/Update.
				await logs.updateOne({ Guild: guild.id, User: newUser.id }, update);
			}

			const channel = await getAuditChannel(guild, client);
			if (!channel) continue;

			const embed = fkzEmbed()
				.setAuthor({ name: `${newUser.username} (${newUser.id})` })
				.setTitle("User Profile Updated");

			for (const change of [
				changeField("Username", oldUser.username, newUser.username),
				changeField("Display Name", oldUser.globalName, newUser.globalName),
			]) {
				if (change) embed.addFields(change);
			}
			if (avatarChanged) {
				embed
					.addFields({
						name: "Avatar",
						value: `[Old](<${oldAvatar}>)\n[New](<${newAvatar}>)`,
						inline: true,
					})
					.setThumbnail(newAvatar);
			}
			if (bannerChanged) {
				embed.addFields({
					name: "Banner",
					value: `${link("Old", oldUser.bannerURL({ size: 128 }))}\n${link("New", newBanner)}`,
					inline: true,
				});
			}

			await sendAudit(channel, { embeds: [embed] });
		}
	},
};
