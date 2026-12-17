const { ChannelType } = require("discord.js");
const { fkzEmbed } = require("./embeds.js");
const { automodRuleDoc } = require("./docs.js");

// Audit embeds shared by an event's create/delete (or add/remove) handlers.

function channelEmbed(title, channel) {
	return fkzEmbed({ id: channel.id })
		.setTitle(title)
		.addFields(
			{ name: "Name", value: channel.name, inline: false },
			{ name: "Type", value: ChannelType[channel.type], inline: false },
			{
				name: "Topic",
				value: channel.topic?.slice(0, 1024) || "None",
				inline: false,
			},
			{
				name: "Category",
				value: channel.parent?.name ?? "None",
				inline: false,
			},
		);
}

function emojiEmbed(title, emoji, authorId) {
	return fkzEmbed({ id: emoji.id })
		.setTitle(title)
		.setImage(emoji.imageURL({ size: 128 }))
		.addFields(
			{ name: "Name", value: emoji.name, inline: false },
			{
				name: "Author",
				value: authorId ? `<@${authorId}>` : "Unknown",
				inline: false,
			},
			{
				name: "Animated?",
				value: emoji.animated ? "Yes" : "No",
				inline: false,
			},
		);
}

function stageEmbed(title, stage) {
	return fkzEmbed({ id: stage.id })
		.setTitle(title)
		.addFields(
			{
				name: "Topic",
				value: (stage.topic || "None").slice(0, 1024),
				inline: false,
			},
			{
				name: "Channel",
				value: stage.channelId ? `<#${stage.channelId}>` : "Unknown",
				inline: false,
			},
		);
}

function automodRuleEmbed(title, rule) {
	const doc = automodRuleDoc(rule);
	return fkzEmbed({ id: rule.id })
		.setTitle(title)
		.addFields(
			{ name: "Creator", value: `<@${rule.creatorId}>`, inline: false },
			{ name: "Name", value: rule.name, inline: false },
			{ name: "Trigger", value: doc.Triggers[0].Type, inline: false },
			{
				name: "Actions",
				value: doc.Actions.map((a) => a.Type).join(", ") || "None",
				inline: false,
			},
		);
}

function scheduledEventEmbed(title, event) {
	const embed = fkzEmbed({ id: event.id })
		.setTitle(title)
		.addFields(
			{ name: "Name", value: event.name || "Unknown", inline: false },
			{
				name: "Creator",
				value: event.creatorId ? `<@${event.creatorId}>` : "Unknown",
				inline: true,
			},
			{
				name: "Starts",
				value: event.scheduledStartTimestamp
					? `<t:${Math.floor(event.scheduledStartTimestamp / 1000)}:F>`
					: "Unknown",
				inline: true,
			},
			{
				name: "Location",
				value: event.channelId
					? `<#${event.channelId}>`
					: event.entityMetadata?.location || "External",
				inline: false,
			},
		);
	if (event.description) {
		embed.addFields({
			name: "Description",
			value: event.description.slice(0, 1024),
			inline: false,
		});
	}
	return embed;
}

// A partial user has no username; the mention still renders it.
function scheduledEventUserEmbed(title, event, user) {
	return fkzEmbed({ id: event.id })
		.setTitle(title)
		.addFields(
			{
				name: "User",
				value: user.username
					? `<@${user.id}> - \`${user.username}\``
					: `<@${user.id}>`,
				inline: false,
			},
			{ name: "Event", value: event.name || "Unknown", inline: false },
		);
}

module.exports = {
	channelEmbed,
	emojiEmbed,
	stageEmbed,
	automodRuleEmbed,
	scheduledEventEmbed,
	scheduledEventUserEmbed,
};
