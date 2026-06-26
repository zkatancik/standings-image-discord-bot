import crypto from "node:crypto";
import express from "express";
import { APP_CONFIG } from "./config.js";
import { resolveDeliveryOptions } from "./delivery.js";
import { sendDiscordStandingsMessage } from "./discord.js";
import { closeBrowser, renderStandingsPng } from "./renderer.js";
import { buildRenderModel, hashRenderModel } from "./standings.js";
import { readState, writeState } from "./state.js";

const app = express();
let activeRun = false;

app.use(express.json({ limit: "1mb" }));

function assertRequiredConfig() {
  const missing = [];

  if (!APP_CONFIG.standingsToken) missing.push("STANDINGS_TOKEN");
  if (!APP_CONFIG.discordWebhookUrl) missing.push("DISCORD_WEBHOOK_URL");

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
  }
}

function constantTimeEqual(a, b) {
  const left = Buffer.from(a || "", "utf8");
  const right = Buffer.from(b || "", "utf8");

  if (left.length !== right.length) {
    return false;
  }

  return crypto.timingSafeEqual(left, right);
}

function requestToken(req) {
  const headerToken = req.get("x-standings-token");

  if (headerToken) {
    return headerToken;
  }

  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  return match ? match[1] : "";
}

function requireAuth(req, res, next) {
  if (!constantTimeEqual(requestToken(req), APP_CONFIG.standingsToken)) {
    res.status(401).json({
      ok: false,
      error: "Unauthorized"
    });
    return;
  }

  next();
}

app.get("/healthz", (req, res) => {
  res.json({
    ok: true,
    service: "hockey-standings-service"
  });
});

app.post("/send", requireAuth, async (req, res) => {
  if (activeRun) {
    res.status(409).json({
      ok: false,
      error: "A standings send is already running."
    });
    return;
  }

  activeRun = true;
  const startedAt = new Date();

  try {
    const model = buildRenderModel(req.body || {});
    const payloadHash = hashRenderModel(model);
    const state = await readState();
    const delivery = resolveDeliveryOptions(req.body || {});

    console.log(`Rendering standings for ${model.seasonName}.`);
    const pngBuffer = await renderStandingsPng(model);

    if (delivery.mode === "render-only") {
      console.log(
        `deliveryMode=render-only. Rendered ${pngBuffer.length} bytes for ${model.seasonName}; ` +
        "no Discord message was posted."
      );

      res.json({
        ok: true,
        skipped: false,
        action: "render-only",
        deliveryMode: delivery.mode,
        destination: "none",
        seasonName: model.seasonName,
        renderedImageBytes: pngBuffer.length,
        payloadHash,
        durationMs: Date.now() - startedAt.getTime()
      });
      return;
    }

    if (delivery.mode === "mod-preview") {
      if (!APP_CONFIG.modDiscordWebhookUrl) {
        throw new Error("MOD_DISCORD_WEBHOOK_URL is not configured.");
      }

      console.log(`Sending standings preview to Discord mod channel for ${model.seasonName}.`);
      const discordResult = await sendDiscordStandingsMessage({
        webhookUrl: APP_CONFIG.modDiscordWebhookUrl,
        title: model.seasonName,
        pngBuffer,
        replaceExistingMessage: false
      });

      res.json({
        ok: true,
        skipped: false,
        action: "mod-channel-post",
        deliveryMode: delivery.mode,
        destination: "mod-channel",
        seasonName: model.seasonName,
        messageId: discordResult.message.id,
        durationMs: Date.now() - startedAt.getTime()
      });
      return;
    }

    console.log(`Sending standings to Discord for ${model.seasonName}.`);
    const discordResult = await sendDiscordStandingsMessage({
      messageId: state.discordMessageId,
      title: model.seasonName,
      pngBuffer,
      replaceExistingMessage: delivery.replaceLastMainMessage
    });

    const nextState = {
      ...state,
      discordMessageId: discordResult.message.id,
      lastPayloadHash: payloadHash,
      lastSeasonName: model.seasonName,
      lastAction: discordResult.action,
      lastUpdatedAt: new Date().toISOString()
    };

    await writeState(nextState);

    res.json({
      ok: true,
      skipped: false,
      action: discordResult.action,
      deliveryMode: delivery.mode,
      destination: "standings-channel",
      seasonName: model.seasonName,
      messageId: discordResult.message.id,
      durationMs: Date.now() - startedAt.getTime()
    });
  } catch (err) {
    const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;

    if (statusCode >= 500) {
      console.error(err);
    } else {
      console.error(`Request failed with HTTP ${statusCode}: ${err.message || String(err)}`);
    }

    res.status(statusCode).json({
      ok: false,
      error: err.message || String(err)
    });
  } finally {
    activeRun = false;
  }
});

async function shutdown(signal) {
  console.log(`Received ${signal}; shutting down.`);
  await closeBrowser();
  process.exit(0);
}

assertRequiredConfig();

const server = app.listen(APP_CONFIG.port, "0.0.0.0", () => {
  console.log(`hockey-standings-service listening on port ${APP_CONFIG.port}.`);
});

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.on("error", (err) => {
  console.error(err);
  process.exit(1);
});
