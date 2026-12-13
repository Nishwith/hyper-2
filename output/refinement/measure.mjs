import { chromium } from 'playwright'
import fs from 'node:fs'
const browser = await chromium.launch()
const results = []
for (const [width, height, cpu] of [
  [1440, 900, 1],
  [390, 844, 4],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 500,
    hasTouch: width < 500,
  })
  const client = await page.context().newCDPSession(page)
  await client.send('Network.enable')
  await client.send('Network.setCacheDisabled', { cacheDisabled: true })
  if (cpu > 1) {
    await client.send('Emulation.setCPUThrottlingRate', { rate: cpu })
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 100,
      downloadThroughput: 500000,
      uploadThroughput: 125000,
    })
  }
  await page.addInitScript(() => {
    window.lab = { cls: 0, longTasks: 0, worstTask: 0 }
    for (const type of [
      'largest-contentful-paint',
      'layout-shift',
      'longtask',
      'event',
    ]) {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (type === 'largest-contentful-paint') {
            lab.lcp = e.startTime
            lab.element = e.element?.tagName
          }
          if (type === 'layout-shift' && !e.hadRecentInput) lab.cls += e.value
          if (type === 'longtask') {
            lab.longTasks++
            lab.worstTask = Math.max(lab.worstTask, e.duration)
          }
          if (type === 'event' && e.interactionId)
            lab.slowestInteraction = Math.max(
              lab.slowestInteraction || 0,
              e.duration,
            )
        }
      }).observe({ type, buffered: true, durationThreshold: 16 })
    }
  })
  await page.goto('http://127.0.0.1:4277/', { timeout: 90000 })
  await page.waitForTimeout(1700)
  const metrics = await page.evaluate(() => ({
    ...lab,
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    transfer: performance
      .getEntriesByType('resource')
      .reduce((n, r) => n + r.transferSize, 0),
  }))
  await page.locator('.hero .work-link').click()
  await page.waitForTimeout(500)
  const interaction = await page.evaluate(
    () =>
      lab.slowestInteraction ?? 'below event reporting threshold or unreported',
  )
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(400)
  const scroll = await page.evaluate(async () => {
    const dt = [],
      dock = document.querySelector('.whatsapp'),
      pos = dock.getBoundingClientRect().y
    let drift = 0
    const start = performance.now()
    let last = start
    await new Promise((resolve) =>
      requestAnimationFrame(function frame(t) {
        const elapsed = t - start
        if (t > last) dt.push(t - last)
        last = t
        window.scrollTo(
          0,
          Math.max(0, elapsed / 6000) *
            Math.min(4600, document.body.scrollHeight - innerHeight),
        )
        drift = Math.max(drift, Math.abs(dock.getBoundingClientRect().y - pos))
        if (elapsed < 6000) requestAnimationFrame(frame)
        else resolve()
      }),
    )
    return {
      frames: dt.length,
      over33ms: dt.filter((v) => v > 33.4).length,
      estimatedMissed60HzFrames: dt.reduce(
        (n, v) => n + Math.max(0, Math.round(v / 16.667) - 1),
        0,
      ),
      worstGap: Math.max(...dt),
      drift,
    }
  })
  const entry = {
    browser: browser.version(),
    width,
    height,
    cpu,
    network: cpu === 1 ? 'localhost' : '100ms 4Mbps down 1Mbps up',
    metrics,
    interaction,
    scroll,
  }
  results.push(entry)
  console.log(entry)
  fs.writeFileSync(
    'output/refinement/performance.json',
    JSON.stringify(results, null, 2),
  )
  await page.close()
}
await browser.close()

