const {
	Client,
	GatewayIntentBits,
	Partials,
	Collection,
	Options,
} = require("discord.js");
const path = require("path");
const mongoose = require("mongoose");

require("dotenv").config({ quiet: true, debug: false });

const { flushErrors, closeLogFile } = require("./utils/handleConsole.js");
const { flushAudits } = require("./utils/auditChannel.js");
const { validateEnv } = require("./utils/env.js");
const { loadCommands } = require("./utils/handleCommands.js");
const { loadEvents } = require("./utils/handleEvents.js");

const envErrors = validateEnv();
if (envErrors.length) {
	console.error(`Invalid environment:\n${envErrors.join("\n")}`);
	process.exit(1);
}
const { TOKEN, MONGODB_URI } = process.env;

const client = new Client({
	intents: [
		GatewayIntentBits.AutoModerationConfiguration,
		GatewayIntentBits.AutoModerationExecution,
		GatewayIntentBits.GuildExpressions,
		GatewayIntentBits.GuildIntegrations,
		GatewayIntentBits.GuildInvites,
		GatewayIntentBits.GuildMembers,
		GatewayIntentBits.GuildMessageReactions,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.GuildModeration,
		GatewayIntentBits.GuildScheduledEvents,
		GatewayIntentBits.GuildWebhooks,
		GatewayIntentBits.Guilds,
		GatewayIntentBits.MessageContent,
	],
	partials: [
		Partials.Channel,
		Partials.GuildMember,
		Partials.GuildScheduledEvent,
		Partials.Message,
		Partials.Reaction,
		Partials.User,
	],
	presence: { status: "online", activities: [{ name: ":3" }] },
	// Delete/edit logs need cached messages: 1000 per channel, swept weekly.
	makeCache: Options.cacheWithLimits({
		...Options.DefaultMakeCacheSettings,
		MessageManager: 1000,
	}),
	sweepers: {
		...Options.DefaultSweeperSettings,
		messages: { interval: 3600, lifetime: 7 * 86400 },
	},
});

client.commands = new Collection();
client.components = new Collection();

// Several callers can race here; the first wins.
let shutdown = null;
client.gracefulShutdown = function (code = 0) {
	shutdown ??= (async () => {
		try {
			await flushAudits();
			await flushErrors();
			await client.destroy();
			await mongoose.connection.close();
			console.log("Shut down cleanly.");
		} catch (error) {
			console.error("Error during shutdown:", error);
		}
		await closeLogFile();
		process.exit(code);
	})();
	return shutdown;
};

const eventsPath = path.join(__dirname, "events");

(async () => {
	try {
		loadEvents(client, path.join(eventsPath, "client"), client);
		loadEvents(client, path.join(eventsPath, "process"), process);
		loadEvents(client, path.join(eventsPath, "rest"), client.rest);
		loadEvents(client, path.join(eventsPath, "mongo"), mongoose.connection);
		loadCommands(client, path.join(__dirname, "commands"));

		await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
		await client.login(TOKEN);
	} catch (error) {
		console.error("Error starting the bot:", error);
		await client.gracefulShutdown(1);
	}
})();
