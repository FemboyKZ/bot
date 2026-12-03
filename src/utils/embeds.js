const { EmbedBuilder } = require("discord.js");

// FKZ brand pink, used by every embed in the bot.
const FKZ_COLOR = "#ff00b3";
const FKZ_BANNER = "https://files.femboykz.com/web/images/wide.png?raw=1";
const DEVELOPER_ID = "289767921956290580";

/**
 * EmbedBuilder preset with the FKZ color and a timestamp already applied.
 * Static info embeds pass `{ timestamp: false }`.
 * Chain the rest (.setTitle/.addFields/.setFooter/...) as normal.
 *
 * @returns {EmbedBuilder}
 */
function fkzEmbed({ timestamp = true } = {}) {
	const embed = new EmbedBuilder().setColor(FKZ_COLOR);
	return timestamp ? embed.setTimestamp() : embed;
}

function parseEmbeds(json) {
	const parsed = JSON.parse(json);
	if (!Array.isArray(parsed)) throw new Error("Embeds must be a JSON array");
	return parsed.map((embed) => new EmbedBuilder(embed));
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

module.exports = {
	fkzEmbed,
	parseEmbeds,
	resolveMessage,
	fetchBotMessage,
	FKZ_COLOR,
	FKZ_BANNER,
	DEVELOPER_ID,
};
