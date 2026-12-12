import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const FFMPEG =
  "C:\\Users\\Ache Nishwith\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.WinGet.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe";

const encodeWebp = (srcPng, outWebp, quality = 85, width = null) => {
  fs.mkdirSync(path.dirname(outWebp), { recursive: true });
  const args = ["-y", "-i", srcPng];
  if (width) args.push("-vf", `scale=${width}:-2:flags=lanczos`);
  args.push("-c:v", "libwebp", "-quality", String(quality), "-preset", "picture", outWebp);
  execFileSync(FFMPEG, args, { stdio: "ignore" });
};

const packRange = (srcDir, startIdx, count, outName) => {
  const desktopDir = path.join(ROOT, "public", "assets", "cinematic", "sequences", outName);
  const mobileDir = path.join(ROOT, "public", "assets", "cinematic", "sequences", `${outName}-mobile`);
  fs.rmSync(desktopDir, { recursive: true, force: true });
  fs.rmSync(mobileDir, { recursive: true, force: true });
  let totalD = 0;
  let totalM = 0;
  for (let i = 0; i < count; i++) {
    const src = path.join(srcDir, `frame_${String(startIdx + i).padStart(3, "0")}.png`);
    if (!fs.existsSync(src)) throw new Error(`Missing rendered frame: ${src}`);
    const name = `frame_${String(i).padStart(3, "0")}.webp`;
    const dOut = path.join(desktopDir, name);
    const mOut = path.join(mobileDir, name);
    encodeWebp(src, dOut, 86, null);
    encodeWebp(src, mOut, 80, 720);
    totalD += fs.statSync(dOut).size;
    totalM += fs.statSync(mOut).size;
  }
  console.log(
    `${outName}: ${count} frames | desktop ${(totalD / 1024).toFixed(0)} KB | mobile ${(totalM / 1024).toFixed(0)} KB`
  );
};

const camRaw = path.join(ROOT, "assets-source", "renders_raw", "camera_lens");
const nbRaw = path.join(ROOT, "assets-source", "renders_raw", "notebook");

packRange(camRaw, 0, 24, "camera");
packRange(camRaw, 24, 40, "exploded-lens");
packRange(nbRaw, 0, 44, "notebook");

const postersDir = path.join(ROOT, "public", "assets", "cinematic", "posters");
encodeWebp(path.join(camRaw, "frame_000.png"), path.join(postersDir, "hero-camera.webp"), 90, null);
encodeWebp(path.join(camRaw, "frame_045.png"), path.join(postersDir, "beyond-lens.webp"), 90, null);
encodeWebp(path.join(nbRaw, "frame_036.png"), path.join(postersDir, "brand-strategy.webp"), 90, null);
console.log("Posters written to public/assets/cinematic/posters/");
