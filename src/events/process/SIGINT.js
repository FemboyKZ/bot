module.exports = {
	name: "SIGINT",
	async execute(_signal, client) {
		console.log("Received SIGINT. Performing graceful shutdown...");
		await client.gracefulShutdown();
	},
};
