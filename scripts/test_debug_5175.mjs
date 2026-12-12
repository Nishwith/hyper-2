import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "artifacts", "signature-runtime-fix");
fs.mkdirSync(OUT, { recursive: true });

const URL = "http://127.0.0.1:5175/?debugMotion=1";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 } });
const page = await ctx.newPage();

const errors = [];
const failedUrls = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (res) => {
  if (res.url().includes("/assets/cinematic/sequences/") && res.status() >= 400) {
    failedUrls.push(`${res.status()} ${res.url()}`);
  }
});

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(2300);

async function readCanvasSignature(stageId) {
  return page.evaluate((sid) => {
    const el = document.querySelector(`[data-stage-id="${sid}"]`);
    const c = el?.querySelector("canvas");
    const poster = el?.querySelector(".sequence-poster");
    if (!c) return { ok: false };
    const ctx2d = c.getContext("2d");
    // Sample grid across canvas to create a fast visual digest
    let hash = 0;
    const w = c.width;
    const h = c.height;
    const data = ctx2d.getImageData(Math.floor(w * 0.2), Math.floor(h * 0.2), Math.floor(w * 0.6), Math.floor(h * 0.6)).data;
    for (let i = 0; i < data.length; i += 64) {
      hash = (hash * 31 + data[i] + data[i + 1] * 3 + data[i + 2] * 7) >>> 0;
    }
    return {
      ok: true,
      w,
      h,
      canvasReady: el.getAttribute("data-canvas-ready"),
      req: Number(el.getAttribute("data-requested-frame")),
      drawn: el.getAttribute("data-drawn-frame"),
      seg: el.getAttribute("data-active-segment"),
      posterOpacity: poster ? getComputedStyle(poster).opacity : "?",
      hash,
    };
  }, stageId);
}

// 1. Test Manual Isolate Slider on ALL THREE sequences!
const isolateResults = {};
for (const [mode, stageId, samples] of [
  ["camera", "optics", [0, 8, 15, 0]],
  ["exploded-lens", "optics", [0, 14, 24, 31]],
  ["notebook", "notebook", [0, 12, 24, 29]],
]) {
  await page.getByRole("button", { name: mode, exact: true }).click();
  if (mode === "notebook") {
    await page.locator("#service-01").scrollIntoViewIfNeeded();
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  const slider = page.getByLabel("Isolate sequence frame");
  const rows = [];
  for (const idx of samples) {
    await slider.fill(String(idx));
    await slider.dispatchEvent("input");
    await page.waitForTimeout(320);
    rows.push({ idx, ...(await readCanvasSignature(stageId)) });
  }
  isolateResults[mode] = rows;
}

// 2. Switch back to Auto Scroll and verify live 1440x760 scroll choreography + debug screenshots
await page.getByRole("button", { name: "auto", exact: true }).click();
const metrics = await page.evaluate(() => {
  const tr = document.querySelector(".optics-track").getBoundingClientRect();
  const nb = document.querySelector(".notebook-track").getBoundingClientRect();
  return {
    innerH: window.innerHeight,
    opticsH: tr.height,
    nbTop: nb.top + window.scrollY,
    nbH: nb.height,
  };
});
const maxOptics = metrics.opticsH - metrics.innerH;

const scrollCaptures = [];
for (const [label, y, sid] of [
  ["debug_01_hero_1440x760", 0, "optics"],
  ["debug_02_rotate_16pct", Math.round(maxOptics * 0.18), "optics"],
  ["debug_03_detach_42pct", Math.round(maxOptics * 0.42), "optics"],
  ["debug_04_beyond_lens_70pct", Math.round(maxOptics * 0.7), "optics"],
  ["debug_05_iris_94pct", Math.round(maxOptics * 0.94), "optics"],
  ["debug_06_notebook_start", Math.round(metrics.nbTop - metrics.innerH * 0.72), "notebook"],
  ["debug_07_notebook_mid", Math.round(metrics.nbTop + (metrics.nbH - metrics.innerH) * 0.65), "notebook"],
]) {
  await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: "instant" }), y);
  await page.waitForTimeout(420);
  await page.screenshot({ path: path.join(OUT, `${label}.png`) });
  scrollCaptures.push({ label, y, ...(await readCanvasSignature(sid)) });
}

await ctx.close();
await browser.close();

console.log(JSON.stringify({ errors, failedUrls, isolateResults, scrollCaptures }, null, 2));
