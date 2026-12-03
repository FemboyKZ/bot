const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/messages.js");
const {
	collectMedia,
	mediaUrls,
	previewImageUrl,
	attachmentsField,
	resolveReply,
	replyField,
	codeBlock,
	MAX_LOGGED_LENGTH,
} = require("../../../utils/messageLog.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.MessageUpdate,
	async execute(oldMessage, newMessage, client) {
		// Uncached: no previous content (fetching returns the edited text).
		if (oldMessage.partial || !newMessage.guild) return;
		if (newMessage.webhookId || newMessage.author.id === client.user.id) return;
		// Also emitted for embed unfurls and pins, which don't change the text.
		if (oldMessage.content === newMessage.content) return;

		const media = collectMedia(newMessage);
		const reply = await resolveReply(newMessage);

		const tooLong = [oldMessage.content, newMessage.content].some(
			(content) => content.length > MAX_LOGGED_LENGTH,
		);
		const show = (content) =>
			content ? codeBlock(content) : "`No text content.`";

		const channel = await getAuditChannel(newMessage.guild, client);
		if (channel) {
			const embed = fkzEmbed()
				.setFooter({ text: `FKZ • ID: ${newMessage.id}` })
				.setTitle("Message Edited")
				.addFields(
					{
						name: "Author",
						value: `<@${newMessage.author.id}> - \`${newMessage.author.username}\``,
						inline: true,
					},
					{
						name: "Channel",
						value: `<#${newMessage.channel.id}>`,
						inline: true,
					},
					{
						name: "Message",
						value: `[Jump to message](${newMessage.url})`,
						inline: true,
					},
				);

			const replyValue = replyField(reply);
			if (replyValue)
				embed.addFields({
					name: "Reply To",
					value: replyValue,
					inline: false,
				});

			// Two max-length versions overflow one 1024-char field.
			if (tooLong) {
				embed.addFields({
					name: "Edited Message",
					value: "`Message Too long to Log.`",
					inline: false,
				});
			} else {
				embed.addFields(
					{ name: "Before", value: show(oldMessage.content), inline: false },
					{ name: "After", value: show(newMessage.content), inline: false },
				);
			}

			const mediaValue = attachmentsField(media);
			if (mediaValue)
				embed.addFields({
					name: "Attachments",
					value: mediaValue,
					inline: false,
				});

			// Edits can't add files, so re-hosting is left to messageDelete.
			const preview = previewImageUrl(media);
			if (preview) embed.setImage(preview);

			await sendAudit(channel, { embeds: [embed] });
		}

		// Content holds previous versions; messageDelete pushes the final one.
		await logs.updateOne(
			{ Guild: newMessage.guild.id, Message: newMessage.id },
			{
				$set: {
					Images: mediaUrls(newMessage),
					Edited: newMessage.editedAt ?? new Date(),
				},
				$push: {
					Content: tooLong
						? "Edited Message Too long to Log."
						: oldMessage.content || "[no text - media only]",
				},
				$inc: { Edits: 1 },
				$setOnInsert: {
					User: newMessage.author.id,
					Channel: newMessage.channel.id,
					ReplyTo: reply?.messageId ?? null,
					ReplyToUser: reply?.userId ?? null,
					Created: newMessage.createdAt,
					Deleted: null,
				},
			},
			{ upsert: true },
		);
	},
};
