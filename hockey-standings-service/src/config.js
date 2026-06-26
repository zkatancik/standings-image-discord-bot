export const APP_CONFIG = {
  port: Number(process.env.PORT || 8080),
  standingsToken: process.env.STANDINGS_TOKEN || "",
  discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL || "",
  modDiscordWebhookUrl: process.env.MOD_DISCORD_WEBHOOK_URL || "",
  dataDir: process.env.DATA_DIR || "/data",
  defaultSeasonName: process.env.DEFAULT_SEASON_NAME || "Spring 2026 Standings",
  maxDiscordAttempts: Number(process.env.MAX_DISCORD_ATTEMPTS || 4),
  renderVersion: "2026-06-26.1"
};

export const DEFAULT_VISUAL_CONFIG = {
  title: {
    text: "",
    leftEmojis: process.env.LEFT_TITLE_EMOJIS || "\uD83C\uDF38\uD83C\uDF3F",
    rightEmojis: process.env.RIGHT_TITLE_EMOJIS || "\uD83C\uDF3F\uD83C\uDF38"
  },

  font: {
    googleFont: "Fredoka",
    fontFamily: "'Fredoka', system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
    titleWeight: 700,
    headerWeight: 700,
    cellWeight: 600,
    emphasisWeight: 700
  },

  render: {
    viewportWidth: 980,
    viewportHeight: 700,
    deviceScale: 3,
    fullPage: false
  },

  theme: {
    bgTop: "#FFF6FB",
    bgBottom: "#EEFBEA",
    card: "rgba(255,255,255,0.96)",
    ink: "#2F3A2F",

    header: "#6DBE7B",
    headerDark: "#58A867",
    headerText: "#FFFFFF",

    border: "#F49AC2",
    grid: "rgba(88, 168, 103, 0.18)",

    rowA: "rgba(255, 249, 252, 0.96)",
    rowB: "rgba(242, 255, 244, 0.96)",

    legend: "#4E8F5E",
    legendText: "#F7FFF7",

    title: "#4B7C59",
    pts: "#C75B8D",
    gd: "#4B7C59",

    outerBorder: "rgba(244, 154, 194, 0.55)"
  },

  tableLabels: {
    rank: "RANK",
    team: "TEAM",
    wir: "WIR",
    sow: "SOW",
    sol: "SOL",
    l: "L",
    pts: "PTS",
    gf: "GF",
    ga: "GA",
    gd: "GD",
    pointValues: "Point Values"
  }
};

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function overrideVisualValue(defaultValue, overrideValue) {
  if (typeof overrideValue === "undefined" || overrideValue === null) {
    return defaultValue;
  }

  if (typeof defaultValue === "number") {
    const value = Number(overrideValue);
    return Number.isFinite(value) ? value : defaultValue;
  }

  if (typeof defaultValue === "boolean") {
    return typeof overrideValue === "boolean" ? overrideValue : defaultValue;
  }

  return String(overrideValue);
}

function mergeKnownVisualConfig(defaultConfig, overrideConfig) {
  const output = {};
  const overrides = isPlainObject(overrideConfig) ? overrideConfig : {};

  for (const [key, defaultValue] of Object.entries(defaultConfig)) {
    const overrideValue = overrides[key];

    if (isPlainObject(defaultValue)) {
      output[key] = mergeKnownVisualConfig(defaultValue, overrideValue);
    } else {
      output[key] = overrideVisualValue(defaultValue, overrideValue);
    }
  }

  return output;
}

export function resolveVisualConfig(overrideConfig = {}) {
  return mergeKnownVisualConfig(DEFAULT_VISUAL_CONFIG, overrideConfig);
}
