const {
	SlashCommandBuilder,
	PermissionFlagsBits,
	MessageFlags,
} = require("discord.js");
const { roleProblem } = require("../../utils/permissions.js");
const { fkzEmbed } = require("../../utils/embeds.js");

const BATCH_SIZE = 10;
// Progress edits are rate limited too; don't edit after every batch.
const PROGRESS_EVERY = 100;

module.exports = {
	data: new SlashCommandBuilder()
		.setName("role-all")
		.setDescription("[Admin] Give a role to everyone in the server")
		.addRoleOption((option) =>
			option
				.setName("role")
				.setDescription("The role you want to give everyone")
				.setRequired(true),
		),
	permission: PermissionFlagsBits.Administrator,

	async execute(interaction) {
		const role = interaction.options.getRole("role");
		const problem = roleProblem(role);
		if (problem) {
			return interaction.reply({
				content: problem,
				flags: MessageFlags.Ephemeral,
			});
		}
		await interaction.deferReply();

		const members = await interaction.guild.members.fetch();
		const missing = [
			...members.filter((m) => !m.roles.cache.has(role.id)).values(),
		];

		// Large guilds can outlast the 15-minute interaction token.
		const progress = (text) =>
			interaction.editReply({ embeds: [fkzEmbed().setDescription(text)] }).then(
				() => true,
				() => false,
			);
		await progress(`Giving ${missing.length} members the ${role} role...`);

		let added = 0;
		for (let i = 0; i < missing.length; i += BATCH_SIZE) {
			const batch = missing.slice(i, i + BATCH_SIZE);
			const results = await Promise.allSettled(
				batch.map((member) => member.roles.add(role)),
			);
			added += results.filter((r) => r.status === "fulfilled").length;
			if ((i + BATCH_SIZE) % PROGRESS_EVERY === 0) {
				await progress(`${added}/${missing.length} members done...`);
			}
		}

		const done = `Done. ${added} of ${missing.length} members without the role now have ${role}.`;
		if (!(await progress(done))) {
			await interaction.channel.send({
				content: `${interaction.user}`,
				embeds: [fkzEmbed().setDescription(done)],
				allowedMentions: { users: [interaction.user.id] },
			});
		}
	},
};
