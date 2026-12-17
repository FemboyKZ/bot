const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
} = require("discord.js");
const { fkzEmbed, FKZ_BANNER } = require("../../utils/embeds.js");
const { postOrEdit } = require("../../utils/messages.js");
const { ephemeral } = require("../../utils/interactions.js");

// [flag, name, address] per server, by section.
const CSGO = {
	"Whitelist Servers": [
		["eu", "128t #1 Global", "eu.femboykz.com:27025"],
		["us", "128t #1 Global", "na.femboykz.com:27025"],
		["eu", "128t #2 Global", "eu.femboykz.com:27030"],
		["us", "64t AutoBH", "na.femboykz.com:27035"],
		["eu", "64t AutoBH", "eu.femboykz.com:27045"],
	],
	"Public Servers": [
		["eu", "128t #1 Global", "eu.femboykz.com:27035"],
		["us", "128t #1 Global", "na.femboykz.com:27030"],
		["eu", "128t #2 Global", "eu.femboykz.com:27040"],
	],
};

const CS2 = {
	"Whitelist Servers": [
		["eu", "KZ 1", "eu.femboykz.com:27015"],
		["eu", "KZ 2", "eu.femboykz.com:27016"],
	],
	"Public Servers": [
		["eu", "KZ 1", "eu.femboykz.com:27017"],
		["eu", "KZ 2", "eu.femboykz.com:27019"],
		["eu", "KZ 3", "eu.femboykz.com:27020"],
		["eu", "KZ 4", "eu.femboykz.com:27021"],
		["us", "KZ 1", "na.femboykz.com:27015"],
		["us", "KZ 2", "na.femboykz.com:27016"],
		["us", "KZ 3", "na.femboykz.com:27017"],
		["us", "KZ 4", "na.femboykz.com:27018"],
		["us", "KZ 5", "na.femboykz.com:27019"],
		["hk", "KZ 1", "as.femboykz.com:26532"],
		["au", "KZ 1", "au.femboykz.com:25064"],
		["br", "KZ 1", "sa.femboykz.com:25126"],
		["za", "KZ 1", "za.femboykz.com:26518"],
	],
};

// 27015 is the default port, so it isn't shown.
function serversEmbed(title, game, sections) {
	const fields = [];
	for (const [section, servers] of Object.entries(sections)) {
		fields.push({ name: section, value: "** **", inline: false });
		servers.forEach(([flag, name, address], i) => {
			fields.push({
				name: `:flag_${flag}:  **${name}**`,
				value: `[*${address.replace(/:27015$/, "")}*](<https://${game}.femboykz.com/connect.php?ip=${address}>)`,
				inline: true,
			});
			// Blank middle column: two servers per row.
			if (i % 2 === 0 && i < servers.length - 1) {
				fields.push({ name: "\u200B", value: "\u200B", inline: true });
			}
		});
	}
	return fkzEmbed({ timestamp: false })
		.setTitle(title)
		.setImage(FKZ_BANNER)
		.addFields(fields);
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName("servers-embed")
		.setDescription("[Admin] Posts the embed for the Servers channel")
		.addChannelOption((option) =>
			option
				.setName("channel")
				.setDescription("The channel where to send the embed")
				.addChannelTypes(ChannelType.GuildText)
				.setRequired(false),
		)
		.addStringOption((option) =>
			option
				.setName("message")
				.setDescription("Link or ID of the message to update with the embed")
				.setRequired(false),
		),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const message = interaction.options.getString("message");
		const channel =
			interaction.options.getChannel("channel") || interaction.channel;

		const embedCSGO = serversEmbed("**CS:GO Servers**", "csgo", CSGO);
		const embedCS2 = serversEmbed("**CS2 Servers**", "cs2", CS2);

		const { message: sent, error } = await postOrEdit(
			interaction.guild,
			channel,
			message,
			{ embeds: [embedCSGO, embedCS2] },
		);
		if (error) return ephemeral(interaction, error);
		await ephemeral(
			interaction,
			`The embeds have been ${message ? "updated" : "posted"} in ${sent.channel}.`,
		);
	},
};
