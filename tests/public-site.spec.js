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
});

 test('public pages remain English-only', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#langBtn')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/[\u0900-\u097F]/);
  await page.goto('publishing-services.html');
  await expect(page.locator('body')).not.toContainText(/[\u0900-\u097F]/);
 });
