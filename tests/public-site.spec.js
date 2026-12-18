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

 test('public navigation does not expose the private admin portal', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('nav a[href="admin.html"]')).toHaveCount(0);
  await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main-content');
 });

 test('catalogue filters show only matching published and upcoming titles', async ({ page }) => {
  await page.goto('./');
  const cards = page.locator('#bookGrid .book-card');
  await expect(cards.first()).toBeVisible();
  await page.getByRole('button', { name: 'Published', exact: true }).click();
  await expect(page.locator('#bookGrid .book-card[data-category="published"]').first()).toBeVisible();
  await expect(page.locator('#bookGrid .book-card[data-category="upcoming"]').first()).toBeHidden();
  await page.getByRole('button', { name: 'Coming soon', exact: true }).click();
  await expect(page.locator('#bookGrid .book-card[data-category="published"]').first()).toBeHidden();
  await expect(page.locator('#bookGrid .book-card[data-category="upcoming"]').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Coming soon', exact: true })).toHaveAttribute('aria-pressed', 'true');
 });

 test('mobile navigation exposes and updates its expanded state', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Open navigation menu' });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Publishing services' })).toBeVisible();
  await expect(page.locator('#menuBtn')).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('navigation').getByRole('link', { name: 'Contact' }).click();
  await expect(page.locator('#menuBtn')).toHaveAttribute('aria-expanded', 'false');
 });

 test('services page shares the design system and language switch', async ({ page }) => {
  const response = await page.goto('publishing-services.html');
  expect(response).toBeTruthy();
  expect(response.status()).toBeLessThan(400);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://orvaniaglobal.com/publishing-services.html');
  await expect(page.getByRole('heading', { name: 'Choose the route that fits your goals.' })).toBeVisible();
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.getByRole('heading', { name: 'अपने लक्ष्य के अनुसार प्रकाशन विकल्प चुनें।' })).toBeVisible();
 });

 test('homepage catalogue and author area contain no demo identity placeholders', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('Your name here')).toHaveCount(0);
  await expect(page.getByText('Stories in Hindi')).toHaveCount(0);
  await expect(page.getByText('Your Story, Published')).toHaveCount(0);
  await expect(page.getByText('The next story')).toHaveCount(0);
 });

 test('skip link receives keyboard focus first', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
 });

 test('branded not-found page and sitemap are available', async ({ page, request }) => {
  const notFound = await page.goto('404.html');
  expect(notFound).toBeTruthy();
  expect(notFound.status()).toBeLessThan(400);
  await expect(page.getByRole('heading', { name: 'This page seems to have wandered off.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Return to homepage' })).toHaveAttribute('href', 'index.html');
  const sitemap = await request.get(new URL('sitemap.xml', page.url()).toString());
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain('https://orvaniaglobal.com/publishing-services.html');
 });

 test('publishing enquiry form validates required fields without sending', async ({ page }) => {
  await page.goto('./');
  const form = page.locator('#submissionForm');
  await expect(form).toBeAttached();
  expect(await form.evaluate(el => el.checkValidity())).toBeFalsy();
  await page.locator('#authorName').fill('Test Author');
  await page.locator('#authorEmail').fill('not-an-email');
  await page.locator('#bookTitle').fill('Test Book');
  expect(await form.evaluate(el => el.checkValidity())).toBeFalsy();
  await page.locator('#authorEmail').fill('author@example.com');
  expect(await form.evaluate(el => el.checkValidity())).toBeTruthy();
 });

 test('public page scripts have no uncaught browser errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await page.goto('publishing-services.html');
  expect(errors).toEqual([]);
 });

 test('admin portal also provides a keyboard skip link', async ({ page }) => {
  await page.goto('admin.html');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await expect(page.locator('#main-content')).toHaveAttribute('tabindex', '-1');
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
