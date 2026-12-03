module.exports = {
	name: "SIGTERM",
	async execute(_signal, client) {
		console.log("Received SIGTERM. Performing graceful shutdown...");
		await client.gracefulShutdown();
	},
};
