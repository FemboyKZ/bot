const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { spawn } = require("child_process");
const { GameDig } = require("gamedig");
const { fkzEmbed } = require("./embeds.js");

const QUERY_TIMEOUT = 5000;
// LinuxGSM restarts can take a while; a hung SSH session must not hold the command forever.
const REMOTE_TIMEOUT = 120_000;

// Server states each action is allowed from, unless forced.
const ALLOWED_FROM = {
	start: ["OFFLINE"],
	restart: ["ACTIVE", "EMPTY"],
	stop: ["ACTIVE", "EMPTY"],
};

// Gamedig state, or null when the server doesn't answer.
function queryServer(gamedigType, ip, port) {
	return GameDig.query({
		type: gamedigType,
		host: ip,
		port: Number(port),
		socketTimeout: QUERY_TIMEOUT,
		maxAttempts: 1,
	}).catch(() => null);
}

function serverStatus(state) {
	if (!state) return "OFFLINE";
	return state.players.length === 0 ? "EMPTY" : "ACTIVE";
}

function spawnAsync(command, args, env) {
	return new Promise((resolve, reject) => {
		const proc = spawn(command, args, {
			stdio: ["ignore", "ignore", "pipe"],
			env: { ...process.env, ...env },
			timeout: REMOTE_TIMEOUT,
		});
		let stderr = "";
		proc.stderr.on("data", (data) => (stderr += data));
		proc.on("error", reject);
		// A killed sshpass can leave ssh holding stderr open, so "close" may never come.
		proc.on("exit", (_code, signal) => {
			if (signal) reject(new Error(`${command} was killed (${signal})`));
		});
		proc.on("close", (code) => {
			if (code === 0) resolve();
			else reject(new Error(`${command} exited ${code}: ${stderr.trim()}`));
		});
	});
}

// sshpass -e keeps the password out of argv; accept-new pins the host key on first contact.
function remoteCommand({ ip, ssh_user, ssh_pass }, command) {
	return spawnAsync(
		"sshpass",
		[
			"-e",
			"ssh",
			"-o",
			"StrictHostKeyChecking=accept-new",
			"-o",
			"LogLevel=ERROR",
			"-o",
			"ConnectTimeout=10",
			`${ssh_user}@${ip}`,
			command,
		],
		{ SSHPASS: ssh_pass },
	);
}

async function dathostRequest(url) {
	const auth = Buffer.from(
		`${process.env.DATHOST_USERNAME ?? ""}:${process.env.DATHOST_PASSWORD ?? ""}`,
	).toString("base64");
	const res = await fetch(url, {
		method: "POST",
		headers: { Authorization: `Basic ${auth}` },
		signal: AbortSignal.timeout(15_000),
	});
	if (!res.ok) throw new Error(`Dathost responded ${res.status}`);
}

// A missing config makes require() throw, so the command loader skips it.
function gameServerCommand({
	game,
	label,
	gamedigType,
	lgsmScript,
	envPrefix,
	configPath,
}) {
	const config = require(configPath)[0];
	const managerRole = process.env[`${envPrefix}_MANAGER_ROLE`];
	const managerUsers =
		process.env[`${envPrefix}_MANAGER_USERS`]
			?.split(",")
			.map((id) => id.trim()) ?? [];

	const handlers = {
		remote_lgsm: (action, server) =>
			remoteCommand(server, `./${lgsmScript} ${action}`),
		remote_docker: (action, server) => {
			if (!server.user) throw new Error(`${server.name} has no "user" set.`);
			return remoteCommand(server, `docker ${action} ${game}-${server.user}`);
		},
		dathost: async (action, { id }) => {
			const url = `https://dathost.net/api/0.1/game-servers/${encodeURIComponent(id)}`;
			if (action === "restart") {
				await dathostRequest(`${url}/stop`);
				await dathostRequest(`${url}/start`);
			} else {
				await dathostRequest(`${url}/${action}`);
			}
		},
	};

	const embed = (description) =>
		fkzEmbed()
			.setTitle(`FKZ ${label} Server Commands`)
			.setFooter({ text: "FKZ" })
			.setDescription(description);

	const canManage = (interaction) =>
		managerUsers.includes(interaction.user.id) ||
		(interaction.inCachedGuild() &&
			(interaction.memberPermissions.has(PermissionFlagsBits.Administrator) ||
				(managerRole && interaction.member.roles.cache.has(managerRole))));

	return {
		data: new SlashCommandBuilder()
			.setName(`${game}-server`)
			.setDescription(`Check or [ADMIN] manage ${label} servers`)
			.addStringOption((option) =>
				option
					.setName("action")
					.setDescription("Server action")
					.setRequired(true)
					.addChoices(
						{ name: "Status", value: "status" },
						{ name: "Start", value: "start" },
						{ name: "Restart", value: "restart" },
						{ name: "Stop", value: "stop" },
					),
			)
			.addStringOption((option) =>
				option
					.setName("server")
					.setDescription("Select configured server")
					.setRequired(true)
					.addChoices(
						...Object.entries(config).map(([id, { name }]) => ({
							name,
							value: id,
						})),
						{ name: "All Servers", value: "all" },
					),
			)
			.addBooleanOption((option) =>
				option
					.setName("force")
					.setRequired(false)
					.setDescription("Force action regardless of status"),
			),

		async execute(interaction) {
			const action = interaction.options.getString("action");
			// Status is read-only, so anyone may check it.
			if (action !== "status" && !canManage(interaction)) {
				return interaction.reply({
					content: "You don't have perms to use this command.",
					flags: MessageFlags.Ephemeral,
				});
			}

			await interaction.deferReply({ flags: MessageFlags.Ephemeral });

			const serverId = interaction.options.getString("server");
			const force = interaction.options.getBoolean("force") ?? false;
			const servers =
				serverId === "all" ? Object.values(config) : [config[serverId]];
			if (servers.some((server) => !server)) {
				return interaction.editReply({
					embeds: [embed("Invalid server selection")],
				});
			}

			if (action === "status") {
				const states = await Promise.all(
					servers.map((s) => queryServer(gamedigType, s.ip, s.port)),
				);
				const lines = servers.map((server, i) => {
					const state = states[i];
					const info = state
						? ` · ${state.map || "unknown map"} · ${state.numplayers ?? state.players.length}/${state.maxplayers}`
						: "";
					return `**${server.name}** (\`${server.ip}:${server.port}\`): ${serverStatus(state)}${info}`;
				});
				return interaction.editReply({
					embeds: [embed(lines.join("\n").slice(0, 4096))],
				});
			}

			const succeeded = [];
			const failed = [];
			for (const server of servers) {
				try {
					if (!force) {
						const status = serverStatus(
							await queryServer(gamedigType, server.ip, server.port),
						);
						if (!ALLOWED_FROM[action].includes(status)) {
							throw new Error(`Cannot ${action} (Status: ${status})`);
						}
					}
					const handler = handlers[server.type];
					if (!handler)
						throw new Error(`Unsupported server type: ${server.type}`);
					await handler(action, server);
					succeeded.push(server);
				} catch (error) {
					console.error(
						`${label} ${action} failed on ${server.name}:`,
						error.message,
					);
					failed.push({ server, error });
				}
			}

			let description = `Action **${action}** executed on **${succeeded.length}** server${succeeded.length !== 1 ? "s" : ""}.`;
			if (succeeded.length) {
				description += `\n\nSuccessful:${succeeded
					.map((s) => `\n\`${s.name} (${s.ip}:${s.port})\``)
					.join("")}`;
			}
			if (failed.length) {
				description += `\n\nFailed:${failed
					.map((f) => `\n\`${f.server.name}\`: ${f.error.message}`)
					.join("")}`;
			}

			await interaction.editReply({
				embeds: [embed(description.slice(0, 4096))],
			});
		},
	};
}

module.exports = { gameServerCommand };
