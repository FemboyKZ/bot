const fs = require("fs");
const os = require("os");
const path = require("path");
const mongoose = require("mongoose");
const { Status } = require("discord.js");

// Must match the HEALTHCHECK in the Dockerfile.
const HEALTH_FILE = path.join(os.tmpdir(), "bot-fkz-healthy");
const CHECK_INTERVAL = 30_000;
const MAX_UNHEALTHY = 5 * 60_000;

// Touches HEALTH_FILE while Discord and MongoDB are connected. Docker won't
// restart an unhealthy container, so the bot exits after MAX_UNHEALTHY instead.
function startHeartbeat(client) {
	let lastHealthy = Date.now();
	const timer = setInterval(() => {
		const healthy =
			client.ws.status === Status.Ready &&
			mongoose.connection.readyState === mongoose.ConnectionStates.connected;
		if (healthy) {
			lastHealthy = Date.now();
			fs.writeFile(HEALTH_FILE, "", () => {});
			return;
		}
		if (Date.now() - lastHealthy > MAX_UNHEALTHY) {
			clearInterval(timer);
			console.error("Disconnected for 5 minutes, exiting to restart.");
			client.gracefulShutdown(1);
		}
	}, CHECK_INTERVAL);
	timer.unref();
}

module.exports = { startHeartbeat };
