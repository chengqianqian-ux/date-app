import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4174/mood-weather/', timezoneId: 'Asia/Shanghai', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  webServer: { command: 'node node_modules/vite/bin/vite.js preview --base /mood-weather/ --host 127.0.0.1 --port 4174 --strictPort', url: 'http://127.0.0.1:4174/mood-weather/', reuseExistingServer: false },
})
