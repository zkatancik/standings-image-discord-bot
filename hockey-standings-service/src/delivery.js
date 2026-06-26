import { requestError } from "./errors.js";

const DELIVERY_MODES = new Set([
  "standings-channel",
  "mod-preview",
  "render-only"
]);

function normalizeModeValue(value) {
  return String(value || "").trim().toLowerCase();
}

export function resolveDeliveryOptions(body = {}) {
  const mode = normalizeModeValue(body.deliveryMode) || "standings-channel";

  if (!DELIVERY_MODES.has(mode)) {
    throw requestError(
      `Invalid deliveryMode "${body.deliveryMode}". Use "standings-channel", "mod-preview", or "render-only".`
    );
  }

  return {
    mode,
    replaceLastMainMessage: body.replaceLastMainMessage === true
  };
}
