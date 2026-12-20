const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
 testDir: './tests',
 fullyParallel: true,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: [['list'], ['html', { open: 'never' }]],
 webServer: {
  // Serve the checked-out files using Node.js; Python is not required on Windows.
  command: 'node scripts/serve-static.js',
  url: 'http://127.0.0.1:4173/',
  reuseExistingServer: !process.env.CI,
  timeout: 30 * 1000
 },
 use: {
  baseURL: process.env.BASE_URL || 'http://127.0.0.1:4173/',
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
