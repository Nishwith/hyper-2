import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const outDir = 'assets-source/textures/generated';
mkdirSync(outDir, { recursive: true });

const paperB64 = readFileSync('assets-source/textures/paper/Paper006_2K-JPG_Color.jpg').toString('base64');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2048, height: 1400 } });

// 1. Engraved Cinema Lens Scale Markings (2048 x 512)
const lensUrl = await page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f1014';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle horizontal brushed micro-lines
  for (let y = 0; y < c.height; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, c.width, 1);
  }

  // Distance scale ticks & numbers (middle band)
  ctx.strokeStyle = '#d8d7df';
  ctx.fillStyle = '#e8e7ee';
  ctx.font = '600 32px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';

  const marks = [
    [160, "1'3\""], [320, "1'6\""], [480, "2'"], [660, "2'6\""], [860, "3'6\""],
    [1080, "5'"], [1300, "8'"], [1520, "15'"], [1740, "30'"], [1910, "∞"]
  ];
  for (let x = 80; x < 1960; x += 40) {
    ctx.lineWidth = x % 120 === 0 ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(x, 210);
    ctx.lineTo(x, x % 120 === 0 ? 252 : 236);
    ctx.stroke();
  }
  for (const [x, label] of marks) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 200);
    ctx.lineTo(x, 260);
    ctx.stroke();
    ctx.fillText(label, x, 180);
  }

  // Metric lower scale in muted lavender-amber
  ctx.fillStyle = '#b7a9ff';
  ctx.font = '600 26px Inter, Arial, sans-serif';
  const metric = [[180, '0.4'], [440, '0.6'], [760, '0.9'], [1100, '1.5'], [1480, '3m'], [1840, '10']];
  for (const [x, label] of metric) ctx.fillText(label, x, 305);

  // Aperture / T-stop markings lower band
  ctx.fillStyle = '#f2f1f6';
  ctx.font = '700 30px Inter, Arial, sans-serif';
  const stops = [[240, 'T1.5'], [490, '2'], [740, '2.8'], [990, '4'], [1240, '5.6'], [1490, '8'], [1740, '11'], [1930, '16']];
  for (const [x, s] of stops) {
    ctx.fillText(s, x, 430);
    ctx.fillRect(x - 2, 382, 4, 18);
  }

  // Witness dot + engraved technical label
  ctx.fillStyle = '#b7a9ff';
  ctx.beginPath();
  ctx.arc(1024, 342, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 22px monospace';
  ctx.fillStyle = '#8b8a96';
  ctx.fillText('50MM  T1.5  CINE PRIME', 1024, 72);

  return c.toDataURL('image/png');
});
writeFileSync(`${outDir}/lens_markings.png`, Buffer.from(lensUrl.split(',')[1], 'base64'));

// 2. Conceptual Storyboard Pencil Sketch Pages (2048 x 1400 each, paired with CC0 paper grain)
async function makeSpread(variant) {
  return await page.evaluate(async ({ paperB64, variant }) => {
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + paperB64;
    await img.decode();

    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1400;
    const ctx = c.getContext('2d');

    // Warm ivory sketchbook paper base + CC0 paper grain overlay
    ctx.fillStyle = '#d9d0c2';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalAlpha = 0.42;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    ctx.globalAlpha = 1;

    // Subtle paper vignette / spine shadow gradient
    const g = ctx.createRadialGradient(1024, 700, 260, 1024, 700, 1280);
    g.addColorStop(0, 'rgba(255,250,242,0.12)');
    g.addColorStop(1, 'rgba(30,26,24,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    // Helper for sketchy hand-drawn charcoal/graphite lines
    function sketchLine(x1, y1, x2, y2, w = 2.2, alpha = 0.72) {
      ctx.save();
      ctx.strokeStyle = `rgba(34,32,34,${alpha})`;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        const ox = (pass - 0.5) * 2.5;
        ctx.moveTo(x1 + ox, y1 + ox * 0.5);
        ctx.quadraticCurveTo((x1 + x2) / 2 + ox * 1.4, (y1 + y2) / 2 - ox, x2 - ox, y2 + ox);
        ctx.stroke();
      }
      ctx.restore();
    }

    function hatchRect(x, y, w, h, step = 11, angle = -0.35, alpha = 0.16) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.strokeStyle = `rgba(28,27,30,${alpha})`;
      ctx.lineWidth = 1.6;
      const diag = Math.hypot(w, h);
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(angle);
      for (let p = -diag; p < diag; p += step) {
        ctx.beginPath();
        ctx.moveTo(p, -diag);
        ctx.lineTo(p + ((p % 22) * 0.15), diag);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawPanelFrame(x, y, w, h, arrowDir = 'right') {
      // Overshot hand-drawn registration corners
      sketchLine(x - 22, y, x + w + 26, y, 3, 0.82);
      sketchLine(x - 18, y + h, x + w + 22, y + h, 3, 0.82);
      sketchLine(x, y - 22, x, y + h + 24, 3, 0.82);
      sketchLine(x + w, y - 20, x + w, y + h + 22, 3, 0.82);

      // Directional storyboard arrow beside panel
      const ax = x + w + 38;
      const ay = y + h / 2;
      if (arrowDir === 'right') {
        sketchLine(x + 60, y - 26, x + w - 40, y - 26, 2.2, 0.55);
        sketchLine(x + w - 60, y - 34, x + w - 40, y - 26, 2.2, 0.6);
        sketchLine(x + w - 60, y - 18, x + w - 40, y - 26, 2.2, 0.6);
      } else {
        sketchLine(ax, ay - 40, ax, ay + 40, 2.2, 0.55);
        sketchLine(ax - 8, ay + 24, ax, ay + 40, 2.2, 0.6);
        sketchLine(ax + 8, ay + 24, ax, ay + 40, 2.2, 0.6);
      }
    }

    if (variant === 'left') {
      // Top frame: Wide architectural bridge/tunnel establishing shot with lone silhouette
      const fx = 175, fy = 150, fw = 1690, fh = 550;
      hatchRect(fx, fy, fw, fh * 0.65, 13, -0.25, 0.14);
      hatchRect(fx, fy + fh * 0.65, fw, fh * 0.35, 16, 0.08, 0.12);
      // Perspective vanishing lines & steel gantry trusses
      const vx = fx + fw * 0.58, vy = fy + fh * 0.56;
      for (const px of [fx, fx + 240, fx + 520, fx + fw - 380, fx + fw]) {
        sketchLine(px, fy, vx, vy, 2.4, 0.55);
      }
      for (const py of [fy + 40, fy + 160, fy + 310]) {
        sketchLine(fx, py, fx + fw, py + 24, 2.5, 0.45);
      }
      // Gantry pillars & bridge beam
      for (const px of [fx + 140, fx + 360, fx + 1320, fx + 1540]) {
        hatchRect(px, fy + 20, 48, fh - 40, 8, 0.2, 0.38);
        sketchLine(px, fy, px, fy + fh, 3, 0.8);
      }
      sketchLine(fx, fy + 120, fx + fw, fy + 185, 5, 0.85);
      // Silhouette figure
      ctx.fillStyle = 'rgba(26,25,28,0.88)';
      ctx.beginPath();
      ctx.ellipse(vx - 12, vy + 20, 14, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(vx - 28, vy + 36, 32, 92);
      drawPanelFrame(fx, fy, fw, fh, 'right');

      // Bottom frame: Dramatic upward-looking character close-up (cinema frame 2.39:1)
      const bx = 240, by = 815, bw = 1560, bh = 445;
      hatchRect(bx, by, bw, bh, 14, 0.4, 0.11);
      // Sculpted face contour lines & shaded jaw/hair
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, bw, bh);
      ctx.clip();
      hatchRect(bx + 360, by + 60, 420, 385, 9, -0.5, 0.26);
      sketchLine(bx + 760, by + 40, bx + 980, by + 135, 4.5, 0.88); // brow
      sketchLine(bx + 980, by + 135, bx + 1090, by + 235, 3.8, 0.82); // nose bridge
      sketchLine(bx + 1090, by + 235, bx + 1030, by + 280, 3.4, 0.8);
      sketchLine(bx + 1030, by + 280, bx + 995, by + 390, 3.5, 0.78); // lips/chin
      sketchLine(bx + 780, by + 170, bx + 895, by + 150, 4.2, 0.9); // eye
      ctx.fillStyle = 'rgba(24,23,26,0.88)';
      ctx.beginPath();
      ctx.ellipse(bx + 845, by + 162, 18, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Sweeping hair strands
      for (let i = 0; i < 16; i++) {
        sketchLine(bx + 360 + i * 24, by + 20 + i * 18, bx + 690 + i * 12, by + 420, 2.8, 0.52);
      }
      ctx.restore();
      drawPanelFrame(bx, by, bw, bh, 'right');
    } else {
      // Right / turning page: 3 stacked sequence panels (lens/clock circular, over-shoulder skyline, crane rig)
      const pw = 1580, ph = 325, px = 230;
      const ys = [130, 540, 950];

      // Panel 1: Circular industrial glass portal / time motif
      hatchRect(px, ys[0], pw, ph, 11, -0.35, 0.28);
      ctx.strokeStyle = 'rgba(28,27,30,0.82)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px + pw * 0.62, ys[0] + ph * 0.5, 135, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 8; a++) {
        const rad = (a * Math.PI) / 4;
        sketchLine(
          px + pw * 0.62,
          ys[0] + ph * 0.5,
          px + pw * 0.62 + Math.cos(rad) * 135,
          ys[0] + ph * 0.5 + Math.sin(rad) * 135,
          2.6,
          0.72
        );
      }
      drawPanelFrame(px, ys[0], pw, ph, 'right');

      // Panel 2: Over-the-shoulder cityscape vista
      hatchRect(px, ys[1], pw, ph * 0.68, 15, 0.15, 0.14);
      const hy = ys[1] + ph * 0.68;
      sketchLine(px, hy, px + pw, hy, 2.5, 0.7);
      for (let bx = px + 140; bx < px + pw - 160; bx += 115) {
        const bh = 70 + ((bx * 37) % 130);
        hatchRect(bx, hy - bh, 68, bh, 9, 0.25, 0.28);
      }
      // Foreground shoulder silhouette
      ctx.fillStyle = 'rgba(30,29,33,0.9)';
      ctx.beginPath();
      ctx.ellipse(px + pw * 0.48, ys[1] + 140, 48, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(px + pw * 0.36, ys[1] + 195, 290, 130, 40);
      ctx.fill();
      drawPanelFrame(px, ys[1], pw, ph, 'down');

      // Panel 3: Studio jib / cinema camera crane setup
      hatchRect(px, ys[2], pw, ph, 14, -0.2, 0.16);
      const cx = px + pw * 0.55, cy = ys[2] + ph * 0.62;
      sketchLine(cx - 80, ys[2] + ph - 12, cx + 80, ys[2] + ph - 12, 5, 0.88);
      sketchLine(cx, ys[2] + ph - 15, cx, ys[2] + 95, 6, 0.88);
      sketchLine(cx - 210, cy - 30, cx + 320, ys[2] + 65, 5.5, 0.88);
      hatchRect(cx - 42, ys[2] + 65, 85, 58, 7, 0.3, 0.65);
      drawPanelFrame(px, ys[2], pw, ph, 'right');
    }

    // Margin scene numbers & graphite pencil smudge dust
    ctx.fillStyle = 'rgba(40,38,40,0.62)';
    ctx.font = '600 24px monospace';
    ctx.fillText(variant === 'left' ? 'SC. 01 — VISION / FRAME' : 'SC. 02 — CRAFT / SEQUENCE', 175, 92);

    return c.toDataURL('image/png');
  }, { paperB64, variant });
}

for (const v of ['left', 'right']) {
  const dataUrl = await makeSpread(v);
  writeFileSync(`${outDir}/storyboard_${v}.png`, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

await browser.close();
console.log('Generated UV textures in', outDir);
