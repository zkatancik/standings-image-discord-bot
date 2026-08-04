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
  sheetName: "Summer 2026 Standings",
  tableRange: "A2:I7"
};

// Overrides the server's default visual config. Leave title.text blank to use
// SEASON_CONFIG.sheetName as the image title.
const VISUAL_CONFIG = {
  title: {
    text: "",
    leftEmojis: "\u2600\uFE0F\uD83C\uDF34",
    rightEmojis: "\uD83C\uDF34\u2600\uFE0F"
  },

  font: {
    googleFont: "Baloo 2",
    fontFamily: "'Baloo 2', system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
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
    bgTop: "#FFF3B8",
    bgBottom: "#BEEFFF",
    card: "rgba(255, 255, 248, 0.96)",
    ink: "#21434A",

    header: "#00A8C8",
    headerDark: "#0087A4",
    headerText: "#FFFFFF",

    border: "#FFB347",
    grid: "rgba(0, 135, 164, 0.18)",

    rowA: "rgba(255, 252, 224, 0.96)",
    rowB: "rgba(225, 250, 255, 0.96)",

    legend: "#FF7A59",
    legendText: "#FFFDF2",

    title: "#F26B38",
    pts: "#E94F37",
    gd: "#0087A4",

    outerBorder: "rgba(255, 179, 71, 0.62)"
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
 * Watches Summer 2026 Standings!D11.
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
