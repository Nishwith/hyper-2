import { join } from 'node:path'
import { expect, screenshots, test } from './studio-fixture'

test('opening and continuous cinematic journey @capture', async ({page}, info) => {
  test.skip(!['1440x900','390x844'].includes(info.project.name), 'Representative desktop and mobile recordings.')
  test.setTimeout(75000)
  await page.goto('/', {waitUntil:'domcontentloaded'})
  const folder = screenshots(info)
  const start = Date.now()
  for (const time of [0, 500, 1050, 1600, 2200]) {
    await page.waitForTimeout(Math.max(1, start + time - Date.now()))
    await page.screenshot({ path:join(folder,'opening','frame-' + time + '.png') })
  }
  await expect(page.locator('.opening')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.screenshot({ path:join(folder,'scroll-00-hero.png') })
  const desktop = info.project.name === '1440x900'
  if (desktop) {
    const hero = page.locator('.hero-plate')
    const readTransform = () => hero.evaluate(el => { const value = getComputedStyle(el).transform; return new DOMMatrix(value === 'none' ? undefined : value).toFloat64Array().join(',').split(',').map(Number) })
    const initial = await readTransform()
    await page.evaluate(() => window.scrollTo(0, 440))
    await page.waitForTimeout(420)
    await page.screenshot({path:join(folder,'scroll-01-photographs.png')})
    const transformed = await hero.evaluate(el => getComputedStyle(el).transform)
    expect(transformed).not.toBe('none')
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(500)
    await expect.poll(async () => Math.max(...(await readTransform()).map((value, i) => Math.abs(value - initial[i])))).toBeLessThan(1)
    await page.evaluate(async () => {
      const end = document.documentElement.scrollHeight - innerHeight
      const start = performance.now()
      await new Promise<void>(resolve => {
        function step(time: number) {
          const progress = Math.min((time - start) / 24500, 1)
          window.scrollTo(0, end * progress)
          if (progress < 1) requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      })
    })
    await page.waitForTimeout(400)
  }
  for (const id of ['about','service-01','service-02','service-03','service-04','service-05','service-06','audience-title','feed','brands-title','founders','process','final-title']) {
    await page.locator('#' + id).evaluate(el => el.scrollIntoView({block:'start'}))
    await page.waitForTimeout(430)
    await page.screenshot({path:join(folder,'scroll-' + id + '.png')})
  }
  if (desktop) {
    const source = page.locator('.film-frame a').last()
    await source.focus()
    await expect(source).toBeInViewport({ratio:.7})
  }
})

test('poster failure preserves hero navigation and 200% reflow', async ({page}, info) => {
  test.skip(info.project.name !== '1440x900', 'Desktop reflow checked once.')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('https://hyperdrivexmedia.com/img/ig/**', route => route.abort())
  await page.goto('/')
  await expect(page.locator('.cinema-hero h1')).toBeVisible()
  await page.screenshot({path:join(screenshots(info),'media-fallback.png')})
  await page.locator('.cinema-hero a[href="/enquire/"]').click()
  await expect(page.locator('form')).toBeVisible()
  await page.setViewportSize({width:720,height:450})
  for (const path of ['/','/enquire/']) {
    await page.goto(path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
    await page.screenshot({path:join(screenshots(info),path==='/'?'reflow-home.png':'reflow-enquiry.png')})
  }
})
