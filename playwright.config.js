const { defineConfig, devices } = require('@playwright/test');
const isWindows = process.platform === 'win32';

module.exports = defineConfig({
 testDir: './tests',
 fullyParallel: true,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: [['list'], ['html', { open: 'never' }]],
 webServer: {
  // Serve the checked-out branch so tests validate the code under review.
  command: isWindows
   ? 'python -m http.server 4173 --bind 127.0.0.1'
   : 'python3 -m http.server 4173 --bind 127.0.0.1',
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
