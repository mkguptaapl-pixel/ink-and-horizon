const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test.describe('isolated mainline preview browser safeguards', () => {
  test('renders preview marker and applies noindex/CSP metadata', async ({ page }) => {
    const preview = path.resolve('dist-preview/index.html');
    expect(fs.existsSync(preview), 'CI must build dist-preview before browser tests').toBeTruthy();
    await page.goto(pathToFileURL(preview).href);
    await expect(page.locator('#orvania-preview-banner')).toContainText('NON-PRODUCTION');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /connect-src 'self'/);
  });

  test('does not expose navigation to the excluded admin page', async ({ page }) => {
    const preview = path.resolve('dist-preview/index.html');
    await page.goto(pathToFileURL(preview).href);
    await expect(page.locator('a[href="admin.html"]')).toHaveCount(0);
  });

  test('blocks dynamically added file uploads and form submissions', async ({ page }) => {
    const preview = path.resolve('dist-preview/index.html');
    await page.goto(pathToFileURL(preview).href);
    const submissionPrevented = await page.evaluate(() => {
      const form = document.createElement('form');
      document.body.append(form);
      const event = new Event('submit', { bubbles: true, cancelable: true });
      const accepted = form.dispatchEvent(event);
      return !accepted || event.defaultPrevented;
    });
    await page.evaluate(() => {
      const form = document.createElement('form');
      const input = document.createElement('input');
      input.type = 'file';
      input.id = 'dynamically-added-preview-upload';
      form.append(input);
      document.body.append(form);
    });
    const upload = page.locator('#dynamically-added-preview-upload');
    await expect(upload).toBeDisabled();
    expect(submissionPrevented).toBeTruthy();
  });

  test('blocks Supabase fetch and XHR requests in the browser', async ({ page }) => {
    const preview = path.resolve('dist-preview/index.html');
    await page.goto(pathToFileURL(preview).href);
    const result = await page.evaluate(async () => {
      let fetchBlocked = false;
      try {
        await fetch('https://orvania-test.supabase.co/rest/v1/');
      } catch {
        fetchBlocked = true;
      }
      const xhrBlocked = await new Promise(resolve => {
        const xhr = new XMLHttpRequest();
        let settled = false;
        const finish = blocked => {
          if (settled) return;
          settled = true;
          resolve(blocked);
        };
        xhr.addEventListener('error', () => finish(true), { once: true });
        xhr.addEventListener('timeout', () => finish(true), { once: true });
        xhr.addEventListener('load', () => finish(false), { once: true });
        xhr.timeout = 3000;
        try {
          xhr.open('GET', 'https://orvania-test.supabase.co/rest/v1/');
          xhr.send();
        } catch {
          finish(true);
        }
      });
      return { fetchBlocked, xhrBlocked };
    });
    expect(result.fetchBlocked).toBeTruthy();
    expect(result.xhrBlocked).toBeTruthy();
  });
});
