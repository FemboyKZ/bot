const { Collection, Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const { fkzEmbed } = require("../../../utils/embeds.js");
const logs = require("../../../schemas/events/invites.js");
const { inviteDoc } = require("../../../utils/docs.js");

module.exports = {
	name: Events.InviteCreate,
	async execute(invite, client) {
		const { guild } = invite;

		// GuildMemberAdd compares against these counts to find the used invite.
		if (!client.invites.has(guild.id)) {
			client.invites.set(guild.id, new Collection());
		}
		client.invites.get(guild.id).set(invite.code, invite.uses);

		const doc = inviteDoc(invite);
		await logs.updateOne({ Guild: guild.id, Invite: invite.code }, doc, {
			upsert: true,
		});

		const channel = await getAuditChannel(guild, client);
		if (!channel) return;

		const embed = fkzEmbed()
			.setFooter({ text: `FKZ` })
			.setTitle("Invite Created")
			.addFields(
				{ name: "Invite", value: invite.url, inline: false },
				{
					name: "Creator",
					value: doc.User ? `<@${doc.User}>` : "Unknown",
					inline: false,
				},
				{
					name: "Expires",
					value: doc.Expires
						? `<t:${Math.floor(doc.Expires.getTime() / 1000)}:R>`
						: "Never",
					inline: false,
				},
				{
					name: "Max Uses",
					value: invite.maxUses ? `${invite.maxUses}` : "Infinite",
					inline: false,
				},
			);

		await sendAudit(channel, { embeds: [embed] });
	},
};
