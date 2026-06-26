import assert from "node:assert/strict";
import test from "node:test";

process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/123/token?thread_id=ignored";
process.env.MAX_DISCORD_ATTEMPTS = "1";

const { sendDiscordStandingsMessage } = await import("../src/discord.js");

test("posts a new message without touching the stored message when replaceExistingMessage is false", async () => {
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, method: options.method });

    return new Response(JSON.stringify({ id: "new-message" }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };

  const result = await sendDiscordStandingsMessage({
    messageId: "old-message",
    title: "Test Season",
    pngBuffer: new Uint8Array([1, 2, 3]),
    replaceExistingMessage: false
  });

  assert.equal(result.action, "post");
  assert.equal(result.message.id, "new-message");
  assert.deepEqual(calls.map((call) => call.method), ["POST"]);
  assert.doesNotMatch(calls[0].url, /\/messages\/old-message/);
});

test("uses an explicit webhook url when provided", async () => {
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, method: options.method });

    return new Response(JSON.stringify({ id: "mod-message" }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };

  const result = await sendDiscordStandingsMessage({
    webhookUrl: "https://discord.com/api/webhooks/mod/token?thread_id=ignored",
    title: "Test Season",
    pngBuffer: new Uint8Array([1, 2, 3])
  });

  assert.equal(result.action, "post");
  assert.equal(result.message.id, "mod-message");
  assert.deepEqual(calls.map((call) => call.method), ["POST"]);
  assert.equal(calls[0].url, "https://discord.com/api/webhooks/mod/token?wait=true");
});

test("deletes the stored message before posting when replaceExistingMessage is true", async () => {
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, method: options.method });

    if (options.method === "DELETE") {
      return new Response(null, { status: 204 });
    }

    return new Response(JSON.stringify({ id: "replacement-message" }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };

  const result = await sendDiscordStandingsMessage({
    messageId: "old-message",
    title: "Test Season",
    pngBuffer: new Uint8Array([1, 2, 3]),
    replaceExistingMessage: true
  });

  assert.equal(result.action, "delete-post");
  assert.equal(result.message.id, "replacement-message");
  assert.deepEqual(calls.map((call) => call.method), ["DELETE", "POST"]);
  assert.match(calls[0].url, /\/messages\/old-message$/);
});
