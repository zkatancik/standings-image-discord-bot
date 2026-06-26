import fs from "node:fs/promises";
import path from "node:path";
import { APP_CONFIG } from "./config.js";

function statePath() {
  return path.join(APP_CONFIG.dataDir, "state.json");
}

export async function readState() {
  try {
    const contents = await fs.readFile(statePath(), "utf8");
    return JSON.parse(contents);
  } catch (err) {
    if (err.code === "ENOENT") {
      return {};
    }

    throw err;
  }
}

export async function writeState(state) {
  await fs.mkdir(APP_CONFIG.dataDir, { recursive: true });

  const filePath = statePath();
  const tempPath = `${filePath}.tmp`;

  await fs.writeFile(tempPath, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(tempPath, filePath);
}
