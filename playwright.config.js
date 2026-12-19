const { defineConfig, devices } = require('@playwright/test');

const localBaseURL = 'http://127.0.0.1:4173';
const configuredBaseURL = process.env.BASE_URL;
const baseURL = configuredBaseURL || localBaseURL;
const usesLoopback = (() => {
 try {
  const hostname = new URL(baseURL).hostname;
  return hostname === '127.0.0.1' || hostname === 'localhost';
 } catch {
  return false;
 }
})();

module.exports = defineConfig({
 testDir: './tests',
 fullyParallel: true,
 workers: process.env.CI ? 1 : undefined,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: [['list'], ['html', { open: 'never' }]],
 use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'retain-on-failure', reducedMotion: 'reduce' },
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
