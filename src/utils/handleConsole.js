const path = require("path");
const fs = require("fs");
const util = require("util");

// Prefixes console output with a timestamp and mirrors it to logs/log_<date>.txt.
const LOG_DIR = path.join(__dirname, "..", "..", "logs");
const originalError = console.error;

const pad = (n, length = 2) => String(n).padStart(length, "0");
const dateStamp = (d) =>
	`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeStamp = (d) =>
	`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

fs.mkdirSync(LOG_DIR, { recursive: true });

function logToFile(type, args, date) {
	const message = args
		.map((arg) =>
			typeof arg === "string" ? arg : util.inspect(arg, { depth: null }),
		)
		.join(" ");
	const line = `[${dateStamp(date)} ${timeStamp(date)}.${pad(date.getMilliseconds(), 3)}] [${type.toUpperCase()}]: ${message}\n`;
	fs.appendFile(
		path.join(LOG_DIR, `log_${dateStamp(date)}.txt`),
		line,
		(err) => {
			if (err) originalError("Logging error:", err);
		},
	);
}

for (const type of ["log", "warn", "error", "debug"]) {
	const original = console[type];
	console[type] = (...args) => {
		const now = new Date();
		logToFile(type, args, now);
		original(`${timeStamp(now)} |`, ...args);
	};
}
