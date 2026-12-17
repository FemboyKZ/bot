const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	StringSelectMenuBuilder,
	ModalBuilder,
	TextInputBuilder,
	TextInputStyle,
	MessageFlags,
	AttachmentBuilder,
	OverwriteType,
} = require("discord.js");
const { requireAdmin } = require("../../utils/permissions.js");
const { getAuditChannel, sendAudit } = require("../../utils/auditChannel.js");
const { transcript } = require("../../utils/messageLog.js");
const {
	fkzEmbed,
	fetchBotMessage,
	FKZ_BANNER,
	DEVELOPER_ID,
} = require("../../utils/embeds.js");
const schema = require("../../schemas/baseSystem.js");
const { getSystem, invalidateSystem } = require("../../utils/systemConfig.js");
// Ticket channels are named ticket-<opener id>.
const TICKET_PREFIX = "ticket-";
const MAX_TRANSCRIPT_PAGES = 50;

async function fetchAllMessages(channel) {
	const messages = [];
	let before;
	for (let page = 0; page < MAX_TRANSCRIPT_PAGES; page += 1) {
		const batch = await channel.messages.fetch({ limit: 100, before });
		messages.push(...batch.values());
		if (batch.size < 100) break;
		before = batch.lastKey();
	}
	return messages;
}

const TOPICS = [
	{ label: "CS:GO / CS2 Server Issues", value: "Subject: Server Issues" },
	{
		label: "Indepth Report / Suggestion",
		value: "Subject: Report / Suggestion",
	},
	{ label: "Other (Redeem Perks)", value: "Subject: Other" },
];

function infoMessage(guildName) {
	const embed = (title) =>
		fkzEmbed({ timestamp: false }).setTitle(title).setImage(FKZ_BANNER);

	const embeds = [
		embed("**FKZ Whitelist**")
			.setDescription(
				"**What is the whitelist and how to get whitelisted?**\nThe whitelist is a list of people that can join *our* private servers.",
			)
			.addFields(
				{
					name: "Why are some servers Whitelist only?",
					value:
						"The whitelist exists to let our members play in peace without having to deal with random people bothering them.",
				},
				{
					name: "Who can get Whitelisted and how?",
					value:
						"To get Whitelisted, you have to be someone I or someone else on the whitelist knows well, such as a friend or acquaintance.\n \nYou can request to join the Whitelist by using the command `/whitelist-request` in any of this servers channels.\nYou can also request to join the Steam group: **<https://steamcommunity.com/groups/FemWL>**",
				},
			),
		embed("**FKZ Bans/Un-Bans**")
			.setDescription(
				"If you were banned from one of the servers, you can request for an unban by using the command `/unban-request` in any of this servers channels.",
			)
			.addFields({
				name: "**Please do *not* spam about your ban on any of the chats here.**",
				value: `If you haven't received a response to your request *within a few days*, feel free to remind me (<@${DEVELOPER_ID}>) via direct message or by pinging me to check the requests.`,
			}),
		embed("**FKZ VIP / Donations**")
			.setDescription(
				"By choosing to **Donate** to the server you may be able to get VIP perks on the servers and here on Discord",
			)
			.addFields({
				name: "**How to buy VIP & VIP+**",
				value:
					"If you wish to purchase VIP or VIP+, you can do so here:\n**[FemboyKZ.com/shop](<https://femboykz.com/shop>)**\nAll the needed info can be found there.",
			}),
		embed("FKZ Support")
			.addFields(
				{
					name: "Docs / Guides",
					value:
						"Check out our **[Docs](https://docs.femboykz.com/)** for more info on how to use the servers.",
				},
				{
					name: "Reports / Suggestions",
					value:
						"If you have anything to report or something to suggest as improvement, feel free to do so by using the command `/report-or-suggest` in any of this servers channels.\nIf you have something that doesn't fit the form of this command, or needs direct contact with staff, please open a ticket",
				},
				{
					name: "Support / Help",
					value:
						"If you have issues with the servers or anything else, please open a ticket below.\nPlease do not open tickets for asking for whitelist or other pointless reasons.",
				},
			)
			.setFooter({ text: `${guildName} INFO` })
			.setTimestamp(),
	];

	const menu = new ActionRowBuilder().addComponents(
		new StringSelectMenuBuilder()
			.setCustomId("ticket-open")
			.setMaxValues(1)
			.setPlaceholder("Select a topic for the ticket")
			.addOptions(TOPICS),
	);

	return { embeds, components: [menu] };
}

// The chosen topic rides along in the modal's customId ("ticket-modal:<value>").
function ticketModal(topic) {
	const input = (id, label, placeholder, style, maxLength) =>
		new ActionRowBuilder().addComponents(
			new TextInputBuilder()
				.setCustomId(id)
				.setRequired(true)
				.setLabel(label)
				.setPlaceholder(placeholder)
				.setStyle(style)
				.setMaxLength(maxLength),
		);

	return new ModalBuilder()
		.setTitle("Provide us with more information")
		.setCustomId(`ticket-modal:${topic}`)
		.addComponents(
			input(
				"topicTicket",
				"What is the topic of your ticket?",
				"Server connection issue? Server crashed. Etc.",
				TextInputStyle.Short,
				200,
			),
			input(
				"infoTicket",
				"Specify the issue, in detail.",
				"Error messages? What happened? What have you tried already to fix it? Etc.",
				TextInputStyle.Paragraph,
				500,
			),
			input(
				"additionalTicket",
				"Anything to add? Links/Clips/Screenshots/etc.",
				"Links to Clips/Screenshots. Server IP/Name.",
				TextInputStyle.Paragraph,
				500,
			),
		);
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName("ticket-system")
		.setDescription("[Admin] Setup the tickets message and system")
		.addSubcommand((subcommand) =>
			subcommand
				.setName("setup")
				.setDescription("[Admin] Setup the tickets message and system")
				.addChannelOption((option) =>
					option
						.setName("channel")
						.setDescription("The channel for the tickets info message")
						.addChannelTypes(ChannelType.GuildText)
						.setRequired(true),
				)
				.addChannelOption((option) =>
					option
						.setName("category")
						.setDescription("The category for the tickets to be sent in")
						.addChannelTypes(ChannelType.GuildCategory)
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName("update")
				.setDescription("[Admin] Update the tickets system")
				.addChannelOption((option) =>
					option
						.setName("channel")
						.setDescription("The channel of the tickets info message")
						.addChannelTypes(ChannelType.GuildText)
						.setRequired(false),
				)
				.addChannelOption((option) =>
					option
						.setName("category")
						.setDescription("The category for the tickets to be sent in")
						.addChannelTypes(ChannelType.GuildCategory)
						.setRequired(false),
				)
				.addStringOption((option) =>
					option
						.setName("message")
						.setDescription(
							"Link or ID of the message to update with the embeds",
						)
						.setRequired(false),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName("disable")
				.setDescription("[Admin] Disable the tickets system"),
		),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const { guild, options } = interaction;
		// The record's Channel holds the ticket category.
		const filter = { Guild: guild.id, ID: "tickets" };
		const data = await getSystem(guild.id, "tickets");
		const channel = options.getChannel("channel") ?? interaction.channel;
		const category = options.getChannel("category");
		const message = options.getString("message");

		const embedReply = fkzEmbed()
			.setTitle("FKZ Ticket system setup")
			.setImage(FKZ_BANNER);
		const reply = () =>
			interaction.reply({
				embeds: [embedReply],
				flags: MessageFlags.Ephemeral,
			});

		switch (options.getSubcommand()) {
			case "setup": {
				if (data) {
					embedReply.setDescription("Tickets have already been setup");
					return reply();
				}
				// Post first: a failed post must not leave a stuck "already setup".
				await channel.send(infoMessage(guild.name));
				await schema.create({ ...filter, Channel: category.id });
				invalidateSystem(guild.id, "tickets");
				embedReply.setDescription(
					`Your tickets system has been set up in ${channel}.`,
				);
				return reply();
			}

			case "update": {
				if (!data) {
					embedReply.setDescription("Tickets have not been setup yet.");
					return reply();
				}
				if (!message && !category) {
					embedReply.setDescription(
						"Please specify a message or category to update.",
					);
					return reply();
				}

				if (message) {
					const { message: target, error } = await fetchBotMessage(
						guild,
						channel,
						message,
					);
					if (error) {
						embedReply.setDescription(error);
						return reply();
					}
					await target.edit(infoMessage(guild.name));
					embedReply.addFields({
						name: "Embeds - Success!",
						value: `Your tickets system embeds have been updated in ${target.channel}.`,
					});
				}
				if (category) {
					await schema.updateOne(filter, { Channel: category.id });
					invalidateSystem(guild.id, "tickets");
					embedReply.addFields({
						name: "Category - Success!",
						value: "Your tickets system category has been updated.",
					});
				}
				return reply();
			}

			case "disable": {
				const { deletedCount } = await schema.deleteOne(filter);
				invalidateSystem(guild.id, "tickets");
				return interaction.reply({
					content: deletedCount
						? "The tickets system has been disabled."
						: "The tickets system is already disabled.",
					flags: MessageFlags.Ephemeral,
				});
			}
		}
	},

	components: {
		async "ticket-open"(interaction) {
			await interaction.showModal(ticketModal(interaction.values[0]));
		},

		async "ticket-modal"(interaction) {
			const { guild, user } = interaction;
			const data = await getSystem(guild.id, "tickets");
			if (!data?.Channel) {
				return interaction.reply({
					content: "Tickets are currently disabled, please try again later.",
					flags: MessageFlags.Ephemeral,
				});
			}

			const existing = guild.channels.cache.find(
				(c) => c.name === `${TICKET_PREFIX}${user.id}`,
			);
			if (existing) {
				return interaction.reply({
					content: `You already have an open ticket - ${existing}`,
					flags: MessageFlags.Ephemeral,
				});
			}

			const topic = interaction.customId.split(":").slice(1).join(":");
			const value = (id) => interaction.fields.getTextInputValue(id);

			// Set all overwrites atomically at creation
			const category = guild.channels.cache.get(data.Channel);
			const channel = await guild.channels.create({
				name: `${TICKET_PREFIX}${user.id}`,
				type: ChannelType.GuildText,
				parent: data.Channel,
				permissionOverwrites: [
					...(category?.permissionOverwrites.cache.values() ?? []),
					{
						id: user.id,
						type: OverwriteType.Member,
						allow: [
							PermissionFlagsBits.ViewChannel,
							PermissionFlagsBits.SendMessages,
						],
					},
				],
			});

			await channel.send({
				embeds: [
					fkzEmbed()
						.setTitle(`${user.username}'s Ticket`)
						.setDescription(
							"Thank you for opening a ticket. Please wait while the staff reviews your information. We will respond to you shortly.",
						)
						.addFields(
							{ name: "Subject", value: topic || "Unknown" },
							{ name: "Topic", value: value("topicTicket") },
							{ name: "Info", value: value("infoTicket") },
							{ name: "Additional Info", value: value("additionalTicket") },
						)
						.setFooter({ text: `${guild.name} Tickets` })
						.setImage(FKZ_BANNER),
				],
				components: [
					new ActionRowBuilder().addComponents(
						new ButtonBuilder()
							.setCustomId("ticket-close")
							.setLabel("Close ticket")
							.setStyle(ButtonStyle.Danger),
					),
				],
			});

			await interaction.reply({
				content: `You have opened a ticket: ${channel}`,
				flags: MessageFlags.Ephemeral,
			});
		},

		async "ticket-close"(interaction, client) {
			const { channel, guild, user } = interaction;
			const openerId = channel.name.slice(TICKET_PREFIX.length);
			if (openerId !== user.id && !(await requireAdmin(interaction))) return;

			await interaction.reply({
				content: "Closing ticket...",
				flags: MessageFlags.Ephemeral,
			});

			const auditChannel = await getAuditChannel(guild, client);
			if (auditChannel) {
				const text = transcript(await fetchAllMessages(channel));
				await sendAudit(auditChannel, {
					embeds: [
						fkzEmbed()
							.setTitle("Ticket Closed")
							.addFields(
								{ name: "Ticket", value: channel.name, inline: true },
								{ name: "Opened By", value: `<@${openerId}>`, inline: true },
								{ name: "Closed By", value: `${user}`, inline: true },
							),
					],
					files: [
						new AttachmentBuilder(Buffer.from(text || "(empty)"), {
							name: `${channel.name}.txt`,
						}),
					],
				});
			}

			await channel.delete();
		},
	},
};
