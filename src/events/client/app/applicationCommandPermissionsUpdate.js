const { Events, ApplicationCommandPermissionType } = require("discord.js");
const { logAudit } = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const { joinLimited } = require("../../../utils/fields.js");

const MENTION = {
	[ApplicationCommandPermissionType.Role]: "@&",
	[ApplicationCommandPermissionType.User]: "@",
	[ApplicationCommandPermissionType.Channel]: "#",
};

module.exports = {
	name: Events.ApplicationCommandPermissionsUpdate,
	async execute(data, client) {
		// data: { guildId, id (command or app id), applicationId, permissions[] }
		if (!data?.guildId) return;
		const guild = client.guilds.cache.get(data.guildId);
		if (!guild) return;

		const perms = joinLimited(
			(data.permissions || []).map((p) => {
				const kind = ApplicationCommandPermissionType[p.type] ?? "Target";
				const mention = `<${MENTION[p.type] ?? "#"}${p.id}>`;
				return `${kind} ${mention}: ${p.permission ? "allowed" : "denied"}`;
			}),
			"\n",
		);

		const embed = fkzEmbed({ id: data.id })
			.setTitle("Command Permissions Updated")
			.addFields({
				name: "Permissions",
				value: perms || "Reset to default",
				inline: false,
			});

		await logAudit(guild, client, embed);
	},
};
