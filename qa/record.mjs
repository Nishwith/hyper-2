import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const root = 'output/playwright/'
mkdirSync(root, { recursive: true })
const browser = await chromium.launch()
for (const [width, height, name] of [
  [1366, 768, 'desktop'],
  [390, 844, 'mobile'],
]) {
  const viewport = { width, height }
  const context = await browser.newContext({
    viewport,
    isMobile: width < 700,
    hasTouch: width < 700,
    recordVideo: { dir: root, size: viewport },
  })
  const p = await context.newPage()
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  await p.goto('http://127.0.0.1:4277/', { waitUntil: 'domcontentloaded' })
  await p.waitForSelector('.hero')
  await p.waitForTimeout(2000)
  await p.evaluate(async () => {
    const limit = document.documentElement.scrollHeight - innerHeight
    const duration = limit / (innerWidth > 800 ? 0.38 : 0.32)
    let elapsed=0, last=performance.now()
    await new Promise((resolve) =>
      requestAnimationFrame(function next(now) {
        elapsed+=Math.min(45, Math.max(0,now-last)); last=now; const t = Math.min(1,elapsed/duration)
        const value =
          t < 0.05
            ? 10 * t * t
            : t > 0.95
              ? 0.95 - 10 * (1 - t) ** 2
              : t - 0.025
        scrollTo(0, (limit * value) / 0.95)
        if (t < 1) requestAnimationFrame(next)
        else resolve()
      }),
    )
  })
  await p.waitForTimeout(1500)
  const v = p.video()
  await context.close()
  await v.saveAs(root + name + '-scroll.webm')
  await v.delete()
  console.log(name, errors)
}
await browser.close()

