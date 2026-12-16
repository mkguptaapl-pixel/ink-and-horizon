const { defineConfig, devices } = require('@playwright/test');

const externalBaseURL = process.env.BASE_URL;
const localBaseURL = 'http://127.0.0.1:4173';

module.exports = defineConfig({
 testDir: './tests',
 fullyParallel: true,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: [['list'], ['html', { open: 'never' }]],
 use: {
  // Test the checked-out branch by default. Set BASE_URL only for an
  // intentional external smoke test; never silently test GitHub Pages.
  baseURL: externalBaseURL || localBaseURL,
  trace: 'retain-on-failure',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure'
 },
 webServer: externalBaseURL ? undefined : {
  command: 'node scripts/serve-static.mjs',
  url: localBaseURL,
  reuseExistingServer: !process.env.CI,
  timeout: 10_000
 },
 projects: [
  { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
  // Pixel 7 uses Chromium, which is installed by the workflow.
  { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } }
 ]
});
