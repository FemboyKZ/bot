const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/messages.js");
const {
	isLoggable,
	hasLoggableContent,
	deletionUpdate,
	collectMedia,
	previewImageUrl,
	authorFields,
	contentValue,
	attachmentsField,
	resolveReply,
	replyField,
	findDeleteExecutor,
	prepareMediaUpload,
} = require("../../../utils/messageLog.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.MessageDelete,
	async execute(message, client) {
		// Uncached deletes arrive partial (no content/author) and can't be fetched.
		if (!isLoggable(message) || !hasLoggableContent(message)) return;

		let sent = null;
		const channel = await getAuditChannel(message.guild, client);
		if (channel) {
			const media = collectMedia(message);
			// The upload tags `media` before attachmentsField reads it.
			const [executor, reply, { files, previewName }] = await Promise.all([
				findDeleteExecutor(message),
				resolveReply(message),
				prepareMediaUpload(media),
			]);
			const embed = fkzEmbed({ id: message.id })
				.setTitle("Message Deleted")
				.addFields(
					[
						...authorFields(message),
						{
							name: "Deleted By",
							value:
								executor === undefined
									? "Unknown"
									: `<@${executor ?? message.author.id}>`,
							inline: true,
						},
						replyField(reply),
						{
							name: "Deleted Message",
							value: contentValue(message.content),
							inline: false,
						},
						attachmentsField(media),
					].filter(Boolean),
				);

			const preview = previewName
				? `attachment://${previewName}`
				: previewImageUrl(media);
			if (preview) embed.setImage(preview);

			sent = await sendAudit(channel, { embeds: [embed], files });
		}

		// Edits store previous versions; the final text is pushed here.
		// File urls expire, so the audit message is the lasting copy.
		await logs.updateOne(
			{ Guild: message.guild.id, Message: message.id },
			deletionUpdate(message, sent?.attachments.size ? sent.url : null),
			{ upsert: true },
		);
	},
};
