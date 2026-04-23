import { Client, GatewayIntentBits, EmbedBuilder, Partials } from "discord.js";
import dotenv from "dotenv";
import axios from "axios";
import mongoose from "mongoose";

dotenv.config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel], // Required for DMs in v14
});

const APP_URL = (process.env.APP_URL || "http://127.0.0.1:3000").replace(
  /\/$/,
  "",
);

// Connect to MongoDB Syndicate Cluster
const MONGO_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://shiesty:%24Skylynn8%21%21@shiesty.izjkkiy.mongodb.net/shiesty?retryWrites=true&w=majority";
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("[Bot] MongoDB Connected. Resuming operations...");
    resumeTimers();
  })
  .catch((err) => console.error("[Bot] MongoDB Connection Error:", err));

// Persistent Timer Schema
const Timer = mongoose.model(
  "Timer",
  new mongoose.Schema({
    channelId: String,
    authorId: String,
    name: String,
    expiresAt: Date,
  }),
);

// Persistent Guild Configuration (Twitch links, Log channels)
const GuildState = mongoose.model(
  "GuildState",
  new mongoose.Schema({
    guildId: { type: String, required: true, unique: true },
    twitchChannel: String,
    logChannelId: String,
    marketChannelId: String,
  }),
);

async function resumeTimers() {
  const now = new Date();
  const activeTimers = await Timer.find({ expiresAt: { $gt: now } });

  activeTimers.forEach((t) => {
    const remaining = t.expiresAt.getTime() - now.getTime();
    startTimerTimeout(
      t.channelId!,
      t.authorId!,
      t.name!,
      remaining,
      t._id.toString(),
    );
  });
  console.log(
    `[Bot] Resumed ${activeTimers.length} active timers from database.`,
  );
}

function startTimerTimeout(
  channelId: string,
  authorId: string,
  name: string,
  ms: number,
  dbId: string,
) {
  setTimeout(async () => {
    const channel = await client.channels.fetch(channelId);
    if (channel && "send" in channel) {
      (channel as any)
        .send(
          `🚨 **TACTICAL ALERT:** <@${authorId}>, timer for **${name}** has expired!`,
        )
        .catch(console.error);
    }
    await Timer.findByIdAndDelete(dbId);
  }, ms);
}

client.once("ready", () => {
  console.log(`[Bot] Logged in as ${client.user?.tag}!`);
  console.log(`[Bot] Target Uplink: ${APP_URL}`);
  console.log(`[Bot] Intelligence gathering sequence initiated via MongoDB.`);
});

const getBotItemName = (name: any) => {
  if (typeof name === "object" && name !== null)
    return name.en || name.name || "Unknown Item";
  return String(name || "Unknown Item")
    .replace(/-/g, " ")
    .replace(/_/g, " ")
    .toUpperCase();
};

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  if (message.content === "!shiesty help") {
    const helpEmbed = new EmbedBuilder()
      .setTitle("🛡️ SHiESTY COMMAND INTERRUPT")
      .setColor(0x39ff14)
      .setDescription("Tactical Discord commands for the Raider Codex.")
      .addFields(
        { name: "!ping", value: "Check orbital uplink signal strength." },
        {
          name: "!setlogs",
          value: "Set current channel for RAID NOTIFICATIONS (Offline).",
        },
        {
          name: "!setmarket",
          value:
            "Set current channel for GLOBAL MARKET ANNOUNCEMENTS (Offline).",
        },
        { name: "!market", value: "View trending high-value listings." },
        { name: "!forcesync", value: "Force an immediate telemetry refresh." },
      );
    message.reply({ embeds: [helpEmbed] }).catch(console.error);
  }

  if (message.content === "!ping") {
    const latency = Date.now() - message.createdTimestamp;
    const apiLatency = Math.round(client.ws.ping);
    message
      .reply(
        `🛰️ **UPLINK STABLE.**\nLatency: \`${latency}ms\`\nAPI Heartbeat: \`${apiLatency}ms\``,
      )
      .catch(console.error);
  }

  if (message.content === "!forcesync") {
    message
      .reply(
        `🔄 **TELEMETRY SYNC INITIATED.** Note: Backend uses real-time environment keys. Refresh dashboard to see updates.`,
      )
      .catch(console.error);
  }

  if (message.content === "!setlogs") {
    await GuildState.findOneAndUpdate(
      { guildId: message.guildId },
      { logChannelId: message.channelId },
      { upsert: true },
    );
    message
      .reply(
        `📡 **UPLINK SECURED.** Raid notifications will be directed to this channel.`,
      )
      .catch(console.error);
  }

  if (message.content === "!setmarket") {
    await GuildState.findOneAndUpdate(
      { guildId: message.guildId },
      { marketChannelId: message.channelId },
      { upsert: true },
    );
    message
      .reply(
        `⚖️ **MARKETWATCH SECURED.** Global market updates synced to this channel.`,
      )
      .catch(console.error);
  }

  if (message.content.startsWith("!twitch")) {
    const parts = message.content.split(" ");
    if (parts.length > 1) {
      await GuildState.findOneAndUpdate(
        { guildId: message.guildId },
        { twitchChannel: parts[1] },
        { upsert: true },
      );
      message
        .reply(`🎥 **TWITCH LINKED:** Broadcasting ${parts[1]}`)
        .catch(console.error);
      return;
    }

    const state = await GuildState.findOne({ guildId: message.guildId });
    message
      .reply(`Twitch Uplink: ${state?.twitchChannel || "NOT_CONFIGURED"}`)
      .catch(console.error);
  }

  if (message.content.startsWith("!timer")) {
    const parts = message.content.split(" ");
    if (parts.length > 2) {
      const timerName = parts[1];
      const minutes = parseInt(parts[2]);

      if (isNaN(minutes))
        return message.reply("⚠️ Specify duration in minutes.");

      const expiresAt = new Date(Date.now() + minutes * 60000);

      const newTimer = await Timer.create({
        channelId: message.channelId,
        authorId: message.author.id,
        name: timerName,
        expiresAt,
      });

      startTimerTimeout(
        message.channelId,
        message.author.id,
        timerName,
        minutes * 60000,
        newTimer._id.toString(),
      );
      message.reply(
        `⏳ **TIMER SECURED:** ${timerName} in ${minutes} minutes.`,
      );
    }
  }

  if (message.content === "!market") {
    try {
      // Fetch both live inventory and recorded database listings
      const [storeRes, activeRes] = await Promise.all([
        axios.get(`${APP_URL}/api/public-store`),
        axios.get(`${APP_URL}/api/market/active`),
      ]);

      const trader = storeRes.data?.trader || "Syndicate Agent";
      const liveInventory = storeRes.data?.inventory || [];
      const activePostings = activeRes.data || [];

      const marketEmbed = new EmbedBuilder()
        .setTitle("⚖️ SHiESTY SYNDICATE MARKET")
        .setColor(0xffb800);

      if (activePostings.length > 0) {
        marketEmbed.setDescription(`**ACTIVE TRADE OFFERS:**`);
        activePostings.slice(0, 5).forEach((p: any) => {
          marketEmbed.addFields({
            name: `📦 ${getBotItemName(p.item.name)}`,
            value: `Price: **$${p.price.toLocaleString()}** | Seller: <@${p.sellerId}>`,
            inline: false,
          });
        });
      } else {
        marketEmbed.setDescription(
          `No active postings. Showing live vault inventory for **${trader}**:`,
        );
        liveInventory.slice(0, 5).forEach((item: any) => {
          marketEmbed.addFields({
            name: getBotItemName(item.name),
            value: `Quantity: x${item.quantity}`,
            inline: true,
          });
        });
      }

      message.reply({ embeds: [marketEmbed] });
    } catch (e: any) {
      console.error("[Bot Market Error]", e.message);
      message.reply("⚠️ Marketplace data stream corrupted or offline.");
    }
  }
});

const token = (
  process.env.DISCORD_TOKEN ||
  process.env.DISCORD_BOT_TOKEN ||
  ""
).trim();

if (!token) {
  console.error(
    "[Bot] CRITICAL: DISCORD_BOT_TOKEN is missing from environment.",
  );
  process.exit(0);
}

console.log(`[Bot] Attempting login with token ending in -${token.slice(-4)}`);

client.login(token).catch((err) => {
  console.error("[Bot] Discord login failed:", err.message);
  if (err.message.includes("TokenInvalid")) {
    console.error(
      "[Bot] The provided DISCORD_BOT_TOKEN is rejected by Discord. Please check your credentials in Settings.",
    );
  }
  process.exit(1);
});
