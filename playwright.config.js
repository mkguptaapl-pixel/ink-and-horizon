const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
 testDir: './tests',
 fullyParallel: true,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: [['list'], ['html', { open: 'never' }]],
 use: {
  baseURL: process.env.BASE_URL || 'https://mkguptaapl-pixel.github.io/ink-and-horizon/',
  trace: 'retain-on-failure',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure'
 },
 projects: [
  { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
  // Pixel 7 uses Chromium, which is installed by the workflow.
  { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } }
 ]
});
