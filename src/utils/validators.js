const STEAM_ID64_BASE = 76561197960265728n;

// Vanity URLs (/id/<name>) can't be resolved offline.
function isSteamCustomUrl(input) {
	return /steamcommunity\.com\/id\/[\w-]+/i.test(input);
}

// Accepts SteamID64, STEAM_X:Y:Z, [U:1:Z] or a /profiles/<id64> URL.
function resolveSteamID64(input) {
	if (typeof input !== "string") return null;
	const value = input.trim();

	const profile = value.match(
		/steamcommunity\.com\/profiles\/(7656119\d{10})/i,
	);
	if (profile) return profile[1];

	if (/^7656119\d{10}$/.test(value)) return value;

	// SteamID64 = base + Z * 2 + Y
	const steam2 = value.match(/^STEAM_[0-5]:([01]):(\d+)$/i);
	if (steam2) {
		return (
			STEAM_ID64_BASE +
			BigInt(steam2[2]) * 2n +
			BigInt(steam2[1])
		).toString();
	}

	const steam3 = value.match(/^\[U:1:(\d+)\]$/i);
	if (steam3) return (STEAM_ID64_BASE + BigInt(steam3[1])).toString();

	return null;
}

module.exports = { isSteamCustomUrl, resolveSteamID64 };
