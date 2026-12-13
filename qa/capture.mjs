import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
const out = 'output/playwright/'
const base = process.argv[2] || 'http://127.0.0.1:4277/'
const browser = await chromium.launch()
mkdirSync(out, { recursive: true })
for (const [width, height, label] of [
  [1440, 900, 'desktop'],
  [390, 844, 'mobile'],
  [768, 1024, 'tablet'],
  [360, 800, 'phone'],
  [1280, 540, 'short'],
]) {
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: 'reduce',
    isMobile: width < 800,
  })
  p.on('pageerror', (e) => console.error(e))
  await p.goto(base)
  await p.waitForSelector('#feed')
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images, (img) => {
        img.loading = 'eager'
        return img.decode()
      }),
    )
  })
  const hero = await p.screenshot({ path: out + label + '-hero.png' })
  await sharp(hero)
    .resize(Math.min(1000, width))
    .greyscale()
    .toFile('output/' + label + '-mono.jpg')
  if (width > 1000)
    await sharp(hero)
      .resize(1024)
      .toFile('output/' + label + '-hero.jpg')
  if (width !== 360 && width !== 1280) {
    const full = await p.screenshot({
      type: 'jpeg',
      quality: 93,
      path: out + label + '-home.jpg',
      fullPage: true,
    })
    await sharp(full)
      .resize(width > 1000 ? 560 : 260)
      .toFile('output/' + label + '-layout.jpg')
    if (width === 1440 || width === 390) {
      for (const art of await p.locator('#services article').all()) {
        const id = await art.getAttribute('id')
        await art.evaluate((el) => el.scrollIntoView({ block: 'center' }))
        await art.screenshot({
          path: out + label + '-' + id + '.jpg',
          quality: 93,
        })
      }
      await p.goto(base + 'enquire/')
      await p.waitForSelector('.demo-note')
      await p.evaluate(() => document.fonts.ready)
      const img = await p.screenshot({
        path: out + label + '-enquire.jpg',
        quality: 91,
        fullPage: true,
      })
      await sharp(img)
        .resize(Math.min(800, width))
        .toFile('output/' + label + '-brief.jpg')
    }
  }
  console.log(label)
  await p.close()
}
await browser.close()
