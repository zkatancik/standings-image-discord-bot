import crypto from "node:crypto";
import { APP_CONFIG, resolveVisualConfig } from "./config.js";
import { requestError } from "./errors.js";

const COLUMN_COUNT = 9;

function displayValue(value) {
  if (value === null || typeof value === "undefined") {
    return "";
  }

  return String(value);
}

function numericValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function normalizeRows(rows) {
  if (!Array.isArray(rows)) {
    throw requestError("Request body must include rows as an array.");
  }

  return rows
    .filter((row) => Array.isArray(row) && row.some((value) => displayValue(value).trim() !== ""))
    .map((row) => {
      const normalized = row.slice(0, COLUMN_COUNT).map(displayValue);

      while (normalized.length < COLUMN_COUNT) {
        normalized.push("");
      }

      return normalized;
    });
}

export function sortStandingsRows(rows) {
  return [...rows].sort((a, b) => {
    const ptsDiff = numericValue(b[5]) - numericValue(a[5]);
    if (ptsDiff !== 0) return ptsDiff;

    const wirDiff = numericValue(b[1]) - numericValue(a[1]);
    if (wirDiff !== 0) return wirDiff;

    return numericValue(b[8]) - numericValue(a[8]);
  });
}

export function buildRenderModel(body) {
  const seasonName = displayValue(body.seasonName).trim();
  const rows = sortStandingsRows(normalizeRows(body.rows));
  const visualConfig = resolveVisualConfig(body.visualConfig);

  if (!seasonName) {
    throw requestError("Request body must include a non-blank seasonName.");
  }

  if (rows.length === 0) {
    throw requestError("No standings rows were provided.");
  }

  return {
    seasonName,
    visualConfig,
    rows
  };
}

export function hashRenderModel(model) {
  const hashInput = {
    renderVersion: APP_CONFIG.renderVersion,
    model
  };

  return crypto
    .createHash("sha256")
    .update(JSON.stringify(hashInput))
    .digest("hex");
}
