const test = require("node:test");
const assert = require("node:assert/strict");
const {
	resolveSteamID64,
	isSteamCustomUrl,
} = require("../src/utils/validators.js");

test("resolveSteamID64 accepts every supported format", () => {
	assert.equal(resolveSteamID64("76561197960265739"), "76561197960265739");
	assert.equal(resolveSteamID64("STEAM_1:1:5"), "76561197960265739");
	assert.equal(resolveSteamID64("STEAM_0:1:5"), "76561197960265739");
	assert.equal(resolveSteamID64("[U:1:11]"), "76561197960265739");
	assert.equal(
		resolveSteamID64("https://steamcommunity.com/profiles/76561197960265739/"),
		"76561197960265739",
	);
	assert.equal(resolveSteamID64("  STEAM_1:1:5  "), "76561197960265739");
});

test("resolveSteamID64 rejects anything else", () => {
	assert.equal(resolveSteamID64("STEAM_1:2:5"), null);
	assert.equal(resolveSteamID64("12345"), null);
	assert.equal(resolveSteamID64("https://steamcommunity.com/id/someone"), null);
	assert.equal(resolveSteamID64(undefined), null);
});

test("isSteamCustomUrl spots vanity urls", () => {
	assert.ok(isSteamCustomUrl("https://steamcommunity.com/id/someone"));
	assert.ok(!isSteamCustomUrl("https://steamcommunity.com/profiles/1"));
});
