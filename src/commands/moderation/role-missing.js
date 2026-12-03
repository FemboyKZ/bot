const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const schema = require("../../schemas/reactionRoles.js");
const { emojiKey } = require("../../utils/emoji.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("role-missing")
		.setDescription("[Admin] Backfill reaction roles for members who reacted")
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const guild = interaction.guild;

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		try {
			const reactionsData = await schema.find({ Guild: guild.id });
			if (!reactionsData.length) {
				return await interaction.editReply(
					"No reaction roles are configured for this server.",
				);
			}

			// Records without a channel need a scan; the result is saved since each
			// miss is a 404 toward Discord's invalid-request limit.
			const textChannels = guild.channels.cache.filter(
				(c) =>
					typeof c.messages?.fetch === "function" &&
					!c.isThread() &&
					c
						.permissionsFor(guild.members.me)
						?.has([
							PermissionFlagsBits.ViewChannel,
							PermissionFlagsBits.ReadMessageHistory,
						]),
			);
			const messageCache = new Map();
			const findMessage = async (data) => {
				if (messageCache.has(data.Message))
					return messageCache.get(data.Message);
				const channels = data.Channel
					? [guild.channels.cache.get(data.Channel)].filter(Boolean)
					: textChannels.values();
				let found = null;
				for (const ch of channels) {
					found = await ch.messages.fetch(data.Message).catch(() => null);
					if (found) break;
				}
				if (found && !data.Channel) {
					await schema.updateMany(
						{ Guild: guild.id, Message: data.Message },
						{ Channel: found.channelId },
					);
				}
				messageCache.set(data.Message, found);
				return found;
			};

			let added = 0;
			for (const data of reactionsData) {
				const role = guild.roles.cache.get(data.Role);
				if (!role) continue;

				const message = await findMessage(data);
				if (!message) continue;

				// Match the stored emoji key against the message's reactions.
				const reaction = message.reactions.cache.find(
					(r) => emojiKey(r.emoji) === data.Emoji,
				);
				if (!reaction) continue;

				// users.fetch returns at most 100 per call; page with `after`.
				let after;
				for (;;) {
					const users = await reaction.users
						.fetch({ limit: 100, after })
						.catch(() => null);
					if (!users?.size) break;

					for (const user of users.values()) {
						if (user.bot) continue;
						const member = await guild.members.fetch(user.id).catch(() => null);
						if (!member || member.roles.cache.has(role.id)) continue;
						const ok = await member.roles.add(role).then(
							() => true,
							() => false,
						);
						if (ok) added++;
					}

					if (users.size < 100) break;
					after = users.lastKey();
				}
			}

			await interaction.editReply(
				`Backfill complete. Added ${added} missing reaction role(s).`,
			);
		} catch (error) {
			console.error("Error in role-missing:", error);
			await interaction.editReply(
				"An error occurred while executing this command.",
			);
		}
	},
};
