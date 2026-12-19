const { test, expect } = require('@playwright/test');

test.describe('ORVANIA public website - safe read-only checks', () => {
 test('homepage loads and key sections exist', async ({ page }) => {
  const response = await page.goto('./');
  expect(response, 'Homepage navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Homepage HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('body')).toBeVisible();
  for (const id of ['#home','#books','#publishing','#authors','#contact']) {
   await expect(page.locator(id), 'Missing homepage section: ' + id).toBeAttached();
  }
 });

 test('local page links work', async ({ page, baseURL }) => {
  await page.goto('./');
  const links = await page.locator('a[href]').evaluateAll(nodes =>
   nodes.map(a => a.getAttribute('href')).filter(h =>
    h && !h.startsWith('#') && !h.startsWith('mailto:') &&
    !h.startsWith('tel:') && !h.startsWith('http')
   )
  );
  expect(links.length).toBeGreaterThan(0);
  for (const href of [...new Set(links)]) {
   // GitHub Pages project sites live below /<repository>/; a leading slash
   // in an internal link should remain inside that project path.
   const relativeHref = href.replace(/^\/+/, '');
   const response = await page.request.get(new URL(relativeHref, baseURL).toString());
   expect(response.ok(), 'Broken local link: ' + href + ' (HTTP ' + response.status() + ')').toBeTruthy();
  }
 });

 test('publishing services page loads', async ({ page }) => {
  const response = await page.goto('publishing-services.html');
  expect(response, 'Publishing services navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Publishing services HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('body')).toBeVisible();
 });

 test('signed-out visitor sees admin login, not dashboard', async ({ page }) => {
  const response = await page.goto('admin.html');
  expect(response, 'Admin page navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Admin page HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('#loginPanel')).toBeVisible();
  await expect(page.locator('#appPanel')).toBeHidden();
 });

 test('submission form required fields are present without submitting', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#submissionForm')).toBeAttached();
  for (const id of ['#authorName','#authorEmail','#bookTitle']) {
   await expect(page.locator(id)).toHaveAttribute('required', '');
  }
 });

 test('branded 404 page and search discovery files are available', async ({ page, request, baseURL }) => {
  const notFound = await page.goto('404.html');
  expect(notFound, '404 page navigation returned no HTTP response').toBeTruthy();
  expect(notFound.status()).toBeLessThan(400);
  await expect(page.getByRole('heading', { name: 'This page seems to have wandered off.' })).toBeVisible();
  const homeLink = page.getByRole('link', { name: 'Return to homepage' });
  const servicesLink = page.getByRole('link', { name: 'Publishing services' });
  const logo = page.locator('.brand img');
  await expect(homeLink).toHaveAttribute('href', '/');
  await expect(servicesLink).toHaveAttribute('href', '/publishing-services.html');
  await expect(logo).toHaveAttribute('src', '/assets/orvania-logo.svg');
  expect(new URL(await homeLink.getAttribute('href'), 'https://orvaniaglobal.com/missing/deep/path').pathname).toBe('/');
  expect(new URL(await servicesLink.getAttribute('href'), 'https://orvaniaglobal.com/missing/deep/path').pathname).toBe('/publishing-services.html');
  expect(new URL(await logo.getAttribute('src'), 'https://orvaniaglobal.com/missing/deep/path').pathname).toBe('/assets/orvania-logo.svg');

  const robots = await request.get(new URL('robots.txt', baseURL).toString());
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain('Sitemap: https://orvaniaglobal.com/sitemap.xml');

  const sitemap = await request.get(new URL('sitemap.xml', baseURL).toString());
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  expect(xml).toContain('https://orvaniaglobal.com/');
  expect(xml).toContain('https://orvaniaglobal.com/publishing-services.html');
 });

 test('local test server never exposes repository internals or configuration', async ({ request, baseURL }) => {
  const deniedPaths = [
   'AGENTS.md',
   'ADMIN-SETUP.md',
   'BUSINESS-PLAN.md',
   'package.json',
   'supabase-config.js',
   'supabase-schema.sql',
   'scripts/serve-static.mjs',
   'docs/ORVANIA-MAINLINE-STATIC-PREVIEW.md',
   '.github/workflows/playwright.yml',
   '.git/config'
  ];
  for (const path of deniedPaths) {
   const response = await request.get(new URL(path, baseURL).toString());
   expect(response.status(), 'Repository-internal path must not be served: ' + path).toBe(404);
  }

  const traversal = await request.get(baseURL + '%2e%2e%2fAGENTS.md');
  expect([403, 404]).toContain(traversal.status());
 });

});