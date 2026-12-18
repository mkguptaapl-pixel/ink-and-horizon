const { test, expect } = require('@playwright/test');

const MOCK_PUBLIC_SUPABASE = "(function () {\n  const books = [\n    { id: 'existing-book', title: 'The Salt Pan Letters', genre: 'Fiction', authors: { name: 'Mayank K. Gupta' } },\n    { id: 'new-book', title: 'Mock Published Title', genre: 'Poetry', authors: { name: 'Mock Author' } }\n  ];\n  const authors = [\n    { id: 'author-mayank', name: 'Mayank K. Gupta', bio: 'Existing profile' },\n    { id: 'author-new', name: 'Mock Public Author', bio: 'A test profile only.' }\n  ];\n  window.__ORVANIA_ENQUIRY_CALLS__ = [];\n  window.supabase = {\n    createClient() {\n      return {\n        from(table) {\n          return {\n            select() { return this; },\n            eq() { return this; },\n            order() { return this; },\n            then(resolve, reject) {\n              const data = table === 'books' ? books : table === 'authors' ? authors : [];\n              return Promise.resolve({ data, error: null }).then(resolve, reject);\n            }\n          };\n        },\n        functions: {\n          async invoke(name, options) {\n            window.__ORVANIA_ENQUIRY_CALLS__.push({ name, body: options.body });\n            return { data: { ok: true, enquiryId: 'mock-enquiry-id' }, error: null };\n          }\n        }\n      };\n    }\n  };\n})();";
const MOCK_SIGNED_OUT_SUPABASE = "window.supabase = { createClient() { return { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange() {} } }; } };";

async function openPublicHomepage(page) {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: MOCK_PUBLIC_SUPABASE
    })
  );
  await page.goto('./');
}

test.describe('ORVANIA public website - isolated read-only checks', () => {
  test('homepage loads and key sections exist', async ({ page }) => {
    await openPublicHomepage(page);
    await expect(page.locator('body')).toBeVisible();
    for (const id of ['#home', '#books', '#process', '#services', '#approach', '#publishing', '#authors', '#contact']) {
      await expect(page.locator(id), 'Missing homepage section: ' + id).toBeAttached();
    }
    await expect(page.locator('#navLinks a[href="admin.html"]')).toHaveCount(0);
  });

  test('public catalogue adds database records without duplicating featured titles', async ({ page }) => {
    await openPublicHomepage(page);
    await expect(page.locator('#bookGrid')).toContainText('Mock Published Title');
    await expect(page.locator('#bookGrid h3').filter({ hasText: 'The Salt Pan Letters' })).toHaveCount(1);
    await expect(page.locator('#bookGrid h3').filter({ hasText: 'Mock Published Title' })).toHaveCount(1);
    await expect(page.locator('.author-grid')).toContainText('Mock Public Author');
    await expect(page.locator('.author-grid h3').filter({ hasText: 'Mayank K. Gupta' })).toHaveCount(1);
  });

  test('book search and fiction filter work', async ({ page }) => {
    await openPublicHomepage(page);
    await page.locator('#bookSearch').fill('Mock Published');
    await expect(page.locator('#bookGrid .book-card:visible')).toHaveCount(1);
    await page.locator('#bookSearch').fill('');
    await page.locator('[data-filter="fiction"]').click();
    await expect(page.locator('#bookGrid .book-card:visible')).toHaveCount(2);
    await expect(page.locator('[data-filter="fiction"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('mobile navigation exposes and closes its expanded state', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPublicHomepage(page);
    const menu = page.locator('#menuBtn');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#navLinks')).toHaveClass(/open/);
    await page.locator('#navLinks a[href="#books"]').click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#navLinks')).not.toHaveClass(/open/);
  });

  test('local page links work', async ({ page, baseURL }) => {
    await openPublicHomepage(page);
    const links = await page.locator('a[href]').evaluateAll(nodes =>
      nodes.map(a => a.getAttribute('href')).filter(h =>
        h && !h.startsWith('#') && !h.startsWith('mailto:') &&
        !h.startsWith('tel:') && !h.startsWith('http')
      )
    );
    expect(links.length).toBeGreaterThan(0);
    for (const href of [...new Set(links)]) {
      const relativeHref = href.replace(/^[/]+/, '');
      const response = await page.request.get(new URL(relativeHref, baseURL).toString());
      expect(response.ok(), 'Broken local link: ' + href + ' (HTTP ' + response.status() + ')').toBeTruthy();
    }
  });

  test('publishing services page loads and explains the commercial terms', async ({ page }) => {
    const response = await page.goto('publishing-services.html');
    expect(response, 'Publishing services navigation returned no HTTP response').toBeTruthy();
    expect(response.status(), 'Publishing services HTTP status: ' + response.status()).toBeLessThan(400);
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('#routes')).toContainText('Traditional publishing consideration');
    await expect(page.locator('.pricing-panel')).toContainText('written quotation');
    await expect(page.locator('#faq')).toContainText('cannot be guaranteed');
  });

  test('author enquiry submits through the function and records consent', async ({ page }) => {
    await openPublicHomepage(page);
    await page.locator('#authorName').fill('Test Author');
    await page.locator('#authorEmail').fill('author@example.com');
    await page.locator('#bookTitle').fill('A Test Book');
    await page.locator('#enquiryType').selectOption('self_publishing');
    await page.locator('#bookNote').fill('A short project summary.');
    await page.locator('[name="privacyConsent"]').check();
    await page.locator('#submissionForm button[type="submit"]').click();
    await expect(page.locator('#enquiryStatus')).toContainText('enquiry has been received');
    const calls = await page.evaluate(() => window.__ORVANIA_ENQUIRY_CALLS__);
    expect(calls).toHaveLength(1);
    expect(calls[0].name).toBe('submit-author-enquiry');
    expect(calls[0].body).toMatchObject({
      name: 'Test Author',
      email: 'author@example.com',
      bookTitle: 'A Test Book',
      type: 'self_publishing',
      privacyConsent: true,
      privacyNoticeVersion: '2026-12-18-v1'
    });
  });

  test('author enquiry cannot submit without privacy consent', async ({ page }) => {
    await openPublicHomepage(page);
    await page.locator('#authorName').fill('Test Author');
    await page.locator('#authorEmail').fill('author@example.com');
    await page.locator('#bookTitle').fill('A Test Book');
    await page.locator('#submissionForm button[type="submit"]').click();
    await expect(page.locator('[name="privacyConsent"]')).not.toBeChecked();
    const calls = await page.evaluate(() => window.__ORVANIA_ENQUIRY_CALLS__);
    expect(calls).toHaveLength(0);
  });

  test('signed-out visitor sees admin login, not dashboard', async ({ page }) => {
    await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: MOCK_SIGNED_OUT_SUPABASE })
    );
    const response = await page.goto('admin.html');
    expect(response, 'Admin page navigation returned no HTTP response').toBeTruthy();
    expect(response.status(), 'Admin page HTTP status: ' + response.status()).toBeLessThan(400);
    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#appPanel')).toBeHidden();
  });

  test('branded 404 page and search discovery files are available', async ({ page, request, baseURL }) => {
    const notFound = await page.goto('404.html');
    expect(notFound).toBeTruthy();
    expect(notFound.status()).toBeLessThan(400);
    await expect(page.getByRole('heading', { name: 'This page seems to have wandered off.' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Return to homepage' })).toHaveAttribute('href', 'index.html');

    const robots = await request.get(new URL('robots.txt', baseURL).toString());
    expect(robots.ok()).toBeTruthy();
    expect(await robots.text()).toContain('Sitemap: https://orvaniaglobal.com/sitemap.xml');

    const sitemap = await request.get(new URL('sitemap.xml', baseURL).toString());
    expect(sitemap.ok()).toBeTruthy();
    const xml = await sitemap.text();
    expect(xml).toContain('https://orvaniaglobal.com/');
    expect(xml).toContain('https://orvaniaglobal.com/publishing-services.html');
  });

});
