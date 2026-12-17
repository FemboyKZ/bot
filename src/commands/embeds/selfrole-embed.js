const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	MessageFlags,
} = require("discord.js");
const { fkzEmbed, FKZ_BANNER } = require("../../utils/embeds.js");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("selfrole-embed")
		.setDescription("[Admin] Posts the embeds for the Self-Role channel")
		.addChannelOption((option) =>
			option
				.setName("channel")
				.setDescription("The channel where to send the embed")
				.addChannelTypes(ChannelType.GuildText)
				.setRequired(true),
		),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const channel = interaction.options.getChannel("channel");
		// Five sends can outlast the 3s reply window.
		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		const embedBanner = fkzEmbed({ timestamp: false })
			.setTitle("**FKZ Self-Roles**")
			.setImage(
				"https://files.femboykz.com/web/images/selfroles-banner.png?raw=1",
			);

		const embedInfo = fkzEmbed({ timestamp: false })
			.setDescription(
				"> FemboyKZ has a lot of roles to choose from to customize your experience on the server.\n> **Choose your own by reacting to the messages below**:",
			)
			.setImage(FKZ_BANNER);

		const embedPing = fkzEmbed({ timestamp: false })
			.setTitle("**Ping Roles**")
			.setImage(FKZ_BANNER)
			.setDescription(
				"> These Roles are for if you want to get pinged for events, news or more. <#858419058172887074>",
			)
			.addFields([
				{
					name: "** **",
					value:
						":speaking_head:  ~  Announcements\n:mailbox_with_mail:  ~  Polls\n:globe_with_meridians:  ~  Events",
				},
			]);
		const embedRegion = fkzEmbed({ timestamp: false })
			.setTitle("**Region Roles**")
			.setImage(FKZ_BANNER)
			.setDescription(
				"> Roles for showing off your current region.\n> The amounts on these will help us choose server locations!",
			)
			.addFields([
				{
					name: "** **",
					value:
						":flag_eu:  ~  Europe\n:flag_us:  ~  North America\n:flag_br:  ~  South America\n:flag_za:  ~  Africa\n:flag_hk:  ~  Asia\n:flag_au:  ~  Oceania",
				},
			]);
		const embedGame = fkzEmbed({ timestamp: false })
			.setTitle("**Game Roles**")
			.setImage(FKZ_BANNER)
			.setDescription(
				"> Roles for showing off what games you play, and to get pinged for anything related to them.",
			)
			.addFields([
				{
					name: "** **",
					value:
						"<:whitelist:1147535788960141412>  ~  CS:GO\n<:RatNerdd:1179769834339311626>  ~  CS2\n<:fucker:1147535249312583701>  ~  Apex Legends\n<:raf:1179772433197178900>  ~  Osu!\n:saluting_face:  ~  Minecraft",
				},
			]);
		const embedInterest = fkzEmbed({ timestamp: false })
			.setTitle("**Interest Roles**")
			.setImage(FKZ_BANNER)
			.setDescription("> Roles for showing off your interests.")
			.addFields([
				{
					name: "** **",
					value:
						"<:cheesd2meetu:1172228027292340234>  ~  Weeb (Anime / Manga)\n<:RAT:986814917183172628>  ~  Music\n<:picljuus:1147537598466764880>  ~  Coding\n:art:  ~  Art",
				},
			]);

		// Separate messages, so each group gets its own reactions.
		for (const embeds of [
			[embedBanner, embedInfo],
			[embedPing],
			[embedRegion],
			[embedGame],
			[embedInterest],
		]) {
			await channel.send({ embeds });
		}
		await interaction.editReply(`The embeds have been posted on ${channel}.`);
	},
};
