import { chromium } from "playwright";
import { resolveVisualConfig } from "./config.js";
import { buildStandingsHtml } from "./renderHtml.js";

let browserPromise;

async function getBrowser() {
  if (!browserPromise) {
    browserPromise = chromium.launch({
      args: ["--no-sandbox"]
    });
  }

  return browserPromise;
}

export async function closeBrowser() {
  if (!browserPromise) {
    return;
  }

  const browser = await browserPromise;
  browserPromise = undefined;
  await browser.close();
}

export async function renderStandingsPng(model) {
  const visualConfig = model.visualConfig || resolveVisualConfig();
  const { render } = visualConfig;
  const browser = await getBrowser();
  const page = await browser.newPage({
    viewport: {
      width: render.viewportWidth,
      height: render.viewportHeight
    },
    deviceScaleFactor: render.deviceScale
  });

  try {
    await page.setContent(buildStandingsHtml(model), {
      waitUntil: "networkidle"
    });

    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    });

    return await page.screenshot({
      type: "png",
      fullPage: render.fullPage
    });
  } finally {
    await page.close();
  }
}
