import { expect, test } from './studio-fixture'
import type { Page } from '@playwright/test'

async function readStage(page: Page, stageId: string) {
  return page.evaluate((sid) => {
    const wrap = document.querySelector<HTMLElement>(`[data-stage-id="${sid}"]`)
    const canvas = wrap?.querySelector<HTMLCanvasElement>('canvas')
    const poster = wrap?.querySelector<HTMLImageElement>('.sequence-poster')
    if (!wrap || !canvas) return null
    const ctx = canvas.getContext('2d')!
    const w = canvas.width
    const h = canvas.height
    const data = ctx.getImageData(Math.floor(w * 0.2), Math.floor(h * 0.2), Math.floor(w * 0.6), Math.floor(h * 0.6)).data
    let digest = 0
    for (let i = 0; i < data.length; i += 96) {
      digest = (digest * 31 + data[i] + data[i + 1] * 5 + data[i + 2] * 11) >>> 0
    }
    return {
      ready: wrap.dataset.canvasReady,
      req: Number(wrap.dataset.requestedFrame),
      drawn: wrap.dataset.drawnFrame === 'poster' ? -1 : Number(wrap.dataset.drawnFrame),
      seg: wrap.dataset.activeSegment,
      cw: canvas.width,
      ch: canvas.height,
      posterOpacity: poster ? Number(getComputedStyle(poster).opacity) : -1,
      digest,
    }
  }, stageId)
}

test('runtime sequence playback forward, reverse, continuity and fallback', async ({ page }, info) => {
  test.skip(!['1440x900', '1280x720', '390x844'].includes(info.project.name), 'Targeted desktop, short-height laptop and mobile runtime playback check.')
  test.setTimeout(90000)

  const frameStatuses: Array<{ url: string; status: number }> = []
  page.on('response', (res) => {
    if (res.url().includes('/assets/cinematic/sequences/')) {
      frameStatuses.push({ url: res.url(), status: res.status() })
    }
  })

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(2300) // allow opening to resolve naturally

  // Hero frame 0 rendered on Canvas, hiding underlying poster once drawn
  const optics = page.locator('[data-stage-id="optics"]')
  await expect(optics).toHaveAttribute('data-canvas-ready','true',{timeout:20000})
  await expect(optics).toHaveAttribute('data-drawn-frame','0')
  await expect(optics.locator('.sequence-poster')).toHaveCSS('opacity','0')
  const heroStage = await readStage(page, 'optics')
  expect(heroStage).toBeTruthy()
  expect(heroStage!.ready).toBe('true')
  expect(heroStage!.drawn).toBe(0)
  expect(heroStage!.seg).toBe('camera')
  expect(heroStage!.posterOpacity).toBe(0)

  // Verify frame URLs loaded with HTTP 200 (and mobile variant used on 390x844)
  const expectedMobile = info.project.name === '390x844'
  expect(frameStatuses.length).toBeGreaterThan(0)
  expect(frameStatuses.every((r) => r.status === 200)).toBe(true)
  expect(frameStatuses.some((r) => r.url.includes(expectedMobile ? '-mobile/' : '/camera/'))).toBe(true)

  const metrics = await page.evaluate(() => {
    const o = document.querySelector('.optics-track')!.getBoundingClientRect()
    const n = document.querySelector('.notebook-track')!.getBoundingClientRect()
    return { vh: window.innerHeight, opticsH: o.height, nbTop: n.top + window.scrollY, nbH: n.height }
  })
  const maxOptics = metrics.opticsH - metrics.vh

  // Slow scroll through camera rotation -> detach -> exploded-lens (Beyond the lens)
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(maxOptics * 0.22))
  await page.waitForTimeout(350)
  await expect.poll(async () => (await readStage(page, 'optics'))?.drawn ?? -1).toBeGreaterThan(heroStage!.drawn)
  const midCam = await readStage(page, 'optics')
  expect(midCam!.req).toBeGreaterThan(heroStage!.req)
  expect(midCam!.drawn).toBeGreaterThan(heroStage!.drawn)
  expect(midCam!.digest).not.toBe(heroStage!.digest)

  await page.evaluate((y) => window.scrollTo(0, y), Math.round(maxOptics * 0.7))
  await page.waitForTimeout(450)
  await expect.poll(async () => (await readStage(page, 'optics'))?.drawn ?? -1).toBeGreaterThan(30)
  const exploded = await readStage(page, 'optics')
  expect(exploded!.seg).toBe('exploded-lens')
  expect(exploded!.drawn).toBeGreaterThan(30)
  expect(exploded!.digest).not.toBe(midCam!.digest)

  // Rapid scroll straight to Notebook chapter and test closed -> opening -> open states
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(metrics.nbTop - metrics.vh * 0.63))
  await page.waitForTimeout(380)
  await expect.poll(async () => (await readStage(page, 'notebook'))?.ready).toBe('true')
  const nbEarly = await readStage(page, 'notebook')
  expect(nbEarly!.ready).toBe('true')
  expect(nbEarly!.seg).toBe('notebook')
  expect(nbEarly!.posterOpacity).toBe(0)

  await page.evaluate((y) => window.scrollTo(0, y), Math.round(metrics.nbTop + Math.max(80, (metrics.nbH - metrics.vh) * 0.82)))
  await page.waitForTimeout(450)
  await expect.poll(async () => (await readStage(page, 'notebook'))?.drawn ?? -1).toBeGreaterThan(nbEarly!.drawn)
  const nbLate = await readStage(page, 'notebook')
  expect(nbLate!.drawn).toBeGreaterThan(nbEarly!.drawn)
  expect(nbLate!.digest).not.toBe(nbEarly!.digest)

  // Reverse scroll all the way back to top and assert frame index drops cleanly to 0
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(450)
  await expect.poll(async () => (await readStage(page, 'optics'))?.drawn).toBe(0)
  const reversed = await readStage(page, 'optics')
  expect(reversed!.drawn).toBe(0)
  expect(reversed!.seg).toBe('camera')
  expect(reversed!.digest).toBe(heroStage!.digest)

  await expect(page.getByRole('button', { name: /^(Pause|Play) motion$/i })).toHaveCount(0)

  // Direct anchor links & reload midway through Beyond the Lens
  const menu = page.getByRole('button', { name: 'Open menu', exact: true })
  if (await menu.isVisible()) await menu.click()
  await page.locator('header a[href="/#about"]').click()
  await page.waitForTimeout(450)
  await expect.poll(async () => (await readStage(page, 'optics'))?.drawn ?? -1).toBeGreaterThan(28)
  const aboutStage = await readStage(page, 'optics')
  expect(aboutStage!.seg).toBe('exploded-lens')
  expect(aboutStage!.drawn).toBeGreaterThan(28)

  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(550)
  await expect.poll(async () => (await readStage(page, 'optics'))?.ready).toBe('true')
  const postReload = await readStage(page, 'optics')
  expect(postReload!.ready).toBe('true')
})

test('reduced motion preserves poster and visible layout', async ({ page }, info) => {
  test.skip(info.project.name !== '1440x900', 'Check reduced motion once on desktop.')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(450)
  const stage = await readStage(page, 'optics')
  expect(stage!.posterOpacity).toBe(1)
  await expect(page.locator('#about-static-title')).toBeVisible()
})
