/************  CONFIGURATION  ************/

// Assign your Sheets button to sendStandingsImageToDiscord.
const HOCKEY_STANDINGS_ENDPOINT = "https://hockey.katancik.com/send";
const HOCKEY_STANDINGS_TOKEN_PROPERTY = "HOCKEY_STANDINGS_TOKEN";

// Choose exactly one delivery mode:
// - "standings-channel": post to the main standings Discord channel.
// - "mod-preview": post to the configured #mod-stuff preview channel only.
// - "render-only": render the image on the server, but do not post to Discord.
const DISCORD_DELIVERY = {
  mode: "standings-channel",

  // Only used when mode is "standings-channel". If true, the server deletes
  // the last stored main standings message before posting the new one.
  replaceLastMainMessage: false
};

const SEASON_CONFIG = {
  sheetName: "Fall 2026 Standings",
  tableRange: "A2:I7"
};

// Seasonal image settings sent with every request. Edit this block for the
// next season. The container applies fonts, colors, emojis, title text, and
// table labels from this payload, so those changes do not need a redeploy.
//
// font.stylesheet is a Google Fonts CSS link. Paste a new one to change
// fonts; the renderer downloads it when it draws the image. A font file does
// not need to be added to the container.
// Leave title.text blank to use SEASON_CONFIG.sheetName as the image title.
// titleShadow can be "none" on a light background.
const VISUAL_CONFIG = {
  title: {
    text: "Fall 2026 Standings",
    leftEmojis: "\uD83C\uDF83\uD83D\uDC7B",
    rightEmojis: "\uD83E\uDD87\uD83D\uDD78\uFE0F"
  },

  rankEmojis: ["\uD83C\uDF83", "\uD83D\uDC7B", "\uD83D\uDC80"],

  font: {
    stylesheet: "https://fonts.googleapis.com/css2?family=New+Rocker&family=Nunito:wght@500;600;700&display=swap",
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


function toast_(message, title) {
  try {
    SpreadsheetApp.getActive().toast(message, title || "Hockey Standings", 8);
  } catch (err) {
    Logger.log(message);
  }
}


function getRequiredScriptProperty_(name) {
  const value = PropertiesService.getScriptProperties().getProperty(name);

  if (!value) {
    throw new Error(`Missing Apps Script property: ${name}.`);
  }

  return value;
}


/**
 * Main button entrypoint.
 */
function sendStandingsImageToDiscord() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    toast_("Another standings send is already running.", "Skipped");
    return;
  }

  try {
    const spreadsheet = SpreadsheetApp.getActive();
    const sheet = spreadsheet.getSheetByName(SEASON_CONFIG.sheetName);

    if (!sheet) {
      throw new Error(`Sheet not found: "${SEASON_CONFIG.sheetName}".`);
    }

    const rows = sheet.getRange(SEASON_CONFIG.tableRange).getValues();
    const standingsToken = getRequiredScriptProperty_(HOCKEY_STANDINGS_TOKEN_PROPERTY);

    const payload = {
      seasonName: SEASON_CONFIG.sheetName,
      rows: rows,
      deliveryMode: DISCORD_DELIVERY.mode,
      replaceLastMainMessage: DISCORD_DELIVERY.replaceLastMainMessage === true,
      visualConfig: VISUAL_CONFIG,
      source: {
        spreadsheetId: spreadsheet.getId(),
        spreadsheetName: spreadsheet.getName(),
        sheetName: sheet.getName(),
        range: SEASON_CONFIG.tableRange
      }
    };

    const response = UrlFetchApp.fetch(HOCKEY_STANDINGS_ENDPOINT, {
      method: "post",
      contentType: "application/json",
      headers: {
        "X-Standings-Token": standingsToken
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    const code = response.getResponseCode();
    const body = response.getContentText();

    Logger.log("Server response code: " + code);
    Logger.log("Server response body: " + body);

    if (code < 200 || code >= 300) {
      throw new Error(`Server failed with HTTP ${code}: ${body}`);
    }

    let result = {};

    try {
      result = JSON.parse(body);
    } catch (err) {
      throw new Error("Server returned non-JSON success response: " + body);
    }

    if (result.skipped) {
      toast_("Server skipped the Discord send.", "Skipped");
      return;
    }

    if (result.action === "render-only") {
      Logger.log(
        "DISCORD_DELIVERY.mode=render-only. Server rendered the standings image only. " +
        `Destination: ${result.destination || "none"}. ` +
        `Rendered image bytes: ${result.renderedImageBytes || "unknown"}.`
      );
      toast_(
        "Rendered only; no Discord message was posted.",
        "Not Posted"
      );
      return;
    }

    if (result.action === "mod-channel-post") {
      toast_(
        `Preview posted to mod channel for ${result.seasonName || SEASON_CONFIG.sheetName}.`,
        "Preview Sent"
      );
      return;
    }

    toast_(
      `Discord ${result.action || "update"} complete for ${result.seasonName || SEASON_CONFIG.sheetName}.`,
      "Sent"
    );
  } catch (err) {
    toast_(String(err), "Failed");
    Logger.log("sendStandingsImageToDiscord failed: " + err);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mobile checkbox trigger.
 * Watches Fall 2026 Standings!D11.
 */
function mobileStandingsButton(e) {
  // Stop if this function was manually run from Apps Script.
  if (!e || !e.range) {
    return;
  }

  const editedCell = e.range;

  // Only run when D11 on the configured standings sheet is checked.
  if (
    editedCell.getSheet().getName() !== SEASON_CONFIG.sheetName ||
    editedCell.getA1Notation() !== "D11" ||
    editedCell.getValue() !== true
  ) {
    return;
  }

  try {
    sendStandingsImageToDiscord();
  } finally {
    // Automatically uncheck D11 afterward.
    editedCell.setValue(false);
  }
}
