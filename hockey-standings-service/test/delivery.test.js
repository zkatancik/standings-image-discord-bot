import assert from "node:assert/strict";
import test from "node:test";
import { resolveDeliveryOptions } from "../src/delivery.js";

test("defaults to the standings channel without replacing the last message", () => {
  assert.deepEqual(resolveDeliveryOptions({}), {
    mode: "standings-channel",
    replaceLastMainMessage: false
  });
});

test("resolves explicit delivery modes", () => {
  assert.equal(resolveDeliveryOptions({ deliveryMode: "standings-channel" }).mode, "standings-channel");
  assert.equal(resolveDeliveryOptions({ deliveryMode: "mod-preview" }).mode, "mod-preview");
  assert.equal(resolveDeliveryOptions({ deliveryMode: "render-only" }).mode, "render-only");
});

test("uses replaceLastMainMessage only when explicitly true", () => {
  assert.equal(resolveDeliveryOptions({ replaceLastMainMessage: true }).replaceLastMainMessage, true);
  assert.equal(resolveDeliveryOptions({ replaceLastMainMessage: false }).replaceLastMainMessage, false);
  assert.equal(resolveDeliveryOptions({ replaceLastMainMessage: "true" }).replaceLastMainMessage, false);
});

test("rejects invalid delivery modes", () => {
  assert.throws(
    () => resolveDeliveryOptions({ deliveryMode: "somewhere-else" }),
    /Invalid deliveryMode/
  );
});
