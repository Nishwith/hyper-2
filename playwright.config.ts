import { defineConfig } from '@playwright/test'
import { developmentPort } from './ports.ts'

const baseURL = 'http://127.0.0.1:' + developmentPort
const viewports = [[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[768,1024],[430,932],[390,844],[360,800]]
const visual = process.env.HXM_VISUAL_BASELINES === '1'

export default defineConfig({
  testDir: './tests',
  testIgnore: visual ? [] : ['**/visual/**'],
  outputDir: 'artifacts/test-results',
  snapshotPathTemplate: '{configDir}/artifacts/baselines/{projectName}/{testFilePath}/{arg}{ext}',
  reporter: 'list',
  workers: 2,
  use: {
    baseURL,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },
  projects: viewports.map(([width, height]) => ({
    name: width + 'x' + height,
    use: { viewport: { width, height }, hasTouch: width <= 430, isMobile: width <= 430 },
  })),
  webServer: { command: 'npm run dev', url: baseURL, reuseExistingServer: true },
})
