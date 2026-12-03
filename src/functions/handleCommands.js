const fs = require("fs");
const { createHash } = require("crypto");
const path = require("path");
const { Collection, InteractionContextType } = require("discord.js");
const botState = require("../schemas/botState.js");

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

				if (command.permission !== undefined) {
					command.data.setDefaultMemberPermissions(command.permission);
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

	// Skips the API call if nothing changed; `force` re-registers anyway.
	client.registerCommands = async ({ force = false } = {}) => {
		const body = client.commands.map((command) => ({
			...command.data.toJSON(),
			contexts: [InteractionContextType.Guild],
		}));
		const hash = createHash("sha256")
			.update(client.application.id)
			.update(JSON.stringify(body))
			.digest("hex");

		const state = await botState.findOne();
		if (!force && state?.CommandsHash === hash) {
			console.log("Application commands unchanged, not re-registering.");
			return;
		}
		await client.application.commands.set(body);
		await botState.updateOne({}, { CommandsHash: hash }, { upsert: true });
		console.log(`Registered ${client.commands.size} application commands.`);
	};
};
