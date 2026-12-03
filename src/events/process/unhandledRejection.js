module.exports = {
	name: "unhandledRejection",
	async execute(reason, _promise, _client) {
		console.error("Unhandled rejection:", reason);
	},
};
