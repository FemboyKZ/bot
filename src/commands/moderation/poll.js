const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	ChannelType,
	MessageFlags,
} = require("discord.js");

// Discord's poll limits.
const MAX_ANSWERS = 10;
const MAX_HOURS = 768;

const data = new SlashCommandBuilder()
	.setName("poll")
	.setDescription("[Admin] Create a poll")
	.addStringOption((option) =>
		option
			.setName("question")
			.setDescription("What to vote on")
			.setMaxLength(300)
			.setRequired(true),
	)
	.addChannelOption((option) =>
		option
			.setName("channel")
			.setDescription("Channel to post the poll in")
			.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
			.setRequired(true),
	);

for (let i = 1; i <= MAX_ANSWERS; i += 1) {
	data.addStringOption((option) =>
		option
			.setName(`answer-${i}`)
			.setDescription(`Answer ${i}`)
			.setMaxLength(55)
			.setRequired(i <= 2),
	);
}

data
	.addIntegerOption((option) =>
		option
			.setName("hours")
			.setDescription("How long the poll runs (default 24)")
			.setMinValue(1)
			.setMaxValue(MAX_HOURS)
			.setRequired(false),
	)
	.addBooleanOption((option) =>
		option
			.setName("multiple")
			.setDescription("Allow picking more than one answer")
			.setRequired(false),
	);

module.exports = {
	data,
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const { options } = interaction;
		const channel = options.getChannel("channel");
		const answers = [];
		for (let i = 1; i <= MAX_ANSWERS; i += 1) {
			const text = options.getString(`answer-${i}`);
			if (text) answers.push({ text });
		}

		const message = await channel.send({
			poll: {
				question: { text: options.getString("question") },
				answers,
				duration: options.getInteger("hours") ?? 24,
				allowMultiselect: options.getBoolean("multiple") ?? false,
			},
		});

		await interaction.reply({
			content: `Poll created: ${message.url}`,
			flags: MessageFlags.Ephemeral,
		});
	},
};
