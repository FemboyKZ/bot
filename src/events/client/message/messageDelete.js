const { Events } = require("discord.js");
const { getAuditChannel } = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/messages.js");
const {
	collectMedia,
	mediaUrls,
	previewImageUrl,
	attachmentsField,
	resolveReply,
	replyField,
	codeBlock,
	findDeleteExecutor,
	prepareMediaUpload,
} = require("../../../utils/messageLog.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.MessageDelete,
	async execute(message, client) {
		// Uncached deletes arrive partial (no content/author) and can't be fetched.
		if (message.partial || !message.guild) return;
		if (message.webhookId !== null || message.author.id === client.user.id)
			return;

		const hasContent = message.content.length > 0;
		const hasMedia = message.attachments.size > 0 || message.stickers.size > 0;
		// Nothing to log (e.g. embed-only/system message).
		if (!hasContent && !hasMedia) return;

		const media = collectMedia(message);
		const reply = await resolveReply(message);
		const tooLong = message.content.length > 512;

		let sent = null;
		const channel = await getAuditChannel(message.guild, client);
		if (channel) {
			const executor = await findDeleteExecutor(message);
			const embed = fkzEmbed()
				.setFooter({ text: `FKZ • ID: ${message.id}` })
				.setTitle("Message Deleted")
				.addFields(
					{
						name: "Author",
						value: `<@${message.author.id}> - \`${message.author.username}\``,
						inline: true,
					},
					{
						name: "Channel",
						value: `<#${message.channel.id}>`,
						inline: true,
					},
					{
						name: "Deleted By",
						value:
							executor === undefined
								? "Unknown"
								: `<@${executor ?? message.author.id}>`,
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

			embed.addFields({
				name: "Deleted Message",
				value: tooLong
					? "`Message Too long to Log.`"
					: hasContent
						? codeBlock(message.content)
						: "`No text content.`",
				inline: false,
			});

			// Download + re-host media so the log keeps a permanent copy (tags
			// `media` with rehosted/fileName, used by the field + preview below).
			const { files, previewName } = await prepareMediaUpload(
				media,
				message.guild,
			);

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

			try {
				sent = await channel.send({ embeds: [embed], files });
			} catch (error) {
				console.error("Error sending MessageDelete log:", error);
			}
		}

		// Persist the re-hosted urls (live as long as the audit message) when the
		// upload succeeded; otherwise fall back to the original CDN urls.
		const images = sent?.attachments.size
			? [...sent.attachments.values()].map((a) => a.url)
			: mediaUrls(message);

		// Edits store previous versions; the final text is pushed here.
		await logs.updateOne(
			{ Guild: message.guild.id, Message: message.id },
			{
				$set: { Images: images, Deleted: new Date() },
				$push: {
					Content: tooLong
						? "Deleted Message Too long to Log."
						: hasContent
							? message.content
							: "[no text - media only]",
				},
				$setOnInsert: {
					User: message.author.id,
					Channel: message.channel.id,
					ReplyTo: reply?.messageId ?? null,
					ReplyToUser: reply?.userId ?? null,
					Created: message.createdAt,
					Edited: null,
					Edits: 0,
				},
			},
			{ upsert: true },
		);
	},
};
