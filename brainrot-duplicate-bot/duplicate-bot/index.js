require("dotenv").config();

const crypto = require("node:crypto");
const express = require("express");
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  Events,
} = require("discord.js");
const store = require("./store");

const {
  DISCORD_TOKEN,
  REPORT_CHANNEL_ID,
  INGEST_SECRET,
  PORT = 3000,
} = process.env;

// ---------- validation ----------

function str(value, max) {
  return typeof value === "string" && value.length > 0 && value.length <= max
    ? value
    : null;
}

function parseReport(body) {
  if (!body || typeof body !== "object") return null;

  const username = str(body.username, 50);
  const userId = String(body.userId ?? "");
  const brainrot = str(body.brainrot, 100);
  const uuid = str(body.uuid, 64);
  if (!username || !/^\d{1,20}$/.test(userId) || !brainrot || !uuid) return null;

  const rarity = str(body.rarity, 50) ?? "Unknown";
  const mutation = str(body.mutation, 50) ?? "None";
  const slot = Number.isInteger(body.slot) ? body.slot : null;
  const traits = Array.isArray(body.traits)
    ? body.traits.filter((t) => typeof t === "string").slice(0, 20)
    : [];

  return {
    username,
    userId,
    brainrot,
    rarity,
    mutation,
    traits,
    uuid,
    slot,
    removedAt: new Date().toISOString(),
  };
}

function traitsText(traits) {
  return traits.length ? traits.join(", ") : "None";
}

function buildEmbed(r) {
  return new EmbedBuilder()
    .setTitle("Duplicate brainrot removed")
    .setColor(0xff5555)
    .addFields(
      { name: "Username", value: r.username, inline: true },
      { name: "User ID", value: r.userId, inline: true },
      { name: "Brainrot", value: r.brainrot, inline: true },
      { name: "Rarity", value: r.rarity, inline: true },
      { name: "Mutation", value: r.mutation, inline: true },
      { name: "Podium Slot", value: r.slot === null ? "Unknown" : String(r.slot), inline: true },
      { name: "Abilities / Traits", value: traitsText(r.traits) },
      { name: "Brainrot ID (UUID)", value: r.uuid }
    )
    .setTimestamp(new Date(r.removedAt));
}

// ---------- Discord client ----------

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (c) => {
  console.log(`Logged in as ${c.user.tag}`);
});

async function postReport(record) {
  if (!REPORT_CHANNEL_ID) return;
  try {
    const channel = await client.channels.fetch(REPORT_CHANNEL_ID);
    if (channel && channel.isTextBased()) {
      await channel.send({ embeds: [buildEmbed(record)] });
    }
  } catch (err) {
    console.error("Failed to post report:", err.message);
  }
}

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === "dupes") {
      const limit = interaction.options.getInteger("limit") ?? 10;
      const items = store.latest(limit);
      if (items.length === 0) {
        return interaction.reply({ content: "No removed duplicates recorded yet.", ephemeral: true });
      }
      const embeds = items.slice(0, 10).map(buildEmbed);
      return interaction.reply({ embeds, ephemeral: true });
    }

    if (interaction.commandName === "lookup") {
      const uuid = interaction.options.getString("uuid", true).trim();
      const items = store.findByUUID(uuid);
      if (items.length === 0) {
        return interaction.reply({ content: `No record found for UUID \`${uuid}\`.`, ephemeral: true });
      }
      return interaction.reply({ embeds: items.slice(0, 10).map(buildEmbed), ephemeral: true });
    }

    if (interaction.commandName === "player") {
      const userId = interaction.options.getString("userid", true).trim();
      if (!/^\d{1,20}$/.test(userId)) {
        return interaction.reply({ content: "User ID must be digits only.", ephemeral: true });
      }
      const items = store.findByUser(userId);
      if (items.length === 0) {
        return interaction.reply({ content: `No removed duplicates recorded for user \`${userId}\`.`, ephemeral: true });
      }
      return interaction.reply({ embeds: items.slice(0, 10).map(buildEmbed), ephemeral: true });
    }
  } catch (err) {
    console.error("Command error:", err);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: "Something went wrong.", ephemeral: true }).catch(() => {});
    }
  }
});

// ---------- ingest endpoint for the Roblox game ----------

const app = express();
app.use(express.json({ limit: "50kb" }));

function secretMatches(provided) {
  if (!INGEST_SECRET || typeof provided !== "string") return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(INGEST_SECRET);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post("/duplicate", async (req, res) => {
  if (!secretMatches(req.get("x-secret"))) {
    return res.status(401).json({ ok: false, error: "unauthorized" });
  }

  const record = parseReport(req.body);
  if (!record) {
    return res.status(400).json({ ok: false, error: "invalid body" });
  }

  store.add(record);
  await postReport(record);
  return res.json({ ok: true });
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Ingest endpoint listening on port ${PORT}`);
});

if (!DISCORD_TOKEN) {
  console.warn("DISCORD_TOKEN is not set. Ingest runs, but Discord features are off.");
} else {
  client.login(DISCORD_TOKEN).catch((err) => {
    console.error("Discord login failed:", err.message);
  });
}

module.exports = { parseReport, buildEmbed };
