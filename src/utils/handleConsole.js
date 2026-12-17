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

const RETENTION_DAYS = Number(process.env.LOG_RETENTION_DAYS) || 30;

function pruneLogs() {
	// ISO dates compare correctly as strings.
	const cutoff = dateStamp(new Date(Date.now() - RETENTION_DAYS * 86_400_000));
	try {
		for (const file of fs.readdirSync(LOG_DIR)) {
			const date = file.match(/^log_(\d{4}-\d{2}-\d{2})\.txt$/)?.[1];
			if (date && date < cutoff) fs.rmSync(path.join(LOG_DIR, file));
		}
	} catch (error) {
		originalError("Log pruning error:", error);
	}
}

pruneLogs();
setInterval(pruneLogs, 86_400_000).unref();

const formatArgs = (args) =>
	args
		.map((arg) =>
			typeof arg === "string" ? arg : util.inspect(arg, { depth: null }),
		)
		.join(" ");

// One append stream per day's file, so lines land in order.
let logFile = null;

function logToFile(type, args, date) {
	const day = dateStamp(date);
	if (logFile?.day !== day) {
		logFile?.stream.end();
		const stream = fs.createWriteStream(path.join(LOG_DIR, `log_${day}.txt`), {
			flags: "a",
		});
		stream.on("error", (err) => originalError("Logging error:", err));
		logFile = { day, stream };
	}
	logFile.stream.write(
		`[${day} ${timeStamp(date)}.${pad(date.getMilliseconds(), 3)}] [${type.toUpperCase()}]: ${formatArgs(args)}\n`,
	);
}

// Called last on shutdown.
function closeLogFile() {
	const stream = logFile?.stream;
	logFile = null;
	return new Promise((resolve) => (stream ? stream.end(resolve) : resolve()));
}

for (const type of ["log", "warn", "error", "debug"]) {
	const original = console[type];
	console[type] = (...args) => {
		const now = new Date();
		logToFile(type, args, now);
		if (type === "error") queueError(args);
		original(`${timeStamp(now)} |`, ...args);
	};
}

// Errors also go to the sink (Discord), batched so an error loop can't flood it.
// Sink failures use the original console.error, or they'd requeue.
const ERROR_BATCH_MS = 10_000;
const MAX_ERROR_TEXT = 1800;
let errorSink = null;
let pendingErrors = [];
let errorTimer = null;

function queueError(args) {
	if (!errorSink) return;
	pendingErrors.push(formatArgs(args));
	errorTimer ??= setTimeout(flushErrors, ERROR_BATCH_MS);
}

async function flushErrors() {
	clearTimeout(errorTimer);
	errorTimer = null;
	if (!pendingErrors.length) return;
	const count = pendingErrors.length;
	let text = pendingErrors.join("\n");
	pendingErrors = [];
	if (text.length > MAX_ERROR_TEXT) {
		// Never cut mid surrogate pair.
		const head = text.slice(0, MAX_ERROR_TEXT).replace(/[\uD800-\uDBFF]$/, "");
		text = `${head}\n... (${count} errors, full text in logs/)`;
	}
	try {
		await errorSink(text);
	} catch (error) {
		originalError("Error forwarding failed:", error);
	}
}

function setErrorSink(sink) {
	errorSink = sink;
}

module.exports = { setErrorSink, flushErrors, closeLogFile };
