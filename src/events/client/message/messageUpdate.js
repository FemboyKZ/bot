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
	prepareMediaUpload,
} = require("../../../utils/messageLog.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

const MAX_LOGGED_LENGTH = 512;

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

		let sent = null;
		const channel = await getAuditChannel(newMessage.guild, client);
		if (channel) {
			// Download + re-host media so the log keeps a permanent copy (tags
			// `media` with rehosted/fileName, used by the field + preview below).
			const { files, previewName } = await prepareMediaUpload(
				media,
				newMessage.guild,
			);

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

			if (previewName) embed.setImage(`attachment://${previewName}`);
			else {
				const preview = previewImageUrl(media);
				if (preview) embed.setImage(preview);
			}

			sent = await sendAudit(channel, { embeds: [embed], files });
		}

		// Persist the re-hosted urls (live as long as the audit message) when the
		// upload succeeded; otherwise fall back to the original CDN urls.
		const images = sent?.attachments.size
			? [...sent.attachments.values()].map((a) => a.url)
			: mediaUrls(newMessage);

		// Content holds previous versions; messageDelete pushes the final one.
		await logs.updateOne(
			{ Guild: newMessage.guild.id, Message: newMessage.id },
			{
				$set: {
					Images: images,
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
