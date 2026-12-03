const path = require("path");
const { gameServerCommand } = require("../../utils/gameServerCommand.js");

module.exports = gameServerCommand({
	game: "cs2",
	label: "CS2",
	gamedigType: "counterstrike2",
	lgsmScript: "cs2server",
	envPrefix: "CS2",
	configPath: path.join(__dirname, "cs2-server-config.json"),
});
