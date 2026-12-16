const { defineConfig, devices } = require('@playwright/test');

const localBaseURL = 'http://127.0.0.1:4173';
const configuredBaseURL = process.env.BASE_URL || localBaseURL;
let usesLoopback = false;
try {
  const hostname = new URL(configuredBaseURL).hostname;
  usesLoopback = hostname === '127.0.0.1' || hostname === 'localhost';
} catch {
  throw new Error('BASE_URL must be a valid absolute URL');
}

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: configuredBaseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  // Always start the checked-out branch's own static server for loopback tests.
  // Do not silently fall back to a deployed site or an absent local server.
  webServer: usesLoopback ? {
    command: 'node ./scripts/serve-static.mjs',
    url: localBaseURL,
    timeout: 30_000,
    reuseExistingServer: !process.env.CI,
    stdout: 'pipe',
    stderr: 'pipe'
  } : undefined,
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } }
  ]
});
