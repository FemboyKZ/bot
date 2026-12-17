const { EmbedBuilder } = require("discord.js");

// { payload } (empty if neither option is set), or { error }.
function messagePayload(options) {
	const payload = {};
	const content = options.getString("content");
	const embeds = options.getString("embeds");
	if (content !== null) payload.content = content;
	if (embeds !== null) {
		try {
			const parsed = JSON.parse(embeds);
			if (!Array.isArray(parsed)) {
				throw new Error("Embeds must be a JSON array");
			}
			payload.embeds = parsed.map((embed) => new EmbedBuilder(embed));
		} catch (error) {
			return { error: `Embed error: ${error.message}` };
		}
	}
	return { payload };
}

const MESSAGE_LINK = /channels\/(\d+)\/(\d+)\/(\d+)/;

// A message link anywhere in `guild`, or a bare id of a message in `channel`.
async function resolveMessage(guild, channel, input) {
	const link = input.match(MESSAGE_LINK);
	if (link && link[1] !== guild.id) return null;
	const target = link
		? await guild.channels.fetch(link[2]).catch(() => null)
		: channel;
	const id = link ? link[3] : input.trim();
	return (await target?.messages?.fetch(id).catch(() => null)) ?? null;
}

// A message the bot sent (link, or id in `channel`), or why it can't be edited.
async function fetchBotMessage(guild, channel, input) {
	const message = await resolveMessage(guild, channel, input);
	if (!message) {
		return {
			error: `No message with that link, or with that ID in ${channel}.`,
		};
	}
	if (message.author.id !== guild.client.user.id) {
		return { error: "The specified message is not owned by FKZ bot." };
	}
	return { message };
}

// Edits the bot message `input` points to, or posts in `channel` without one.
async function postOrEdit(guild, channel, input, payload) {
	if (!input) return { message: await channel.send(payload) };
	const { message, error } = await fetchBotMessage(guild, channel, input);
	if (error) return { error };
	return { message: await message.edit(payload) };
}

module.exports = {
	messagePayload,
	resolveMessage,
	fetchBotMessage,
	postOrEdit,
};
