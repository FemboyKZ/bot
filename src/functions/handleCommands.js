const fs = require("fs");
const path = require("path");
const { Collection, InteractionContextType } = require("discord.js");

module.exports = (client) => {
	// Swapped in only at the end so a failed reload keeps the old commands.
	// `components` maps customId prefixes to handlers (see interactionCreate).
	client.loadCommands = (commandsPath) => {
		const commands = new Collection();
		const components = new Collection();
		let failed = false;

		const loadDir = (dir) => {
			for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
				const fullPath = path.join(dir, entry.name);
				if (entry.isDirectory()) {
					loadDir(fullPath);
					continue;
				}
				if (!entry.name.endsWith(".js")) continue;

				let command;
				try {
					command = require(fullPath);
				} catch (error) {
					console.error(`Skipping command ${fullPath}: ${error.message}`);
					failed = true;
					continue;
				}
				if (!command?.data?.name || typeof command.execute !== "function") {
					console.error(`Invalid command file: ${fullPath}`);
					failed = true;
					continue;
				}

				commands.set(command.data.name, command);
				for (const [customId, handler] of Object.entries(
					command.components ?? {},
				)) {
					const existing = components.get(customId);
					if (existing && existing !== handler) {
						console.error(
							`Component "${customId}" from ${command.data.name} conflicts with another command`,
						);
						continue;
					}
					components.set(customId, handler);
				}
			}
		};

		loadDir(commandsPath);
		// registerCommands would deregister a command whose file broke on reload.
		const lost = client.commands.filter((_, name) => !commands.has(name));
		if (failed && lost.size) {
			throw new Error(`Failed to load: ${[...lost.keys()].join(", ")}`);
		}
		client.commands = commands;
		client.components = components;
		console.log(`Loaded ${commands.size} commands from ${commandsPath}`);
	};

	client.registerCommands = async () => {
		await client.application.commands.set(
			client.commands.map((command) => ({
				...command.data.toJSON(),
				contexts: [InteractionContextType.Guild],
			})),
		);
		console.log(`Registered ${client.commands.size} application commands.`);
	};
};
