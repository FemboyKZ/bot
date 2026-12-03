// Per-argument memo for the process lifetime; writers must call invalidate.
function cached(load) {
	const entries = new Map();
	const key = (args) => args.join(":");

	return {
		get(...args) {
			const k = key(args);
			if (!entries.has(k)) {
				const pending = load(...args).catch((error) => {
					entries.delete(k);
					throw error;
				});
				entries.set(k, pending);
			}
			return entries.get(k);
		},
		invalidate(...args) {
			entries.delete(key(args));
		},
	};
}

module.exports = { cached };
