const { ActivityType } = require("discord.js");
const botPresence = require("../schemas/botPresence.js");

const STREAM_URL = "https://www.twitch.tv/FemboyKZ";

function setActivity(client, { Name, Type }) {
	client.user.setActivity({
		name: Name,
		type: Type,
		url: Type === ActivityType.Streaming ? STREAM_URL : undefined,
	});
}

async function savePresence(client, data) {
	setActivity(client, data);
	await botPresence.updateOne({}, data, { upsert: true });
}

// A re-identify resends the startup presence from the client options.
async function restorePresence(client) {
	const data = await botPresence.findOne();
	if (data) setActivity(client, data);
}

module.exports = { savePresence, restorePresence };
