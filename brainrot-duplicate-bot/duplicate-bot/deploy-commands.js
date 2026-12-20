require("dotenv").config();

const { REST, Routes, SlashCommandBuilder } = require("discord.js");

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error("Set DISCORD_TOKEN and CLIENT_ID in .env first.");
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder()
    .setName("dupes")
    .setDescription("Show the most recent removed duplicate brainrots")
    .addIntegerOption((o) =>
      o.setName("limit").setDescription("How many to show (1-10)").setMinValue(1).setMaxValue(10)
    ),
  new SlashCommandBuilder()
    .setName("lookup")
    .setDescription("Look up a removed duplicate by brainrot UUID")
    .addStringOption((o) => o.setName("uuid").setDescription("Brainrot UUID").setRequired(true)),
  new SlashCommandBuilder()
    .setName("player")
    .setDescription("Show removed duplicates for a Roblox user ID")
    .addStringOption((o) => o.setName("userid").setDescription("Roblox user ID").setRequired(true)),
].map((c) => c.toJSON());

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);

(async () => {
  try {
    const route = GUILD_ID
      ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
      : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`Registered ${commands.length} commands (${GUILD_ID ? "guild" : "global"}).`);
  } catch (err) {
    console.error("Failed to register commands:", err);
    process.exit(1);
  }
})();
