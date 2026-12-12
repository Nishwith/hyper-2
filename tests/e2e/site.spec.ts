import {createHash, randomUUID} from 'node:crypto'
import {join} from 'node:path'
import services from '../../shared/content/services.json' with { type: "json" }
import founders from '../../shared/content/founders.json' with { type: "json" }
import portfolio from '../../shared/content/portfolio.json' with { type: "json" }
import brands from '../../shared/content/brands.json' with { type: "json" }
import processSteps from '../../shared/content/process.json' with { type: "json" }
import contact from '../../shared/content/contact.json' with { type: "json" }
import {budgets, enquiryServices, industries} from '../../shared/enquiry'
import {accessibility, evidence, expect, noOverflow, screenshots, test} from './studio-fixture'

test('layout, source content, photography, links and accessibility', async ({page, request}, info) => {
  test.setTimeout(80000)
  await page.emulateMedia({ reducedMotion:'reduce' })
  expect((await page.goto('/'))?.status()).toBe(200)
  const title = page.locator('h1')
  await expect(title).toBeVisible()
  expect((await title.innerText()).replace(/\s+/g,'').toLowerCase()).toBe('wemakebrandsimpossibletoignore.')
  const logo = '/assets/branding/hxm-mark.svg'
  const logoData = await (await request.get(logo)).body()
  expect(createHash('sha256').update(logoData).digest('hex')).toBe('40ea47c6f54ef2697f049851550e2c61d09cddae495d1801ba956dedfa5893f7')
  await expect(page.locator('header img[src="'+logo+'"]').first()).toBeVisible()
  await noOverflow(page)
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.screenshot({path:join(screenshots(info),'hero.png')})
  const region = page.locator('.cinema-hero')
  const ctas = region.locator('a[href="/enquire/"],a[href="#feed"],a[href="/#feed"]')
  expect(await ctas.count()).toBeGreaterThanOrEqual(1)
  for (const cta of await ctas.all()) {
    const box = await cta.boundingBox()
    expect(box).toBeTruthy()
    if ([1280,1366,1440].includes(page.viewportSize()!.width)) {
      expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height)
    }
  }
  const main = page.getByRole('main')
  for (const {name} of [...services.entries,...founders.entries,...brands.entries,...processSteps.entries]) {
    await expect(main).toContainText(name)
  }
  for (const post of portfolio.entries) await expect(main.locator('a[href="'+post.url+'"]').first()).toBeAttached()
  for (const founder of founders.entries) {
    const image = main.locator('img[src="'+founder.asset+'"]')
    await image.scrollIntoViewIfNeeded()
    expect(await image.evaluate(async img => {
      const el = img as HTMLImageElement
      await el.decode()
      return [el.naturalWidth, el.naturalHeight]
    })).toEqual([founder.width, founder.height])
    await expect(main).toContainText(founder.bio)
  }
  for (const href of ['mailto:'+contact.entries[0].email,contact.entries[0].instagram,contact.entries[0].whatsapp]) {
    await expect(page.locator('a[href="'+href+'"]').first()).toBeAttached()
  }
  const missing = await page.locator('a[href^="#"]').evaluateAll(links => links.map(el=>el.getAttribute('href')!).filter(href=>href.length<2 || !document.getElementById(decodeURIComponent(href.slice(1)))))
  expect(missing).toEqual([])
  const float = page.locator('.whatsapp-float')
  await expect(float).toHaveCSS('position','fixed')
  await expect(float).toContainText(/WhatsApp/i)
  const bounds = await float.boundingBox()
  expect(bounds).toBeTruthy()
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height)
  await page.evaluate(() => window.scrollTo(0,0))
  await page.screenshot({path:join(screenshots(info),'home-full.png'),fullPage:true})
  await accessibility(page,info,'home')
  await page.goto('/enquire/')
  await expect(page.locator('form')).toBeVisible()
  await noOverflow(page)
  await page.screenshot({path:join(screenshots(info),'enquiry.png'),fullPage:true})
  await accessibility(page,info,'enquiry-start')
})

test('navigation, mobile menu focus and reduced motion', async ({page},info) => {
  test.setTimeout(60000)
  await page.goto('/')
  await page.waitForTimeout(2400)
  await expect(page.getByRole('button',{name:/^(Pause|Play) motion$/i})).toHaveCount(0)
  const menu = page.getByRole('button',{name:'Open menu',exact:true})
  if (await menu.isVisible()) {
    await menu.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button',{name:'Close menu'})).toHaveAttribute('aria-expanded','true')
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    await expect(menu).toHaveAttribute('aria-expanded','false')
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link',{name:/skip.*(main|content)/i})
  await expect(skip).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  const firstEnquiry = page.locator('.cinema-hero a[href="/enquire/"]').first()
  await firstEnquiry.click()
  await expect(page).toHaveURL(/\/enquire\/$/)
  await evidence(join('artifacts','accessibility',info.project.name,'navigation.json'),{keyboardSkip:true,reducedMotion:true,mobileMenu:info.project.use.viewport!.width <=430?'mobile focus return tested':'responsive navigation exercised'})
})

test('local API rejects invalid payload and returns a forced-demo receipt', async ({request}) => {
  expect(await (await request.get('/api/enquiry')).json()).toEqual({mode:'demo'})
  expect((await request.post('/api/enquiry',{headers:{'Idempotency-Key':randomUUID()},data:{enquiry:{}}})).status()).toBe(422)
  const id = randomUUID()
  const sample = {name:'Layout Test',brand:'Example',phone:'+12025550101',email:'qa@example.invalid',industry:industries[0],services:[enquiryServices[0]],challenge:'Test preview behaviour',budget:budgets[0],consent:true}
  const response = await request.post('/api/enquiry',{headers:{'Idempotency-Key':id},data:{enquiry:sample}})
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ok:true,mode:'demo',id})
})
