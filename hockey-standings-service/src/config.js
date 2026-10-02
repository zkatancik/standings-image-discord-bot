export const APP_CONFIG = {
  port: Number(process.env.PORT || 8080),
  standingsToken: process.env.STANDINGS_TOKEN || "",
  discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL || "",
  modDiscordWebhookUrl: process.env.MOD_DISCORD_WEBHOOK_URL || "",
  dataDir: process.env.DATA_DIR || "/data",
  maxDiscordAttempts: Number(process.env.MAX_DISCORD_ATTEMPTS || 4),
  renderVersion: "2026-06-26.2"
};

export const DEFAULT_VISUAL_CONFIG = {
  title: {
    text: "",
    leftEmojis: "🎃👻",
    rightEmojis: "🦇🕸️"
  },

  rankEmojis: ["🎃", "👻", "💀"],

  font: {
    stylesheet: "",
    googleFont: "Nunito",
    displayFont: "New Rocker",
    fontFamily: "'Nunito', system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
    titleFontFamily: "'New Rocker', 'Nunito', system-ui, sans-serif",
    titleWeight: 400,
    titleSize: 40,
    titleLineHeight: "1.15",
    titleLetterSpacing: "0.4px",
    titleShadow: "0 2px 0 rgba(0, 0, 0, 0.35)",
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
    bgTop: "#1C1030",
    bgBottom: "#0E1A14",
    card: "rgba(36, 22, 48, 0.96)",
    ink: "#F7F1E5",

    header: "#F97316",
    headerDark: "#C2410C",
    headerText: "#1C0F0A",

    border: "#A855F7",
    grid: "rgba(247, 241, 229, 0.14)",

    rowA: "rgba(54, 32, 72, 0.96)",
    rowB: "rgba(42, 26, 58, 0.96)",

    legend: "#6D28D9",
    legendText: "#F7F1E5",

    title: "#FB923C",
    pts: "#FDBA74",
    gd: "#D8B4FE",

    outerBorder: "rgba(249, 115, 22, 0.72)",
    glowA: "rgba(249, 115, 22, 0.30)",
    glowB: "rgba(168, 85, 247, 0.26)",
    table: "#2A1A3A"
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
    pointValues: "Point Values",
    wirPoints: "3",
    sowPoints: "2",
    solPoints: "1"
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

  if (Array.isArray(defaultValue)) {
    if (!Array.isArray(overrideValue)) {
      return defaultValue;
    }

    return overrideValue.map((item) => String(item));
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
