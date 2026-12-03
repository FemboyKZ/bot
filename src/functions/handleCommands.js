const fs = require("fs");
const path = require("path");
const { Collection } = require("discord.js");

module.exports = (client) => {
	// Swapped in only at the end so a failed reload keeps the old commands.
	// `components` maps customId prefixes to handlers (see interactionCreate).
	client.loadCommands = (commandsPath) => {
		const commands = new Collection();
		const components = new Collection();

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
					continue;
				}
				if (!command?.data?.name || typeof command.execute !== "function") {
					console.error(`Invalid command file: ${fullPath}`);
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
		client.commands = commands;
		client.components = components;
		console.log(`Loaded ${commands.size} commands from ${commandsPath}`);
	};

	client.registerCommands = async () => {
		await client.application.commands.set(
			client.commands.map((command) => command.data.toJSON()),
		);
		console.log(`Registered ${client.commands.size} application commands.`);
	};
};
