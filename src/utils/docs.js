const {
	AutoModerationActionType,
	AutoModerationRuleKeywordPresetType,
	AutoModerationRuleTriggerType,
} = require("discord.js");

// Live discord.js object -> schemas/events document. The startup sync and the
// gateway events both write through these so records keep one shape.

const guildDoc = (guild) => ({
	Guild: guild.id,
	Name: guild.name,
	User: guild.ownerId,
	Created: guild.createdAt,
	Icon: guild.iconURL() ?? null,
	Banner: guild.bannerURL() ?? null,
	Vanity: guild.vanityURLCode ?? null,
	Channels: guild.channels.cache.map((channel) => channel.id),
	Emojis: guild.emojis.cache.map((emoji) => emoji.id),
	Stickers: guild.stickers.cache.map((sticker) => sticker.id),
	Roles: guild.roles.cache.map((role) => role.id),
	Members: guild.members.cache.map((member) => member.id),
});

const channelDoc = (channel) => ({
	Guild: channel.guild.id,
	Channel: channel.id,
	Name: channel.name,
	Type: channel.type,
	Created: channel.createdAt,
	Parent: channel.parentId ?? null,
	Topic: channel.topic ?? null,
});

// author needs ManageGuildExpressions or fetchAuthor; omitted so a stored one stays.
const emojiDoc = (emoji) => ({
	Guild: emoji.guild.id,
	Emoji: emoji.id,
	Name: emoji.name,
	...(emoji.author && { User: emoji.author.id }),
	Animated: emoji.animated,
	Created: emoji.createdAt,
	Image: emoji.imageURL({ size: 128 }),
});

const inviteDoc = (invite) => ({
	Guild: invite.guild.id,
	Invite: invite.code,
	User: invite.inviter?.id ?? invite.inviterId ?? null,
	Created: invite.createdAt,
	Uses: invite.uses,
	MaxUses: invite.maxUses,
	Permanent: invite.maxAge === 0,
	Expires: invite.expiresAt ?? null,
});

// Banner is left out: member/user fetches don't include it, so only the
// UserUpdate event (which has it) writes that field.
const memberDoc = (member) => ({
	Guild: member.guild.id,
	User: member.id,
	Name: member.user.username,
	Nickname: member.nickname ?? null,
	Displayname: member.displayName,
	Avatar: member.user.displayAvatarURL({ size: 128 }),
	Roles: member.roles.cache.map((role) => role.id),
	Joined: member.joinedAt,
	Created: member.user.createdAt,
	Left: false,
	LeftAt: null,
});

const roleDoc = (role) => ({
	Guild: role.guild.id,
	Role: role.id,
	Name: role.name,
	Color: role.hexColor,
	Hoist: role.hoist,
	Mentionable: role.mentionable,
	Permissions: role.permissions.toArray(),
	Position: role.position,
	Created: role.createdAt,
});

const stickerDoc = (sticker) => ({
	Guild: sticker.guildId,
	Sticker: sticker.id,
	Name: sticker.name,
	Description: sticker.description ?? null,
	Tags: sticker.tags ? [sticker.tags] : [],
	Available: sticker.available,
	Created: sticker.createdAt,
});

const threadDoc = (thread) => ({
	Guild: thread.guild.id,
	Thread: thread.id,
	Name: thread.name,
	Type: thread.type,
	Created: thread.createdAt,
	User: thread.ownerId ?? null,
	Locked: thread.locked,
	Archived: thread.archived,
	Auto: thread.autoArchiveDuration ?? null,
	Parent: thread.parentId ?? null,
});

const automodRuleDoc = (rule) => {
	const meta = rule.triggerMetadata ?? {};
	return {
		Guild: rule.guild.id,
		Rule: rule.id,
		User: rule.creatorId,
		Name: rule.name,
		Created: rule.createdAt,
		Enabled: rule.enabled,
		Triggers: [
			{
				Type: AutoModerationRuleTriggerType[rule.triggerType] ?? "Unknown",
				Keywords: meta.keywordFilter ?? [],
				RegexPatterns: meta.regexPatterns ?? [],
				Presets: (meta.presets ?? []).map(
					(preset) => AutoModerationRuleKeywordPresetType[preset] ?? preset,
				),
				MentionLimit: meta.mentionTotalLimit ?? null,
			},
		],
		Actions: rule.actions.map((action) => ({
			Type: AutoModerationActionType[action.type] ?? String(action.type),
			Metadata: action.metadata ?? {},
		})),
	};
};

module.exports = {
	automodRuleDoc,
	channelDoc,
	emojiDoc,
	guildDoc,
	inviteDoc,
	memberDoc,
	roleDoc,
	stickerDoc,
	threadDoc,
};
