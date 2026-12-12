import { defineConfig } from '@playwright/test'
import base from './playwright.config.ts'

export default defineConfig({
  ...base,
  grep: /@capture/,
  outputDir: 'artifacts/animation-recordings',
  use: { ...base.use, video: 'on' },
})
