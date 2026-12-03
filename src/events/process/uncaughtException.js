module.exports = {
	name: "uncaughtException",
	// State is unknown now; exit and let the restart policy start clean.
	async execute(err, origin, client) {
		console.error(`Uncaught exception (${origin}):`, err);
		await client.gracefulShutdown(1);
	},
};
