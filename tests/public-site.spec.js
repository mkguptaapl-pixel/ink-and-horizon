const { test, expect } = require('@playwright/test');
test.describe('ORVANIA public website - safe read-only checks', () => {
 test('homepage loads and key sections exist', async ({ page }) => {
  const response = await page.goto('/');
  expect(response && response.ok()).toBeTruthy();
  await expect(page.locator('body')).toBeVisible();
  for (const id of ['#home','#books','#publishing','#authors','#contact']) await expect(page.locator(id)).toBeAttached();
 });
 test('local page links work', async ({ page }) => {
  await page.goto('/');
  const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')).filter(h => h && !h.startsWith('#') && !h.startsWith('mailto:') && !h.startsWith('tel:') && !h.startsWith('http')));
  expect(links.length).toBeGreaterThan(0);
  for (const href of [...new Set(links)]) {
   const response = await page.request.get(new URL(href, page.url()).toString());
   expect(response.ok(), 'Broken local link: '+href).toBeTruthy();
  }
 });
 test('publishing services page loads', async ({ page }) => {
  const response = await page.goto('publishing-services.html');
  expect(response && response.ok()).toBeTruthy();
  await expect(page.locator('body')).toBeVisible();
 });
 test('signed-out visitor sees admin login, not dashboard', async ({ page }) => {
  const response = await page.goto('admin.html');
  expect(response && response.ok()).toBeTruthy();
  await expect(page.locator('#loginPanel')).toBeVisible();
  await expect(page.locator('#appPanel')).toBeHidden();
 });
 test('submission form required fields are present without submitting', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#submissionForm')).toBeAttached();
  for (const id of ['#authorName','#authorEmail','#bookTitle']) await expect(page.locator(id)).toHaveAttribute('required', '');
 });
});
