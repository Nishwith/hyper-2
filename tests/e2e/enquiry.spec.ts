import {join} from 'node:path'
import {budgets, enquiryServices, industries, reelOptions, timelines} from '../../shared/enquiry'
import {accessibility, expect, noOverflow, screenshots, test} from './studio-fixture'

test('three-step enquiry validates, retains answers, retries and confirms in demo', async ({page}, info) => {
  test.setTimeout(80000)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/enquire/')
  const form = page.locator('form')
  const submit = form.locator('button[type="submit"]')
  await submit.click()
  await expect(form.locator('[name="name"]')).toBeFocused()
  await expect(form.locator('[name="name"]')).toHaveAttribute('aria-invalid','true')
  const values = {name:'Local Browser Test',brand:'Example Studio',phone:'+12025550101',email:'qa@example.invalid'}
  for (const [key,value] of Object.entries(values)) await form.locator('[name="'+key+'"]').fill(value)
  await form.locator('[name="industry"]').selectOption(industries[0])
  await submit.click()
  await expect(form.locator('[name="services"]')).toHaveCount(enquiryServices.length)
  await form.getByRole('button',{name:/back/i}).click()
  await expect(form.locator('[name="brand"]')).toHaveValue(values.brand)
  await submit.click()
  await form.locator('[name="services"]').first().check()
  await form.locator('[name="challenge"]').fill('Review the new campaign direction with our team.')
  await form.locator('[name="budget"]').selectOption(budgets[0])
  await form.locator('[name="reels"]').selectOption(reelOptions[0])
  const primary = ['1440x900','390x844'].includes(info.project.name)
  if (primary) {
    await noOverflow(page)
    await accessibility(page,info,'enquiry-services')
  }
  await submit.click()
  const consent = form.locator('[name="consent"]')
  await submit.click()
  await expect(consent).toBeFocused()
  await consent.check()
  await form.locator('[name="timeline"][value="'+timelines[0]+'"]').check()
  let attempts = 0
  const keys: string[] = []
  await page.route('**/api/enquiry', async route => {
    if (route.request().method() !== 'POST') return route.fallback()
    ++attempts
    keys.push(route.request().headers()['idempotency-key'])
    expect(route.request().postDataJSON().enquiry.email).toBe(values.email)
    if (attempts === 1) return route.fulfill({status:503,json:{message:'Preview service briefly unavailable. Retry this enquiry.',code:'temporary'}})
    return route.fulfill({status:200,json:{ok:true,mode:'demo',id:keys[0]}})
  })
  await submit.click()
  await expect(page.getByRole('alert').filter({hasText:'briefly unavailable'})).toBeVisible()
  await expect(consent).toBeChecked()
  if (primary) {
    await accessibility(page,info,'enquiry-retry')
    await page.screenshot({path:join(screenshots(info),'enquiry-retry.png')})
  }
  await submit.click()
  const receipt = page.getByRole('heading',{name:/completed the demo/i})
  await expect(receipt).toBeVisible()
  await expect(receipt).toBeFocused()
  expect(keys).toHaveLength(2)
  expect(keys[1]).toBeTruthy()
  expect(keys[1]).toBe(keys[0])
  if (primary) {
    await accessibility(page,info,'enquiry-receipt')
    await page.screenshot({path:join(screenshots(info),'enquiry-receipt.png')})
  }
})

