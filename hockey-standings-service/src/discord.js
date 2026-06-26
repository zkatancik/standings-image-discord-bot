import { setTimeout as sleep } from "node:timers/promises";
import { APP_CONFIG } from "./config.js";

const MAX_BODY_LOG_CHARS = 1000;

function normalizeWebhookUrl(url) {
  const parsed = new URL(url);
  parsed.search = "";
  parsed.hash = "";

  return parsed.toString().replace(/\/$/, "");
}

function truncateBody(body) {
  if (body.length <= MAX_BODY_LOG_CHARS) {
    return body;
  }

  return `${body.slice(0, MAX_BODY_LOG_CHARS)}...`;
}

function retryDelayMs(response, body, attempt) {
  const retryAfter = response.headers.get("retry-after");

  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.ceil(seconds * 1000);
    }
  }

  try {
    const parsed = JSON.parse(body);
    const seconds = Number(parsed.retry_after);

    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.ceil(seconds * 1000);
    }
  } catch {
    // Some edge limits return plain text rather than Discord JSON.
  }

  return Math.min(15000 * (2 ** (attempt - 1)), 60000);
}

async function responseBody(response) {
  try {
    return await response.text();
  } catch {
    return "";
  }
}

function buildPayload(title) {
  return {
    allowed_mentions: {
      parse: []
    },
    embeds: [
      {
        title,
        image: {
          url: "attachment://standings.png"
        }
      }
    ],
    attachments: [
      {
        id: 0,
        filename: "standings.png"
      }
    ]
  };
}

function buildMultipartBody(payload, pngBuffer) {
  const form = new FormData();
  const image = new Blob([pngBuffer], { type: "image/png" });

  form.set("payload_json", JSON.stringify(payload));
  form.set("files[0]", image, "standings.png");

  return form;
}

async function discordFetchWithRetry(url, options, label, acceptableStatusCodes = []) {
  for (let attempt = 1; attempt <= APP_CONFIG.maxDiscordAttempts; attempt += 1) {
    const response = await fetch(url, options);
    const body = await responseBody(response);

    console.log(`${label} attempt ${attempt} -> HTTP ${response.status}`);

    if (response.ok || acceptableStatusCodes.includes(response.status)) {
      return { response, body };
    }

    if ((response.status === 429 || response.status >= 500) && attempt < APP_CONFIG.maxDiscordAttempts) {
      const delayMs = response.status === 429
        ? retryDelayMs(response, body, attempt)
        : Math.min(2000 * attempt, 10000);
      const jitterMs = Math.floor(Math.random() * 1500);

      console.log(`${label} retrying in ${Math.round((delayMs + jitterMs) / 1000)} seconds.`);
      await sleep(delayMs + jitterMs);
      continue;
    }

    throw new Error(`${label} failed with HTTP ${response.status}: ${truncateBody(body)}`);
  }

  throw new Error(`${label} failed after ${APP_CONFIG.maxDiscordAttempts} attempts.`);
}

async function postMessage(webhookUrl, title, pngBuffer) {
  const url = `${normalizeWebhookUrl(webhookUrl)}?wait=true`;
  const payload = buildPayload(title);
  const { body } = await discordFetchWithRetry(
    url,
    {
      method: "POST",
      body: buildMultipartBody(payload, pngBuffer)
    },
    "Discord post"
  );

  const message = JSON.parse(body);

  if (!message.id) {
    throw new Error(`Discord post did not return a message id: ${truncateBody(body)}`);
  }

  return message;
}

async function deleteMessage(webhookUrl, messageId) {
  const url = `${normalizeWebhookUrl(webhookUrl)}/messages/${encodeURIComponent(messageId)}`;
  const { response } = await discordFetchWithRetry(
    url,
    {
      method: "DELETE"
    },
    "Discord delete",
    [404]
  );

  return response.status !== 404;
}

export async function sendDiscordStandingsMessage({
  webhookUrl = APP_CONFIG.discordWebhookUrl,
  messageId,
  title,
  pngBuffer,
  replaceExistingMessage = false
}) {
  if (!webhookUrl) {
    throw new Error("DISCORD_WEBHOOK_URL is not configured.");
  }

  let deleted = false;

  if (replaceExistingMessage && messageId) {
    deleted = await deleteMessage(webhookUrl, messageId);

    if (deleted) {
      console.log(`Deleted previous Discord message ${messageId}.`);
    } else {
      console.log(`Stored Discord message ${messageId} was not found. Posting a new message.`);
    }
  }

  const posted = await postMessage(webhookUrl, title, pngBuffer);

  return {
    action: deleted ? "delete-post" : "post",
    message: posted
  };
}
