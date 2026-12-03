const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/roles.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { roleDoc } = require("../../../utils/docs.js");
const { changeField } = require("../../../utils/fields.js");

module.exports = {
	name: Events.GuildRoleUpdate,
	async execute(oldRole, newRole, client) {
		await logs.updateOne(
			{ Guild: newRole.guild.id, Role: newRole.id },
			roleDoc(newRole),
			{ upsert: true },
		);

		const changes = [];
		const rename = changeField("Name", oldRole.name, newRole.name);
		if (rename) changes.push(rename);

		const oldPerms = oldRole.permissions.toArray();
		const newPerms = newRole.permissions.toArray();
		const added = newPerms.filter((p) => !oldPerms.includes(p));
		const removed = oldPerms.filter((p) => !newPerms.includes(p));
		if (added.length || removed.length) {
			changes.push({
				name: "Permissions",
				value: [
					added.length && `**Added:** ${added.join(", ")}`,
					removed.length && `**Removed:** ${removed.join(", ")}`,
				]
					.filter(Boolean)
					.join("\n")
					.slice(0, 1024),
				inline: false,
			});
		}

		for (const [name, key] of [
			["Mentionable", "mentionable"],
			["Hoisted", "hoist"],
			["Color", "hexColor"],
		]) {
			const change = changeField(name, oldRole[key], newRole[key]);
			if (change) changes.push({ ...change, inline: true });
		}

		// Position-only updates (reordering) aren't logged.
		if (!changes.length) return;

		const channel = await getAuditChannel(newRole.guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setTitle("Role Updated")
			.setDescription(`Role: ${newRole}`)
			.addFields(changes)
			.setFooter({ text: `FKZ • Role ID: ${newRole.id}` });

		await sendAudit(channel, { embeds: [embed] });
	},
};
