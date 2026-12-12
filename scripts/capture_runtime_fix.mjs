import { chromium } from "playwright";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "artifacts", "signature-runtime-fix");
const REC = path.join(OUT, "recordings");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(REC, { recursive: true });

const FFMPEG =
  "C:\\Users\\Ache Nishwith\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.WinGet.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe";
const ORIGIN = "http://127.0.0.1:5175";

function sha(rel) {
  return createHash("sha256").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex").slice(0, 16);
}

async function smoothScroll(page, fromY, toY, durationMs = 2800) {
  await page.evaluate(
    async ({ a, b, ms }) => {
      const steps = Math.max(24, Math.round(ms / 16));
      for (let i = 0; i <= steps; i++) {
        const y = a + ((b - a) * i) / steps;
        window.scrollTo({ top: Math.round(y), behavior: "instant" });
        await new Promise((r) => setTimeout(r, 16));
      }
    },
    { a: fromY, b: toY, ms: durationMs }
  );
  await page.waitForTimeout(350);
}

async function recordClip(browser, name, viewport, isMobile, fn) {
  const ctx = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
    recordVideo: { dir: REC, size: viewport },
  });
  const page = await ctx.newPage();
  try {
    await fn(page);
  } finally {
    const vid = await page.video()?.path();
    await ctx.close();
    if (vid && fs.existsSync(vid)) {
      const target = path.join(REC, name);
      fs.rmSync(target, { force: true });
      fs.renameSync(vid, target);
    }
  }
}

// 1. Regenerate fresh sequence contact sheets from newly packaged WebPs
for (const [seq, cols, count] of [
  ["camera", 6, 24],
  ["exploded-lens", 8, 40],
  ["notebook", 8, 44],
]) {
  const rows = Math.ceil(count / cols);
  execFileSync(FFMPEG, [
    "-y",
    "-i",
    path.join(ROOT, "public", "assets", "cinematic", "sequences", seq, "frame_%03d.webp"),
    "-vf",
    `tile=${cols}x${rows}:padding=4:color=black,scale=1920:-1`,
    "-frames:v",
    "1",
    "-update",
    "1",
    path.join(OUT, `audit_${seq}_updated.png`),
  ]);
}

const browser = await chromium.launch();

try {
  // Desktop Metrics Helper on 1440x900 and 1440x760
  const desk = { width: 1440, height: 900 };
  const lap = { width: 1440, height: 760 };

  // 1. Desktop complete opening
  await recordClip(browser, "01_desktop_opening.webm", desk, false, async (page) => {
    await page.goto(ORIGIN, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2600);
  });

  // Measure positions on 1440x900
  const mCtx = await browser.newContext({ viewport: desk });
  const mPage = await mCtx.newPage();
  await mPage.goto(ORIGIN, { waitUntil: "networkidle" });
  await mPage.waitForTimeout(2200);
  const pos900 = await mPage.evaluate(() => {
    const o = document.querySelector(".optics-track").getBoundingClientRect();
    const n = document.querySelector(".notebook-track").getBoundingClientRect();
    return {
      vh: window.innerHeight,
      maxOptics: o.height - window.innerHeight,
      nbStart: Math.round(n.top + window.scrollY - window.innerHeight * 0.9),
      nbEnd: Math.round(n.top + window.scrollY + n.height - window.innerHeight),
    };
  });
  await mCtx.close();

  // 2. Desktop slow camera rotation (0 -> 34%)
  await recordClip(browser, "02_desktop_camera_rotation.webm", desk, false, async (page) => {
    await page.goto(ORIGIN, { waitUntil: "networkidle" });
    await page.waitForTimeout(2200);
    await smoothScroll(page, 0, pos900.maxOptics * 0.34, 3400);
  });

  // 3. Desktop complete lens detachment and explosion (28% -> 76%)
  await recordClip(browser, "03_desktop_lens_detach_explosion.webm", desk, false, async (page) => {
    await page.goto(ORIGIN, { waitUntil: "networkidle" });
    await page.waitForTimeout(2200);
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(pos900.maxOptics * 0.28));
    await page.waitForTimeout(450);
    await smoothScroll(page, pos900.maxOptics * 0.28, pos900.maxOptics * 0.76, 4200);
  });

  // 4. Desktop reverse scrolling (82% -> 0%)
  await recordClip(browser, "04_desktop_reverse_scroll.webm", desk, false, async (page) => {
    await page.goto(ORIGIN, { waitUntil: "networkidle" });
    await page.waitForTimeout(2200);
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(pos900.maxOptics * 0.82));
    await page.waitForTimeout(500);
    await smoothScroll(page, pos900.maxOptics * 0.82, 0, 4200);
  });

  // 5. Desktop notebook closed -> opening -> page animation
  await recordClip(browser, "05_desktop_notebook_open_pages.webm", desk, false, async (page) => {
    await page.goto(ORIGIN, { waitUntil: "networkidle" });
    await page.waitForTimeout(2200);
    await page.evaluate((y) => window.scrollTo(0, y), pos900.nbStart);
    await page.waitForTimeout(450);
    await smoothScroll(page, pos900.nbStart, pos900.nbEnd, 4200);
  });

  // 6. Complete transition from Beyond the Lens -> Aperture -> Closed/Opening Notebook
  await recordClip(browser, "06_desktop_lens_to_notebook_continuity.webm", desk, false, async (page) => {
    await page.goto(ORIGIN, { waitUntil: "networkidle" });
    await page.waitForTimeout(2200);
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(pos900.maxOptics * 0.72));
    await page.waitForTimeout(450);
    await smoothScroll(page, pos900.maxOptics * 0.72, pos900.nbEnd, 5200);
  });

  // 7. Mobile complete signature experience (390x844)
  await recordClip(browser, "07_mobile_signature_390x844.webm", { width: 390, height: 844 }, true, async (page) => {
    await page.goto(ORIGIN, { waitUntil: "networkidle" });
    await page.waitForTimeout(2200);
    const m = await page.evaluate(() => {
      const n = document.querySelector(".notebook-track").getBoundingClientRect();
      return Math.round(n.top + window.scrollY + n.height - window.innerHeight);
    });
    await smoothScroll(page, 0, m, 6000);
  });

  // Capture clean verification screenshots + ?debugMotion=1 telemetry screenshots across short heights too
  for (const vp of [
    { name: "1440x900", w: 1440, h: 900, mobile: false },
    { name: "1440x760", w: 1440, h: 760, mobile: false },
    { name: "1366x768", w: 1366, h: 768, mobile: false },
    { name: "1280x720", w: 1280, h: 720, mobile: false },
    { name: "390x844", w: 390, h: 844, mobile: true },
  ]) {
    const c = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.mobile, hasTouch: vp.mobile });
    const p = await c.newPage();
    await p.goto(ORIGIN, { waitUntil: "networkidle" });
    await p.waitForTimeout(2200);
    await p.screenshot({ path: path.join(OUT, `hero_${vp.name}.png`) });
    if (vp.name === "1440x900") {
      const m = await p.evaluate(() => {
        const o = document.querySelector(".optics-track").getBoundingClientRect();
        const n = document.querySelector(".notebook-track").getBoundingClientRect();
        return { maxO: o.height - window.innerHeight, nbStart: n.top + window.scrollY - window.innerHeight * 0.9, nbEnd: n.top + window.scrollY + n.height - window.innerHeight };
      });
      await p.evaluate((y) => window.scrollTo(0, y), Math.round(m.maxO * 0.7));
      await p.waitForTimeout(450);
      await p.screenshot({ path: path.join(OUT, "clean_beyond_lens_1440x900.png") });
      await p.evaluate((y) => window.scrollTo(0, y), Math.round(m.nbStart + (m.nbEnd - m.nbStart) * 0.22));
      await p.waitForTimeout(450);
      await p.screenshot({ path: path.join(OUT, "clean_notebook_closed_1440x900.png") });
      await p.evaluate((y) => window.scrollTo(0, y), Math.round(m.nbStart + (m.nbEnd - m.nbStart) * 0.48));
      await p.waitForTimeout(450);
      await p.screenshot({ path: path.join(OUT, "clean_notebook_opening_1440x900.png") });
      await p.evaluate((y) => window.scrollTo(0, y), Math.round(m.nbStart + (m.nbEnd - m.nbStart) * 0.85));
      await p.waitForTimeout(450);
      await p.screenshot({ path: path.join(OUT, "clean_notebook_open_1440x900.png") });
    }
    await c.close();
  }

  // Debug telemetry captures at 1440x760 showing requested + drawn frame numbers
  const dCtx = await browser.newContext({ viewport: lap });
  const dPage = await dCtx.newPage();
  await dPage.goto(`${ORIGIN}/?debugMotion=1`, { waitUntil: "networkidle" });
  await dPage.waitForTimeout(2200);
  const dMaxOptics = await dPage.evaluate(() => document.querySelector(".optics-track").getBoundingClientRect().height - window.innerHeight);
  const dNb = await dPage.evaluate(() => {
    const r = document.querySelector(".notebook-track").getBoundingClientRect();
    return { start: r.top + window.scrollY - window.innerHeight * 0.9, end: r.top + window.scrollY + r.height - window.innerHeight };
  });

  for (const [label, y] of [
    ["debug_hero", 0],
    ["debug_camera_rotate", Math.round(dMaxOptics * 0.24)],
    ["debug_lens_detach", Math.round(dMaxOptics * 0.45)],
    ["debug_beyond_lens", Math.round(dMaxOptics * 0.7)],
    ["debug_notebook_closed", Math.round(dNb.start + (dNb.end - dNb.start) * 0.04)],
    ["debug_notebook_opening", Math.round(dNb.start + (dNb.end - dNb.start) * 0.32)],
    ["debug_notebook_open_pages", Math.round(dNb.start + (dNb.end - dNb.start) * 0.8)],
  ]) {
    await dPage.evaluate((pos) => window.scrollTo(0, pos), y);
    await dPage.waitForTimeout(450);
    await dPage.screenshot({ path: path.join(OUT, `${label}.png`) });
  }
  await dCtx.close();

  const manifest = {
    generatedAt: new Date().toISOString(),
    testedUrl: ORIGIN,
    checksums: {
      "src/components/SequenceStage.tsx": sha("src/components/SequenceStage.tsx"),
      "src/components/CinemaHero.tsx": sha("src/components/CinemaHero.tsx"),
      "src/components/Chapters.tsx": sha("src/components/Chapters.tsx"),
      "src/components/useStudioMotion.ts": sha("src/components/useStudioMotion.ts"),
      "src/styles/studio.css": sha("src/styles/studio.css"),
      "src/styles/chapters.css": sha("src/styles/chapters.css"),
    },
    counts: { camera: 24, "exploded-lens": 40, notebook: 44 },
  };
  fs.writeFileSync(path.join(OUT, "verification_manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest, null, 2));
} finally {
  await browser.close();
}
