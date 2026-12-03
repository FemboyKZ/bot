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
- Basic crash/error handling
- Secret variables in .env

### Auditlogs

Database(MongoDB) / Discord Embeds, enabled per server with `/audit-logs setup`

- Interactions (commands, buttons, selects)
- Automod (rules, actions, enabled/disabled)
- Bans (bans, unbans)
- Channels (creation/deletion/update, pins, webhooks)
- Messages (deletion/edit, reactions)
- Emojis (creation/deletion/update)
- Stickers (creation/deletion/update)
- Users (update name/nickname/avatar/banner)
- Members (join/leave, nickname/roles)
- Server (settings updates)
- Scheduled events and stage instances
- Invites (creation/deletion, uses)
- Roles (creation/deletion/update)
- Threads (creation/deletion, update)

### Some moderation tools

- Anti-Link (setup/disable)
- Anti-Ghostping (setup/disable)
- Ban/Unban
- Kick
- Mute/Unmute (mute role)
- Polls
- Ticket system
- Set bot status

### Roles

- Reaction-roles (add/remove)
- Auto-roles (add/remove/list)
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

- Dathost API (restart, start, stop)
- Remote LinuxGSM or Docker servers over SSH (start, stop, restart)

### Misc / FKZ Specific

- Log bot joing/leaving guilds
- Whitelist system (setup/disable, requests, status check, responses)
- Unban system (setup/disable, requests)
- Command for fetching members of a Steam Group and writing it in a TXT file
