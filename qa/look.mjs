import { chromium } from 'playwright'
import sharp from 'sharp'
const browser = await chromium.launch()
const page = await browser.newPage({ reducedMotion: 'reduce' })
page.on('pageerror', console.log)
await page.goto('http://127.0.0.1:4177/')
await page.waitForSelector('.hero')
for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [768, 1024],
  [1366, 650],
  [320, 568],
]) {
  await page.setViewportSize({ width, height })
  await page.evaluate(() => document.fonts.ready)
  const shot = await page.screenshot()
  await sharp(shot)
    .resize(Math.min(width, 1000))
    .toFile('output/h' + width + '.jpg')
}
await browser.close()
