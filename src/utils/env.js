const SNOWFLAKE = /^\d{17,20}$/;
const SNOWFLAKE_LIST = /^\d{17,20}(\s*,\s*\d{17,20})*$/;

// `missing` explains what breaks when an optional variable is unset.
const VARS = {
	TOKEN: { required: true },
	MONGODB_URI: { required: true, pattern: /^mongodb(\+srv)?:\/\// },
	OWNER_ID: {
		pattern: SNOWFLAKE,
		missing: "/reload-commands and /status can't be used",
	},
	LOGS_CHAT_ID: {
		pattern: SNOWFLAKE,
		missing: "no bot-wide logs or error forwarding to Discord",
	},
	LOG_RETENTION_DAYS: { pattern: /^[1-9]\d*$/ },
	WHITELIST_ROLE: {
		pattern: SNOWFLAKE,
		missing: "accepting a whitelist request won't give a role",
	},
	CS2_MANAGER_ROLE: { pattern: SNOWFLAKE },
	CSGO_MANAGER_ROLE: { pattern: SNOWFLAKE },
	CS2_MANAGER_USERS: { pattern: SNOWFLAKE_LIST },
	CSGO_MANAGER_USERS: { pattern: SNOWFLAKE_LIST },
	DATHOST_USERNAME: {},
	DATHOST_PASSWORD: {},
};

// Logs warnings for optional variables; returns problems that stop startup.
function validateEnv(env = process.env) {
	const errors = [];
	for (const [name, rule] of Object.entries(VARS)) {
		const value = env[name]?.trim();
		if (!value) {
			if (rule.required) errors.push(`${name} must be set.`);
			else if (rule.missing)
				console.warn(`[env] ${name} is not set: ${rule.missing}.`);
			continue;
		}
		if (rule.pattern && !rule.pattern.test(value)) {
			const problem = `${name} doesn't look valid.`;
			if (rule.required) errors.push(problem);
			else console.warn(`[env] ${problem}`);
		}
	}
	if (
		Boolean(env.DATHOST_USERNAME?.trim()) !==
		Boolean(env.DATHOST_PASSWORD?.trim())
	) {
		console.warn(
			"[env] Set both DATHOST_USERNAME and DATHOST_PASSWORD, or neither.",
		);
	}
	return errors;
}

module.exports = { validateEnv };
