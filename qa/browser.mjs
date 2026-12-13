import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { steps } from '../shared/enquiry.ts'

const base = 'http://127.0.0.1:4277/'
const output = new URL('../output/playwright/checks/', import.meta.url)
mkdirSync(output, { recursive: true })
const data = (name) =>
  JSON.parse(
    readFileSync(
      new URL('../shared/content/' + name + '.json', import.meta.url),
    ),
  ).entries
const contact = data('contact')[0]
const viewports = [
  [390, 844],
  [1440, 900],
  [320, 640],
  [360, 800],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [1280, 540],
  [1366, 600],
]
const browser = await chromium.launch()
const report = {
  base,
  date: new Date().toISOString(),
  browser: browser.version(),
  logoSHA256: createHash('sha256')
    .update(
      readFileSync(
        new URL('../public/assets/branding/hxm-mark.svg', import.meta.url),
      ),
    )
    .digest('hex'),
  reducedMotion: 'reduce',
  layouts: [],
  journeys: [],
  axe: {},
  errors: [],
}
function check(condition, message) {
  if (!condition) report.errors.push(message)
}
const normalize = (s) =>
  s.replace(/\s+/gu, '').replace(/’/g, "'").replace(/‑/g, '-')
// Captured from the original app's public/hxm-mark.svg. Keep this test self-contained.
check(
  report.logoSHA256 ===
    '40ea47c6f54ef2697f049851550e2c61d09cddae495d1801ba956dedfa5893f7',
  'Original logo bytes changed',
)

async function scan(page, name) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  report.axe[name] = {
    version: result.testEngine.version,
    passingRules: result.passes.length,
    manualReview: result.incomplete.map((rule) => rule.id),
    violations: result.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      nodes: nodes.map(({ target, failureSummary }) => ({
        target,
        failureSummary,
      })),
    })),
  }
  check(
    !result.violations.length,
    name + ' axe failures: ' + result.violations.map((v) => v.id).join(', '),
  )
}

async function layout(page, route) {
  await page.goto(base + route)
  await page.locator(route ? '.demo-note' : '.hero .actions').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const size = await page.evaluate(async () => {
    const dock = document.querySelector('.contact-dock a')
    const bounds = (node) => {
      const { x, y, width, height, right, bottom } =
        node.getBoundingClientRect()
      return { x, y, width, height, right, bottom }
    }
    const start = bounds(dock)
    const actions = [...document.querySelectorAll('.hero .actions a')].map(
      bounds,
    )
    const headings = [...document.querySelectorAll('main h1,main h2,main h3')]
      .filter(
        (el) =>
          el.offsetWidth &&
          (bounds(el).x < -1 || bounds(el).right > innerWidth + 1),
      )
      .map((el) => el.textContent)
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'instant',
    })
    await frame()
    const end = bounds(dock)
    window.scrollTo({ top: 0, behavior: 'instant' })
    await frame()
    return {
      width: innerWidth,
      height: innerHeight,
      path: location.pathname,
      pageWidth: document.documentElement.scrollWidth,
      headings,
      actions,
      start,
      end,
      animations: document
        .getAnimations()
        .filter(
          (a) =>
            a.playState === 'running' && a.effect.getTiming().duration > 50,
        ).length,
    }
  })
  report.layouts.push(size)
  const { width, height, path, pageWidth, headings, actions, start, end } = size
  const label = path + ' ' + width + '×' + height
  check(
    await page.locator('header img[src$="hxm-mark.svg"]').first().isVisible(),
    label + ' original header mark',
  )
  check(
    pageWidth <= width && !headings.length,
    label + ' overflow ' + headings.join(', '),
  )
  check(!size.animations, label + ' animations under reduced motion')
  check(
    start.right <= width &&
      start.bottom <= height &&
      start.x > width / 2 &&
      start.y > height / 2 &&
      Math.abs(start.y - end.y) < 1 &&
      Math.abs(start.x - end.x) < 1,
    label + ' WhatsApp position',
  )
  const dock = page.locator('.contact-dock a')
  check(
    (await dock.getAttribute('href')) === contact.whatsapp &&
      (await dock.innerText()).includes('WhatsApp'),
    label + ' WhatsApp destination or label',
  )
  if (!route) {
    check(
      actions.length >= 2 &&
        actions.every(
          (a) =>
            a.width > 0 &&
            a.y >= 0 &&
            a.bottom <= height + 1 &&
            a.x >= 0 &&
            a.right <= width &&
            (a.bottom <= start.y || a.right <= start.x),
        ),
      label + ' hero action bounds',
    )
  }
}

async function navigate(page, hash) {
  const toggle = page.locator('header button[aria-expanded]').first()
  if (await toggle.isVisible()) {
    await toggle.press('Enter')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    await page.keyboard.press('Escape')
    await page.locator('header button[aria-expanded=false]:focus').waitFor()
    await toggle.press('Enter')
  }
  await page
    .locator('header nav a[href$="#' + hash + '"]:visible')
    .first()
    .press('Enter')
  await page.waitForURL(base + '#' + hash)
  await page.locator('#'+hash).waitFor()
  await page.waitForFunction((id) => {
    const top = document.getElementById(id)?.getBoundingClientRect().top
    return top >= -2 && top < innerHeight / 2
  }, hash)
}

async function home(page, width) {
  const label = 'Home ' + width
  await page.keyboard.press('Tab')
  assert.equal(
    await page.locator(':focus').getAttribute('href'),
    '#main-content',
  )
  await page.keyboard.press('Enter')
  await page.locator('#main-content:focus').waitFor()
  await navigate(page, 'services')
  const sections = page.locator('#services article')
  assert.equal(await sections.count(), 6)
  const hiddenHeadings = await page
    .locator('main h1,main h2,main h3')
    .evaluateAll((nodes) =>
      nodes
        .filter(
          (node) =>
            !node.checkVisibility({
              opacityProperty: true,
              visibilityProperty: true,
            }),
        )
        .map((node) => node.textContent),
    )
  check(
    !hiddenHeadings.length,
    label + ' headings hidden in reduced motion ' + hiddenHeadings.join(', '),
  )
  for (const [i, service] of data('services').entries()) {
    const text = normalize(await sections.nth(i).textContent())
    for (const s of [service.name, service.description])
      check(text.includes(normalize(s)), label + ' missing ' + s)
  }
  const copy = normalize(await page.locator('body').textContent())
  for (const key of ['founders', 'brands', 'process', 'statistics']) {
    for (const item of data(key)) {
      for (const value of [
        item.displayedSourceName ?? item.name,
        item.bio,
        item.role,
        item.description,
        item.value,
      ]) {
        if (value)
          check(copy.includes(normalize(value)), label + ' missing ' + value)
      }
    }
  }
  check(
    normalize(await page.locator('h1').textContent()) ===
      normalize(data('agency')[0].hero),
    label + ' original headline',
  )
  for (const s of [
    'Strategy meets creativity. We help businesses and founders build brands people notice, remember and trust.',
    'Ready to go hyperdrive?',
  ]) {
    check(copy.includes(normalize(s)), label + ' missing ' + s)
  }
  const hrefs = await page
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.href))
  for (const href of [
    contact.instagram,
    contact.tel,
    'mailto:' + contact.email,
    base + 'enquire/',
  ]) {
    check(hrefs.includes(href), label + ' missing destination ' + href)
  }
  const broken = await page.evaluate(() =>
    [...document.links]
      .filter(
        (link) =>
          link.origin === location.origin &&
          link.pathname === '/' &&
          link.hash &&
          !document.getElementById(link.hash.slice(1)),
      )
      .map((link) => link.hash),
  )
  check(!broken.length, label + ' broken anchors ' + broken.join(', '))
  await navigate(page, 'feed')
  const links = page.locator('#feed .rail a')
  assert.equal(await links.count(), 9)
  const rail = page.locator('#feed .rail')
  await page.getByRole('button', { name: 'Next work' }).click()
  await page.waitForFunction(
    () => document.querySelector('#feed .rail').scrollLeft > 1,
  )
  await page.getByRole('button', { name: 'Previous work' }).click()
  await page.waitForFunction(
    () => document.querySelector('#feed .rail').scrollLeft < 1,
  )
  const projects = []
  for (const [i, project] of data('portfolio').entries()) {
    const link = links.nth(i)
    check(
      (await link.getAttribute('href')) === project.url,
      label + ' project destination ' + project.code,
    )
    await link.scrollIntoViewIfNeeded()
    const image = link.locator('img')
    const size = await image.evaluate(async (img) => {
      await img.decode()
      return {
        path: img.currentSrc,
        width: img.clientWidth,
        height: img.clientHeight,
        fit: getComputedStyle(img).objectFit,
      }
    })
    projects.push(size)
    check(
      size.path.includes(project.code) &&
        size.fit === 'cover' &&
        Math.abs(size.width - (size.height * 9) / 16) < 2 &&
        (await image.isVisible()),
      label + ' project image ' + project.code,
    )
  }
  await rail.evaluate((el) => el.scrollTo({ left: 0, behavior: 'instant' }))
  const faces = page.locator('#founders img')
  assert.equal(await faces.count(), 2)
  await faces.first().scrollIntoViewIfNeeded()
  const portraits = await faces.evaluateAll((images) =>
    Promise.all(
      images.map(async (img) => {
        await img.decode()
        return {
          path: img.getAttribute('src'),
          width: img.clientWidth,
          height: img.clientHeight,
        }
      }),
    ),
  )
  for (const [i, founder] of data('founders').entries()) {
    const photo = portraits[i]
    check(
      photo.path === founder.asset &&
        photo.height > 0 &&
        photo.width === portraits[0].width &&
        photo.height === portraits[0].height,
      label + ' founder portrait ' + founder.name,
    )
  }
  await page.evaluate(() => scrollTo(0, 0))
  await scan(page, label)
  report.journeys.push({
    label,
    keyboard: ['skip', 'services', 'feed'],
    projects,
    portraits,
  })
}

async function form(page, width) {
  const label = 'Enquiry ' + width
  const next = page.locator('form [type=submit]')
  async function questions(step) {
    const text = normalize(await page.locator('form').textContent())
    for (const item of data('enquiry').filter((q) =>
      steps[step].fields.includes(q.key),
    )) {
      for (const value of [item.question, ...(item.options ?? [])]) {
        check(
          text.includes(normalize(value)),
          label + ' missing question or option ' + value,
        )
      }
    }
  }
  await questions(0)
  await next.click()
  await page.locator('#name[aria-invalid=true]:focus').waitFor()
  await scan(page, label + ' validation')
  for (const [key, value] of Object.entries({
    name: 'Test Person',
    brand: 'Example',
    phone: '+919000000000',
    email: 'test@example.com',
  }))
    await page.locator('#' + key).fill(value)
  await page.locator('#industry').selectOption({ index: 1 })
  await next.click()
  await page.locator('#challenge').waitFor()
  await questions(1)
  await next.click()
  await page.locator('#services-error').waitFor()
  await page.locator('[name=services]').first().check()
  await page.locator('#challenge').fill('Demo check')
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  assert.equal(await page.locator('#brand').inputValue(), 'Example')
  await next.click()
  assert.equal(await page.locator('#challenge').inputValue(), 'Demo check')
  await scan(page, label + ' services')
  await next.click()
  await page.locator('[name=consent]').waitFor()
  await questions(2)
  await next.click()
  await page.locator('#consent-error').waitFor()
  await page.locator('[name=consent]').check()
  await page.route(
    base + 'api/enquiry',
    (route) =>
      route.fulfill({
        status: 503,
        json: { message: 'Simulated failure' },
      }),
    { times: 1 },
  )
  await next.click()
  await page.locator('.form-error:focus').waitFor()
  assert.equal(
    await page.locator('.form-error').textContent(),
    'Simulated failure',
  )
  await scan(page, label + ' failure')
  const receipt = page.waitForResponse(
    (r) => r.url() === base + 'api/enquiry' && r.request().method() === 'POST',
  )
  await next.click()
  const { ok, mode } = await (await receipt).json()
  assert(ok && mode === 'demo')
  await page.locator('.form-success h2:focus').waitFor()
  await scan(page, label + ' demo receipt')
  await navigate(page, 'feed')
  report.journeys.push({
    label,
    mode,
    back: true,
    invalidSteps: 3,
    mockFailure: 503,
    retry: 'success',
    crossPageNavigation: '#feed',
  })
}

try {
  for (const [width, height] of viewports) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width <= 768,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(16000)
    page.on('pageerror', (error) =>
      report.errors.push(width + ' ' + error.message),
    )
    page.on('requestfailed', (request) => {
      if (!request.failure().errorText.includes('ABORTED'))
        report.errors.push(width + ' request failure ' + request.url())
    })
    for (const route of ['', 'enquire/']) {
      try {
        await layout(page, route)
        if (width === 390 || width === 1440) {
          await (route ? form : home)(page, width)
        }
      } catch (error) {
        report.errors.push(width + ' /' + route + ' ' + error.stack)
      }
    }
    await context.close()
  }
} finally {
  await browser.close()
  writeFileSync(new URL('report.json', output), JSON.stringify(report, null, 2))
  console.log({
    layouts: report.layouts.length,
    journeys: report.journeys.length,
    scans: Object.keys(report.axe).length,
    errors: report.errors,
  })
}
if (report.errors.length) process.exitCode = 1

