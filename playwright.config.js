const { defineConfig, devices } = require('@playwright/test');

const localBaseURL = 'http://127.0.0.1:4173';
const configuredBaseURL = process.env.BASE_URL;
const baseURL = configuredBaseURL || localBaseURL;
const usesLoopback = /^https?:\\/\\/(?:127\\.0\\.0\\.1|localhost)(?::\\d+)?(?:\\/|$)/i.test(baseURL);

module.exports = defineConfig({
 testDir: './tests',
 fullyParallel: true,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: [['list'], ['html', { open: 'never' }]],
 use: {
  baseURL,
  trace: 'retain-on-failure',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure'
 },
 // Even when CI explicitly sets BASE_URL to localhost, start the checked-out
 // repository server. Only a non-loopback BASE_URL is an external smoke test.
 webServer: usesLoopback ? {
  command: 'node scripts/serve-static.mjs',
  url: baseURL,
  reuseExistingServer: !process.env.CI,
  timeout: 10_000
 } : undefined,
 projects: [
  { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
  { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } }
 ]
});
