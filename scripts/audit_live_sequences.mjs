import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "artifacts", "signature-runtime-fix");
fs.mkdirSync(OUT, { recursive: true });

const FFMPEG =
  "C:\\Users\\Ache Nishwith\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.WinGet.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe";
const FFPROBE =
  "C:\\Users\\Ache Nishwith\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.WinGet.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffprobe.exe";

const ORIGIN = "http://127.0.0.1:5175";
const SPECS = [
  { name: "camera", count: 16, cols: 4 },
  { name: "exploded-lens", count: 32, cols: 8 },
  { name: "notebook", count: 30, cols: 6 },
];

const report = { timestamp: new Date().toISOString(), origin: ORIGIN, sequences: [], repro: {} };

for (const spec of SPECS) {
  for (const variant of [spec.name, `${spec.name}-mobile`]) {
    const dir = path.join(ROOT, "public", "assets", "cinematic", "sequences", variant);
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".webp")).sort() : [];
    let minBytes = Infinity;
    let maxBytes = 0;
    let httpOk = 0;
    const dims = new Set();

    for (let i = 0; i < spec.count; i++) {
      const f = `frame_${String(i).padStart(3, "0")}.webp`;
      const full = path.join(dir, f);
      if (fs.existsSync(full)) {
        const sz = fs.statSync(full).size;
        minBytes = Math.min(minBytes, sz);
        maxBytes = Math.max(maxBytes, sz);
        if (i === 0 || i === spec.count - 1) {
          const dim = execFileSync(
            FFPROBE,
            ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", full],
            { encoding: "utf8" }
          ).trim();
          dims.add(dim);
        }
      }
      const res = await fetch(`${ORIGIN}/assets/cinematic/sequences/${variant}/${f}`, { cache: "no-store" });
      if (res.ok) httpOk++;
    }
    report.sequences.push({
      variant,
      expected: spec.count,
      actualFiles: files.length,
      first: files[0],
      last: files[files.length - 1],
      dims: [...dims],
      minBytes,
      maxBytes,
      httpOk,
    });
  }

  // Generate fresh contact sheet from HTTP-served local desktop sequence files
  const inputs = [];
  for (let i = 0; i < spec.count; i++) {
    inputs.push("-i", path.join(ROOT, "public", "assets", "cinematic", "sequences", spec.name, `frame_${String(i).padStart(3, "0")}.webp`));
  }
  const rows = Math.ceil(spec.count / spec.cols);
  const sheet = path.join(OUT, `audit_${spec.name}.png`);
  execFileSync(FFMPEG, [
    "-y",
    "-i",
    path.join(ROOT, "public", "assets", "cinematic", "sequences", spec.name, "frame_%03d.webp"),
    "-vf",
    `tile=${spec.cols}x${rows}:padding=4:color=black,scale=1920:-1`,
    "-frames:v",
    "1",
    "-update",
    "1",
    sheet,
  ]);
}

// Reproduce current live browser runtime bug on 127.0.0.1:5175 (fresh browser context, no cache)
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 } });
const page = await ctx.newPage();
await page.goto(ORIGIN, { waitUntil: "networkidle" });
await page.waitForTimeout(2300);

const snap = async (label, yRatio) => {
  await page.evaluate((r) => {
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.round(maxY * r), behavior: "instant" });
  }, yRatio);
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, `${label}.png`) });
};

await snap("repro_01_hero_1440x760", 0);
const maxOptics = await page.evaluate(() => {
  const tr = document.querySelector(".optics-track")?.getBoundingClientRect();
  return tr ? tr.height - window.innerHeight : 0;
});
await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(maxOptics * 0.7));
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT, "repro_02_beyond_lens_live_5175.png") });

// Check live canvas pixels at 0 vs 0.70!
const canvasCheck = await page.evaluate(() => {
  const c = document.querySelector(".optics-track canvas");
  const ctx2d = c?.getContext("2d");
  if (!c || !ctx2d) return { hasCanvas: false };
  const d = ctx2d.getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data;
  return { hasCanvas: true, width: c.width, height: c.height, centerRgba: [...d] };
});
report.repro = { maxOptics, canvasCheck };

await ctx.close();
await browser.close();

fs.writeFileSync(path.join(OUT, "audit_report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
