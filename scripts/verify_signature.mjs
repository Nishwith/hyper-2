import { chromium } from "playwright";
import { preview } from "vite";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ART = path.join(ROOT, "artifacts");
const SHOT_DIR = path.join(ART, "render-comparisons");
const REC_DIR = path.join(ART, "animation-recordings");
fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.mkdirSync(REC_DIR, { recursive: true });

const PORT = 4176;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const server = await preview({ root: ROOT, preview: { host: "127.0.0.1", port: PORT, strictPort: true } });

async function scrollAndSettle(page, y) {
  await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: "instant" }), y);
  await page.waitForTimeout(380);
}

try {
  const browser = await chromium.launch();
  const errors = [];

  try {
    // 1. DESKTOP 1440x900
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: REC_DIR, size: { width: 1440, height: 900 } },
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`desktop pageerror: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`desktop console.error: ${msg.text()}`);
    });

    await page.goto(ORIGIN, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(420);
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop_00_opening.png") });
    await page.waitForTimeout(1900);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop_01_hero.png") });

    // Check overflow & CTA visibility
    const layoutInfo = await page.evaluate(() => {
      const heroCtas = Array.from(document.querySelectorAll('.cinema-hero a[href="/enquire/"], .cinema-hero a[href="#feed"]')).map(
        (el) => {
          const r = el.getBoundingClientRect();
          return { text: el.textContent?.trim(), bottom: r.bottom, visible: r.height > 0 };
        }
      );
      const optics = document.querySelector(".optics-track")?.getBoundingClientRect();
      const nb = document.querySelector(".notebook-track")?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        innerH: window.innerHeight,
        heroCtas,
        opticsTop: (optics?.top ?? 0) + window.scrollY,
        opticsH: optics?.height ?? 0,
        nbTop: (nb?.top ?? 0) + window.scrollY,
        nbH: nb?.height ?? 0,
      };
    });

    const maxOptics = layoutInfo.opticsH - layoutInfo.innerH;
    // Keyframes matching prompt percentages + Scene 03 notebook states
    await scrollAndSettle(page, Math.round(maxOptics * 0.16));
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop_02_camera_rotate.png") });

    await scrollAndSettle(page, Math.round(maxOptics * 0.42));
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop_03_lens_detach.png") });

    await scrollAndSettle(page, Math.round(maxOptics * 0.70));
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop_04_beyond_lens.png") });

    await scrollAndSettle(page, Math.round(maxOptics * 0.94));
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop_05_iris_transit.png") });

    const nbTarget = layoutInfo.nbTop + Math.max(0, (layoutInfo.nbH - layoutInfo.innerH) * 0.74);
    await scrollAndSettle(page, Math.round(nbTarget));
    await page.screenshot({ path: path.join(SHOT_DIR, "desktop_06_brand_strategy.png") });

    // Smooth continuous video scroll from y=0 -> end of Scene 03 & reverse upward test
    await scrollAndSettle(page, 0);
    const totalEnd = Math.round(layoutInfo.nbTop + layoutInfo.nbH - layoutInfo.innerH * 0.6);
    await page.evaluate(async (endY) => {
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        window.scrollTo({ top: (endY * i) / steps, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 32));
      }
      await new Promise((r) => setTimeout(r, 400));
      for (let i = steps; i >= 0; i -= 2) {
        window.scrollTo({ top: (endY * i) / steps, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 25));
      }
    }, totalEnd);

    const deskVid = await page.video()?.path();
    await ctx.close();
    if (deskVid && fs.existsSync(deskVid)) {
      fs.renameSync(deskVid, path.join(REC_DIR, "scenes_01_03_desktop_1440x900.webm"));
    }

    // 2. MOBILE 390x844
    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      recordVideo: { dir: REC_DIR, size: { width: 390, height: 844 } },
    });
    const mPage = await mCtx.newPage();
    mPage.on("pageerror", (e) => errors.push(`mobile pageerror: ${e.message}`));
    mPage.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`mobile console.error: ${msg.text()}`);
    });

    await mPage.goto(ORIGIN, { waitUntil: "networkidle" });
    await mPage.waitForTimeout(2300);
    await mPage.screenshot({ path: path.join(SHOT_DIR, "mobile_01_hero.png") });

    const mInfo = await mPage.evaluate(() => {
      const o = document.querySelector(".optics-track")?.getBoundingClientRect();
      const n = document.querySelector(".notebook-track")?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        innerH: window.innerHeight,
        opticsH: o?.height ?? 0,
        nbTop: (n?.top ?? 0) + window.scrollY,
        nbH: n?.height ?? 0,
      };
    });

    await scrollAndSettle(mPage, Math.round((mInfo.opticsH - mInfo.innerH) * 0.7));
    await mPage.screenshot({ path: path.join(SHOT_DIR, "mobile_02_beyond_lens.png") });

    await scrollAndSettle(mPage, Math.round(mInfo.nbTop + Math.max(0, (mInfo.nbH - mInfo.innerH) * 0.74)));
    await mPage.screenshot({ path: path.join(SHOT_DIR, "mobile_03_brand_strategy.png") });

    const mobVid = await mPage.video()?.path();
    await mCtx.close();
    if (mobVid && fs.existsSync(mobVid)) {
      fs.renameSync(mobVid, path.join(REC_DIR, "scenes_01_03_mobile_390x844.webm"));
    }

    console.log(JSON.stringify({ errors, layoutInfo: { overflow: layoutInfo.overflow, heroCtas: layoutInfo.heroCtas }, mobileOverflow: mInfo.overflow }, null, 2));
    if (errors.length || layoutInfo.overflow || mInfo.overflow) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
