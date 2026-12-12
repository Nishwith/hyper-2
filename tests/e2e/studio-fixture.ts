import portfolio from '../../shared/content/portfolio.json' with {type:'json'}
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { expect, test as base, type Page, type TestInfo } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const permittedPhotos = new Set(portfolio.entries.map(item => item.thumbnail))

export const test = base.extend<{localTraffic: void}>({
  localTraffic: [async ({ page, baseURL }, use) => {
    const external: string[] = []
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const address = new URL(route.request().url())
      if (address.origin === baseURL) return route.continue()
      if (route.request().resourceType() === 'image' && permittedPhotos.has(address.href)) return route.continue()
      external.push(address.origin + address.pathname)
      return route.abort()
    })
    await use()
    expect(external, 'Page attempted to load an external resource').toEqual([])
    expect(errors, 'Page script errors').toEqual([])
  }, { auto: true }],
})

export async function evidence(path: string, contents: unknown) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, JSON.stringify(contents, null, 2))
}

export function screenshots(info: TestInfo) {
  const width = info.project.use.viewport!.width
  const group = width <= 430 ? 'mobile' : width <= 1024 ? 'tablet' : 'desktop'
  return join('artifacts', 'screenshots', group, info.project.name)
}

export async function accessibility(page: Page, info: TestInfo, state: string) {
  const {violations, passes, incomplete} = await new AxeBuilder({ page }).analyze()
  await evidence(join('artifacts', 'accessibility', info.project.name, state + '.json'), {
    passes: passes.map(v => v.id),
    incomplete: incomplete.map(v => v.id),
    violations: violations.map(({id, impact, nodes}) => ({id, impact, nodes: nodes.map(n => ({target:n.target, issue:n.failureSummary}))})),
  })
  expect(violations.map(v => v.id), 'axe findings in ' + state).toEqual([])
}

export async function noOverflow(page: Page) {
  expect(await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  })).then(box => box.overflow), 'horizontal document overflow').toBeLessThanOrEqual(1)
}

export { expect }

