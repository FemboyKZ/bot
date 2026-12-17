# FemboyKZ Discord bot

Really shitty Discord bot with a random assortment of features.

I don't recommend running this for yourself.

You can contact me and see the bot in action on the [FKZ Discord](https://discord.gg/fkz)

## Info

This repo exists just for me to store this on cloud and manage versions and track issues.
If you wish to help with this feel free to open prs.

## usage

- run `git clone https://github.com/FemboyKZ/bot` to download the files
- run `npm install` to install dependencies
- create and fill out a `.env` file with details shown on the `.example`
- open a terminal and execute `node .` or `npm start` to start the bot

## Features

### Basic

- Databases using MongoDB
- Slash command handling
- Event handling
- Basic crash/error handling, errors forwarded to `LOGS_CHAT_ID`
- Environment checked at startup (missing/invalid variables)
- Docker healthcheck; exits for a restart after 5 minutes disconnected
- Secret variables in .env

### Auditlogs

Database(MongoDB) / Discord Embeds, enabled per server with `/audit-logs setup`

- Interactions (commands, buttons, selects)
- Automod (rules, actions, enabled/disabled)
- Bans (bans, unbans)
- Channels (creation/deletion/update, pins, webhooks)
- Messages (deletion with who deleted it, edit, bulk deletion with a .txt of the messages, reactions)
- Emojis (creation/deletion/update)
- Stickers (creation/deletion/update)
- Users (update name/nickname/avatar)
- Members (join with account age, leave with roles and time in server, nickname/roles, timeouts, boosts)
- Server (settings updates)
- Scheduled events and stage instances
- Invites (creation/deletion, uses)
- Roles (creation/deletion/update)
- Threads (creation/deletion, update)

### Some moderation tools

- Anti-Link (setup/disable)
- Anti-Ghostping (setup/disable)
- Ban/Unban, Kick, Mute/Unmute (usable with Ban/Kick/Moderate Members, not only Administrator)
- Mute with a duration (Discord timeout), or indefinitely with a mute role
- Polls (native Discord polls)
- Ticket system (openers can close their ticket, transcript posted to the audit logs)
- Set bot status

### Roles

- Reaction-roles (add/remove/list, by message link or ID)
- Auto-roles (add/remove/list); rejoining members get their previous roles back
- Role-all
- Role-missing (backfill reaction-roles)

### Embeds

- Create and send embed
- Edit sent embeds
- User avatar embed
- Bot-info embed
- Server-info embed
- FKZ Specific embeds (roles, info, welcome, etc)

### CS2/CS:GO Managment

- Server status for anyone (players, map)
- Dathost API (restart, start, stop)
- Remote LinuxGSM or Docker servers over SSH (start, stop, restart)

### Misc / FKZ Specific

- Log bot joining/leaving guilds
- Whitelist system (setup/disable, requests, status check, responses, role given on accept)
- Unban system (setup/disable, requests; a new request replaces an accepted one)
- Report/suggestion form (setup/disable)
- Requesters get a DM when reviewed; `/request-reset` lets someone request again
- Console logs in `logs/`, kept for `LOG_RETENTION_DAYS` (default 30)
