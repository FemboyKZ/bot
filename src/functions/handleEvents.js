const fs = require("fs");
const path = require("path");

module.exports = (client) => {
	// Same signature for every emitter: execute(...args, client).
	client.loadEvents = (dir, emitter) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const fullPath = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				client.loadEvents(fullPath, emitter);
				continue;
			}
			if (!entry.name.endsWith(".js")) continue;

			let event;
			try {
				event = require(fullPath);
			} catch (error) {
				console.error(`Failed to load event file ${fullPath}:`, error);
				continue;
			}
			if (!event.name || typeof event.execute !== "function") {
				console.error(`Invalid event file: ${fullPath}`);
				continue;
			}

			// Fit the emitted args to the handler's parameters so client always lands last:
			// emitters may pass extra args or fewer.
			const argCount = Math.max(event.execute.length - 1, 0);
			const listener = (...args) =>
				Promise.resolve()
					.then(() =>
						event.execute(
							...Array.from({ length: argCount }, (_, i) => args[i]),
							client,
						),
					)
					.catch((error) =>
						console.error(`Error in "${event.name}" handler:`, error),
					);
			emitter[event.once ? "once" : "on"](event.name, listener);
		}
	};
};
