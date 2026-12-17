const { Events } = require("discord.js");
const {
	getAuditChannel,
	sendAudit,
} = require("../../../utils/auditChannel.js");
const logs = require("../../../schemas/events/messages.js");
const {
	isLoggable,
	messageRecord,
	collectMedia,
	mediaUrls,
	previewImageUrl,
	authorFields,
	contentValue,
	attachmentsField,
	resolveReply,
	replyField,
} = require("../../../utils/messageLog.js");
const { fkzEmbed } = require("../../../utils/embeds.js");

module.exports = {
	name: Events.MessageUpdate,
	async execute(oldMessage, newMessage, client) {
		// Uncached: no previous content (fetching returns the edited text).
		if (oldMessage.partial || !isLoggable(newMessage)) return;
		// Also emitted for embed unfurls and pins, which don't change the text.
		if (oldMessage.content === newMessage.content) return;

		const channel = await getAuditChannel(newMessage.guild, client);
		if (channel) {
			const media = collectMedia(newMessage);
			const embed = fkzEmbed({ id: newMessage.id })
				.setTitle("Message Edited")
				.addFields(
					[
						...authorFields(newMessage),
						{
							name: "Message",
							value: `[Jump to message](${newMessage.url})`,
							inline: true,
						},
						replyField(await resolveReply(newMessage)),
						{
							name: "Before",
							value: contentValue(oldMessage.content),
							inline: false,
						},
						{
							name: "After",
							value: contentValue(newMessage.content),
							inline: false,
						},
						attachmentsField(media),
					].filter(Boolean),
				);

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
				$push: { Content: oldMessage.content || "[no text - media only]" },
				$inc: { Edits: 1 },
				$setOnInsert: messageRecord(newMessage),
			},
			{ upsert: true },
		);
	},
};
