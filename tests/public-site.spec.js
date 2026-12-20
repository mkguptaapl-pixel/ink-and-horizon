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

 test('homepage language toggle switches translated hero content', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('heading', { name: 'जहाँ हर कहानी को मिलता है अपना पाठक।' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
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


 test('books catalogue page loads with honest availability labels', async ({ page }) => {
  const response = await page.goto('books.html');
  expect(response, 'Books page navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Books page HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.getByRole('heading', { name: 'Stories worth discovering.' })).toBeVisible();
  await expect(page.getByText('Published title')).toBeVisible();
  await expect(page.getByText('In development')).toBeVisible();
 });

 test('books catalogue Hindi toggle switches translated content', async ({ page }) => {
  await page.goto('books.html');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('heading', { name: 'ऐसी कहानियाँ, जिन्हें जानना चाहिए।' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
 });

 test('authors page loads and links to publishing services', async ({ page }) => {
  const response = await page.goto('authors.html');
  expect(response, 'Authors page navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Authors page HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.getByRole('heading', { name: 'Every voice has a story worth meeting.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Publishing with ORVANIA' })).toHaveAttribute('href', 'publishing-services.html');
 });

 test('authors Hindi toggle switches translated content', async ({ page }) => {
  await page.goto('authors.html');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('heading', { name: 'हर आवाज़ की एक कहानी है, जिससे मिलना चाहिए।' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
 });

 test('publishing services Hindi toggle switches translated content', async ({ page }) => {
  await page.goto('publishing-services.html');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('heading', { name: 'आपकी कहानी। आपकी आवाज़। प्रकाशन का सही रास्ता।' })).toBeVisible();
 });

 test('publishing services page loads', async ({ page }) => {
  const response = await page.goto('publishing-services.html');
  expect(response, 'Publishing services navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Publishing services HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('body')).toBeVisible();
 });

 test('mobile navigation exposes state and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.locator('#menuBtn');
  const links = page.locator('#navlinks');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(links).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('aria-label', 'Open menu');
  await expect(links).not.toHaveClass(/open/);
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
