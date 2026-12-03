const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	MessageFlags,
	AttachmentBuilder,
} = require("discord.js");
const { parseStringPromise } = require("xml2js");
const { requireAdmin } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");

// Steam serves 1000 ids per page; cap pages to avoid runaway loops.
const MAX_PAGES = 50;

function groupName(input) {
	const match = input.match(/steamcommunity\.com\/groups\/([^/?#\s]+)/i);
	return (match ? match[1] : input).trim();
}

async function fetchMemberIds(group) {
	const ids = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const res = await fetch(
			`https://steamcommunity.com/groups/${encodeURIComponent(group)}/memberslistxml/?xml=1&p=${page}`,
			{ signal: AbortSignal.timeout(15_000) },
		);
		if (!res.ok) throw new Error(`Steam responded ${res.status}`);

		const data = await parseStringPromise(await res.text());
		const list = data?.memberList;
		// xml2js wraps repeated tags in arrays: members[0].steamID64 is the id array.
		ids.push(...(list?.members?.[0]?.steamID64 ?? []));

		const totalPages = Number(list?.totalPages?.[0] ?? 1);
		if (page >= totalPages) break;
	}
	return ids;
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName("list-members")
		.setDescription(
			"[Admin] Posts a TXT file with all members of a selected Steam Group",
		)
		.setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
		.addStringOption((option) =>
			option
				.setName("group-url")
				.setDescription("The Steam Group URL, or its custom URL name")
				.setRequired(true),
		)
		.addStringOption((option) =>
			option
				.setName("file-name")
				.setDescription("The name of the TXT file")
				.setRequired(false),
		)
		.addChannelOption((option) =>
			option
				.setName("channel")
				.setDescription("The channel where to send the embed")
				.addChannelTypes(ChannelType.GuildText)
				.setRequired(false),
		),

	async execute(interaction) {
		if (!(await requireAdmin(interaction))) return;

		const channel = interaction.options.getChannel("channel");
		const group = groupName(interaction.options.getString("group-url"));
		const fileName = (
			interaction.options.getString("file-name") || "members"
		).replace(/[^a-zA-Z0-9_-]/g, "_");

		await interaction.deferReply({
			flags: channel ? MessageFlags.Ephemeral : undefined,
		});

		let memberIds;
		try {
			memberIds = await fetchMemberIds(group);
		} catch (error) {
			console.error("list-members: Steam fetch failed:", error);
			return interaction.editReply("Could not fetch the group from Steam.");
		}
		if (!memberIds.length) {
			return interaction.editReply(
				"No members found. Check the group URL or name.",
			);
		}

		const message = {
			embeds: [
				fkzEmbed()
					.setTitle(`Members of ${group}`)
					.setFooter({ text: `FKZ • ${memberIds.length} members` }),
			],
			files: [
				new AttachmentBuilder(Buffer.from(memberIds.join("\n")), {
					name: `${fileName}.txt`,
				}),
			],
		};

		if (channel) {
			await channel.send(message);
			await interaction.editReply(`The list has been posted on ${channel}.`);
		} else {
			await interaction.editReply(message);
		}
	},
};
