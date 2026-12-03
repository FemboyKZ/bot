const { Events, ApplicationCommandPermissionType } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.ApplicationCommandPermissionsUpdate,
	async execute(data, client) {
		// data: { guildId, id (command or app id), applicationId, permissions[] }
		if (!data?.guildId) return;
		const guild = client.guilds.cache.get(data.guildId);
		if (!guild) return;

		const channel = await getAuditChannel(guild, client);
		if (!channel) return;

		const MENTION = {
			[ApplicationCommandPermissionType.Role]: "@&",
			[ApplicationCommandPermissionType.User]: "@",
			[ApplicationCommandPermissionType.Channel]: "#",
		};
		const perms = (data.permissions || [])
			.map((p) => {
				const kind = ApplicationCommandPermissionType[p.type] ?? "Target";
				const mention = `<${MENTION[p.type] ?? "#"}${p.id}>`;
				return `${kind} ${mention}: ${p.permission ? "allowed" : "denied"}`;
			})
			.join("\n");

		const embed = fkzEmbed()
			.setTitle("Command Permissions Updated")
			.setFooter({ text: `FKZ • ID: ${data.id}` })
			.addFields({
				name: "Permissions",
				value: (perms || "Reset to default").slice(0, 1024),
				inline: false,
			});

		await channel
			.send({ embeds: [embed] })
			.catch((e) =>
				console.error("ApplicationCommandPermissionsUpdate send failed:", e),
			);
	},
};
