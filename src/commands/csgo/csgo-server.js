const path = require("path");
const { gameServerCommand } = require("../../utils/gameServerCommand.js");

module.exports = gameServerCommand({
	game: "csgo",
	label: "CSGO",
	gamedigType: "csgo",
	lgsmScript: "csgoserver",
	envPrefix: "CSGO",
	configPath: path.join(__dirname, "csgo-server-config.json"),
});
