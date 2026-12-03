const { Collection, PermissionsBitField } = require("discord.js");
const automodData = require("../schemas/events/automodRules.js");
const banData = require("../schemas/events/bans.js");
const channelData = require("../schemas/events/channels.js");
const emojiData = require("../schemas/events/emojis.js");
const guildData = require("../schemas/events/guilds.js");
const inviteData = require("../schemas/events/invites.js");
const memberData = require("../schemas/events/members.js");
const roleData = require("../schemas/events/roles.js");
const stickerData = require("../schemas/events/stickers.js");
const threadData = require("../schemas/events/threads.js");
const {
	automodRuleDoc,
	channelDoc,
	emojiDoc,
	guildDoc,
	inviteDoc,
	memberDoc,
	roleDoc,
	stickerDoc,
	threadDoc,
} = require("../utils/docs.js");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Ignores subdocument _ids, which a fresh doc never has.
const comparable = (value) =>
	JSON.stringify(value ?? null, (key, v) => (key === "_id" ? undefined : v));

function differs(newData, existing) {
	return Object.keys(newData).some(
		(key) => comparable(newData[key]) !== comparable(existing[key]),
	);
}

// discord.js already queues and waits out 429s itself, so only server errors
// and network blips are worth retrying here.
async function withRetry(label, fn, { retries = 3, baseDelay = 1000 } = {}) {
	for (let attempt = 0; ; attempt += 1) {
		try {
			return await fn();
		} catch (error) {
			const status = error?.status;
			const isTransient =
				(typeof status === "number" && status >= 500) ||
				["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND"].includes(
					error?.code,
				);
			if (!isTransient || attempt >= retries) throw error;

			const wait = baseDelay * 2 ** attempt;
			console.warn(
				`${label}: transient error (attempt ${attempt + 1}/${retries}), retrying in ${wait}ms`,
			);
			await sleep(wait);
		}
	}
}

function botCan(guild, ...flags) {
	const me = guild.members.me;
	return me ? me.permissions.has(flags) : false;
}

// `softDelete` ({ update, isDeleted(doc) }) flags gone records instead of deleting them.
async function syncData({
	dbCollection,
	guildId,
	dbKey,
	liveCache,
	createNewData,
	softDelete = null,
}) {
	const dbData = await dbCollection.find({ Guild: guildId }).lean();
	const dbMap = new Map(dbData.map((item) => [item[dbKey], item]));

	const bulkOps = [];
	const seenIds = new Set();

	for (const [id, item] of liveCache) {
		const existing = dbMap.get(id);
		const newData = createNewData(item);

		if (existing) {
			// Otherwise every restart rewrites every record.
			if (differs(newData, existing)) {
				bulkOps.push({
					updateOne: {
						filter: { _id: existing._id },
						update: { $set: newData },
					},
				});
			}
			seenIds.add(existing._id.toString());
		} else {
			bulkOps.push({ insertOne: { document: newData } });
		}
	}

	for (const doc of dbData) {
		if (seenIds.has(doc._id.toString())) continue;
		if (softDelete) {
			// Keep the original timestamp of records already flagged.
			if (softDelete.isDeleted(doc)) continue;
			bulkOps.push({
				updateOne: {
					filter: { _id: doc._id },
					update: { $set: softDelete.update },
				},
			});
		} else {
			bulkOps.push({ deleteOne: { filter: { _id: doc._id } } });
		}
	}

	if (!bulkOps.length) return;
	try {
		await dbCollection.bulkWrite(bulkOps, { ordered: false });
	} catch (error) {
		if (error.code !== 11000) throw error;
		console.warn("Duplicate key error, retrying with individual operations...");
		await runIndividually(dbCollection, bulkOps);
	}
}

async function runIndividually(collection, bulkOps) {
	for (const op of bulkOps) {
		try {
			if (op.insertOne) {
				await collection.create(op.insertOne.document);
			} else if (op.updateOne) {
				await collection.updateOne(op.updateOne.filter, op.updateOne.update);
			} else if (op.deleteOne) {
				await collection.deleteOne(op.deleteOne.filter);
			}
		} catch (err) {
			if (err.code !== 11000) throw err;
			console.warn(`Skipping duplicate document: ${err.message}`);
		}
	}
}

function category(label, fn) {
	return async (guild) => {
		try {
			const done = await fn(guild);
			if (done !== false)
				console.log(`Synced ${label} for guild: ${guild.name}`);
		} catch (error) {
			console.error(`Error syncing ${label} for ${guild.name}:`, error);
			throw error;
		}
	};
}

module.exports = (client) => {
	client.syncGuild = category("guild", async (guild) => {
		await withRetry("guild.fetch", () => guild.fetch());
		await guildData.updateOne({ Guild: guild.id }, guildDoc(guild), {
			upsert: true,
		});
	});

	client.syncGuildAutomodRules = category("automod rules", async (guild) => {
		if (!botCan(guild, PermissionsBitField.Flags.ManageGuild)) {
			console.log(`Skipping automod for ${guild.name} (missing ManageGuild)`);
			return false;
		}
		await syncData({
			dbCollection: automodData,
			guildId: guild.id,
			dbKey: "Rule",
			liveCache: await withRetry("automod.fetch", () =>
				guild.autoModerationRules.fetch(),
			),
			createNewData: automodRuleDoc,
		});
	});

	client.syncGuildBans = category("bans", async (guild) => {
		if (!botCan(guild, PermissionsBitField.Flags.BanMembers)) {
			console.log(`Skipping bans for ${guild.name} (missing BanMembers)`);
			return false;
		}
		// One request returns at most 1000 bans; page with `after` so large ban
		// lists aren't truncated (and the rest pruned from the DB).
		const bans = new Collection();
		let after;
		for (;;) {
			const page = await withRetry("bans.fetch", () =>
				guild.bans.fetch({ limit: 1000, after, cache: false }),
			);
			for (const [id, ban] of page) bans.set(id, ban);
			if (page.size < 1000) break;
			after = page.lastKey();
		}
		await syncData({
			dbCollection: banData,
			guildId: guild.id,
			dbKey: "User",
			liveCache: bans,
			createNewData: (ban) => ({
				Guild: guild.id,
				User: ban.user.id,
				Reason: ban.reason ?? null,
			}),
		});
	});

	client.syncGuildChannels = category("channels", async (guild) => {
		await syncData({
			dbCollection: channelData,
			guildId: guild.id,
			dbKey: "Channel",
			liveCache: await withRetry("channels.fetch", () =>
				guild.channels.fetch(),
			),
			createNewData: channelDoc,
		});
	});

	client.syncGuildEmojis = category("emojis", async (guild) => {
		await syncData({
			dbCollection: emojiData,
			guildId: guild.id,
			dbKey: "Emoji",
			liveCache: await withRetry("emojis.fetch", () => guild.emojis.fetch()),
			createNewData: emojiDoc,
		});
	});

	client.syncGuildInvites = category("invites", async (guild) => {
		if (!botCan(guild, PermissionsBitField.Flags.ManageGuild)) {
			console.log(`Skipping invites for ${guild.name} (missing ManageGuild)`);
			return false;
		}
		const invites = await withRetry("invites.fetch", () =>
			guild.invites.fetch(),
		);
		// Seeds the invite-use cache guildMemberAdd reads to attribute joins.
		client.invites.set(
			guild.id,
			new Collection(invites.map((invite) => [invite.code, invite.uses])),
		);
		await syncData({
			dbCollection: inviteData,
			guildId: guild.id,
			dbKey: "Invite",
			liveCache: invites,
			createNewData: inviteDoc,
		});
	});

	client.syncGuildMembers = category("members", async (guild) => {
		await syncData({
			dbCollection: memberData,
			guildId: guild.id,
			dbKey: "User",
			liveCache: await withRetry("members.fetch", () => guild.members.fetch()),
			// Members who left are flagged, not deleted, to preserve history.
			softDelete: {
				update: { Left: true, LeftAt: new Date() },
				isDeleted: (doc) => doc.Left,
			},
			createNewData: memberDoc,
		});
	});

	client.syncGuildRoles = category("roles", async (guild) => {
		await syncData({
			dbCollection: roleData,
			guildId: guild.id,
			dbKey: "Role",
			liveCache: await withRetry("roles.fetch", () => guild.roles.fetch()),
			createNewData: roleDoc,
		});
	});

	client.syncGuildStickers = category("stickers", async (guild) => {
		await syncData({
			dbCollection: stickerData,
			guildId: guild.id,
			dbKey: "Sticker",
			liveCache: await withRetry("stickers.fetch", () =>
				guild.stickers.fetch(),
			),
			createNewData: stickerDoc,
		});
	});

	client.syncGuildThreads = category("threads", async (guild) => {
		const threadMap = new Map();

		const active = await withRetry("threads.fetchActive", () =>
			guild.channels.fetchActiveThreads(),
		);
		for (const [id, thread] of active.threads) threadMap.set(id, thread);

		// fetchArchived returns at most 100 per call, so follow `hasMore` to avoid
		// pruning valid older threads. Capped to stay clear of runaway loops.
		const fetchArchived = async (parent, type) => {
			let before;
			for (let page = 0; page < 20; page += 1) {
				let fetched;
				try {
					fetched = await withRetry(`threads.fetchArchived(${type})`, () =>
						parent.threads.fetchArchived({ type, before, limit: 100 }),
					);
				} catch {
					return; // missing perms / unsupported channel type
				}
				if (!fetched?.threads?.size) return;
				for (const [id, thread] of fetched.threads) threadMap.set(id, thread);
				if (!fetched.hasMore) return;
				before = fetched.threads.last();
			}
		};

		// Pre-check perms per channel so we don't fire calls that 403,
		// those count toward Discord's invalid-request limit.
		const me = guild.members.me;
		const parents = guild.channels.cache.filter(
			(channel) => typeof channel.threads?.fetchArchived === "function",
		);
		for (const [, parent] of parents) {
			const perms = me ? parent.permissionsFor(me) : null;
			if (
				!perms?.has(PermissionsBitField.Flags.ViewChannel) ||
				!perms.has(PermissionsBitField.Flags.ReadMessageHistory)
			) {
				continue;
			}
			await fetchArchived(parent, "public");
			if (perms.has(PermissionsBitField.Flags.ManageThreads)) {
				await fetchArchived(parent, "private");
			}
		}

		await syncData({
			dbCollection: threadData,
			guildId: guild.id,
			dbKey: "Thread",
			liveCache: threadMap,
			createNewData: threadDoc,
		});
	});

	client.syncGuildData = async (guild) => {
		// allSettled so one perm-gated category failing doesn't abort the rest.
		const tasks = {
			guild: client.syncGuild(guild),
			members: client.syncGuildMembers(guild),
			automod: client.syncGuildAutomodRules(guild),
			bans: client.syncGuildBans(guild),
			channels: client.syncGuildChannels(guild),
			emojis: client.syncGuildEmojis(guild),
			invites: client.syncGuildInvites(guild),
			roles: client.syncGuildRoles(guild),
			stickers: client.syncGuildStickers(guild),
			threads: client.syncGuildThreads(guild),
		};
		const labels = Object.keys(tasks);
		const results = await Promise.allSettled(Object.values(tasks));
		const failed = results
			.map((r, i) => (r.status === "rejected" ? labels[i] : null))
			.filter(Boolean);

		if (failed.length) {
			console.warn(
				`Partial sync for ${guild.name} - failed: ${failed.join(", ")}`,
			);
		} else {
			console.log(`Completed full sync for guild: ${guild.name}`);
		}
	};
};
