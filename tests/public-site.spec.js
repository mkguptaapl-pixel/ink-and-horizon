const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test.describe('ORVANIA public website - safe read-only checks', () => {
 test('homepage loads and key sections exist', async ({ page }) => {
  const response = await page.goto('./');
  expect(response, 'Homepage navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Homepage HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('body')).toBeVisible();
  for (const id of ['#home','#books','#publishing','#authors','#contact']) await expect(page.locator(id), 'Missing homepage section: ' + id).toBeAttached();
 });

 test('local page links work', async ({ page, baseURL }) => {
  await page.goto('./');
  const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')).filter(h => h && !h.startsWith('#') && !h.startsWith('mailto:') && !h.startsWith('tel:') && !h.startsWith('http')));
  expect(links.length).toBeGreaterThan(0);
  for (const href of [...new Set(links)]) {
   const localPath = href.startsWith('/') ? href.slice(1) : href;
   const response = await page.request.get(new URL(localPath, baseURL).toString());
   expect(response.ok(), 'Broken local link: ' + href + ' (HTTP ' + response.status() + ')').toBeTruthy();
  }
 });

 test('all public pages have working local navigation targets', async ({ page, baseURL }) => {
  const pages = ['index.html','publishing-services.html','about.html','pricing.html','privacy-policy.html','terms-of-use.html','publishing-agreement.html','404.html'];
  const checked = new Set();
  for (const sourcePage of pages) {
   await page.goto(sourcePage);
   const hrefs = await page.locator('a[href]').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')).filter(h => h && !h.startsWith('#') && !h.startsWith('mailto:') && !h.startsWith('tel:') && !h.startsWith('http') && !h.startsWith('javascript:')));
   for (const href of hrefs) {
    const target = new URL(href, new URL(sourcePage, baseURL));
    const pathname = target.pathname;
    if (checked.has(pathname)) continue;
    checked.add(pathname);
    const response = await page.request.get(target.toString());
    expect(response.ok(), sourcePage + ' contains broken local link: ' + href + ' (HTTP ' + response.status() + ')').toBeTruthy();
   }
  }
 });
 test('publishing services footer links to all key legal information', async ({ page }) => {
  await page.goto('publishing-services.html');
  const footer = page.locator('footer');
  for (const [label, href] of [['Privacy','privacy-policy.html'],['Terms','terms-of-use.html'],['Publishing agreement','publishing-agreement.html']]) {
   await expect(footer.getByRole('link', { name: label })).toHaveAttribute('href', href);
  }
 });
 test('publishing services page loads', async ({ page }) => {
  const response = await page.goto('publishing-services.html');
  expect(response, 'Publishing services navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Publishing services HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('body')).toBeVisible();
 });

 test('signed-out admin access uses the unified branded sign-in page', async ({ page }) => {
  const response = await page.goto('admin.html');
  expect(response, 'Admin page navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Admin page HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page).toHaveURL(/login\.html$/);
  await expect(page.getByRole('heading', { name: 'Sign in to your workspace' })).toBeVisible();
  await expect(page.locator('#appPanel')).toHaveCount(0);
 });

test('main navigation offers one unified sign-in entry instead of a separate admin portal', async ({ page }) => {
  await page.goto('./');
  const nav = page.locator('#navlinks');
  await expect(nav.locator('a[href="login.html"]')).toHaveCount(1);
  await expect(nav.locator('a[href="admin.html"]')).toHaveCount(0);
});

 test('submission form required fields are present without submitting', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#submissionForm')).toBeAttached();
  for (const id of ['#authorName','#authorEmail','#bookTitle']) await expect(page.locator(id)).toHaveAttribute('required', '');
 });

 test('public pages remain English-only', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#langBtn')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/[\u0900-\u097F]/);
  await page.goto('publishing-services.html');
  await expect(page.locator('body')).not.toContainText(/[\u0900-\u097F]/);
 });

 test('mobile navigation opens and closes accessibly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menuButton = page.locator('#menuBtn'), navigation = page.locator('#navlinks');
  await expect(menuButton).toBeVisible();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await menuButton.click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(navigation).toBeVisible();
  await navigation.getByRole('link', { name: 'Books' }).click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(navigation).toBeHidden();
 });

 test('book catalogue filters show matching categories', async ({ page }) => {
  await page.goto('./');
  const hindiCard = page.locator('#bookGrid .book-card[data-category*="hindi"]');
  await expect(hindiCard.first()).toBeVisible();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(hindiCard.first()).toBeHidden();
  await page.getByRole('button', { name: 'Hindi', exact: true }).click();
  await expect(hindiCard.first()).toBeVisible();
  await page.getByRole('button', { name: 'All books', exact: true }).click();
  await expect(page.getByRole('button', { name: 'All books', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(hindiCard.first()).toBeVisible();
 });

 test('tablet navigation opens and closes accessibly', async ({ page }) => {
 await page.setViewportSize({ width: 768, height: 900 });
 await page.goto('./');
 const menuButton = page.locator('#menuBtn'), navigation = page.locator('#navlinks');
 await expect(menuButton).toBeVisible();
 await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
 await menuButton.click();
 await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
 await expect(navigation).toBeVisible();
 await navigation.getByRole('link', { name: 'Books' }).click();
 await expect(page).toHaveURL(/(?:index\.html)?#books$/);
});

test('skip link targets the main content', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main-content');
 });
});

test('repository presentation uses the current ORVANIA PUBLISHING brand', async () => {
 const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
 expect(readme).toContain('# ORVANIA PUBLISHING');
 expect(readme).toContain('**ORVANIA PUBLISHING**');
 expect(readme).not.toMatch(/INK\s*&\s*HORIZON/i);
});

test('publishing services navigation is consistent and mobile-accessible', async ({ page }) => {
 await page.setViewportSize({ width: 390, height: 844 });
 await page.goto('publishing-services.html');
 const menuButton = page.locator('#serviceMenuBtn'), navigation = page.locator('#serviceNav');
 await expect(page.locator('a[aria-label="ORVANIA PUBLISHING home"]')).toBeVisible();
 await expect(navigation.locator('a[aria-current="page"]')).toHaveAttribute('href', 'publishing-services.html');
 await expect(menuButton).toBeVisible();
 await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
 await menuButton.click();
 await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
 await expect(navigation).toBeVisible();
 await navigation.getByRole('link', { name: 'Books' }).click();
 await expect(page).toHaveURL(/index\.html#books$/);
});


test('publishing services tablet navigation opens accessibly', async ({ page }) => {
 await page.setViewportSize({ width: 768, height: 900 });
 await page.goto('publishing-services.html');
 const menuButton = page.locator('#serviceMenuBtn'), navigation = page.locator('#serviceNav');
 await expect(menuButton).toBeVisible();
 await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
 await menuButton.click();
 await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
 await expect(navigation).toBeVisible();
 await navigation.getByRole('link', { name: 'Books' }).click();
 await expect(page).toHaveURL(/(?:index\.html)?#books$/);
});

test('about page loads with clear author-first principles and working navigation', async ({ page }) => {
 const response = await page.goto('about.html');
 expect(response).toBeTruthy();
 expect(response.status()).toBeLessThan(400);
 await expect(page).toHaveTitle(/About ORVANIA PUBLISHING/);
 await expect(page.getByRole('heading', { level: 1 })).toContainText('Stories deserve thoughtful publishing');
 await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Publishing services' })).toHaveAttribute('href', 'publishing-services.html');
 await expect(page.locator('body')).not.toContainText(/[\u0900-\u097F]/);
});


test('pricing page explains quote-based packages and transparent cost factors', async ({ page }) => {
 const response = await page.goto('pricing.html');
 expect(response).toBeTruthy();
 expect(response.status()).toBeLessThan(400);
 await expect(page).toHaveTitle(/Packages & Pricing/);
 await expect(page.getByRole('heading', { level: 1 })).toContainText('A clear scope before a clear quote');
 await expect(page.getByRole('heading', { name: 'What shapes your quote?' })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Start a project enquiry' }).first()).toHaveAttribute('href', 'index.html#publishing');
 await expect(page.locator('body')).not.toContainText(/[\u0900-\u097F]/);
});


test('legal information pages load and explain their scope', async ({ page }) => {
 for (const item of [
  ['privacy-policy.html', /Privacy Policy/],
  ['terms-of-use.html', /Terms of Use/],
  ['publishing-agreement.html', /Publishing Agreement/]
 ]) {
  const response = await page.goto(item[0]);
  expect(response, item[0] + ' returned no response').toBeTruthy();
  expect(response.status(), item[0] + ' HTTP status').toBeLessThan(400);
  await expect(page).toHaveTitle(item[1]);
  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main-content');
  await expect(page.locator('main')).toHaveAttribute('id', 'main-content');
  await expect(page.locator('body')).not.toContainText(/[\u0900-\u097F]/);
 }
});

test('publishing enquiry requires explicit privacy acknowledgement', async ({ page }) => {
 await page.goto('./');
 const consent = page.locator('input[name="privacyConsent"]');
 await expect(consent).toBeVisible();
 await expect(consent).toHaveAttribute('required', '');
 await expect(page.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', 'privacy-policy.html');
});


test('public pages fit common mobile, tablet and desktop viewport widths', async ({ page }) => {
 const pages = [
  'index.html',
  'publishing-services.html',
  'about.html',
  'pricing.html',
  'privacy-policy.html',
  'terms-of-use.html',
  'publishing-agreement.html'
 ];
 for (const width of [320, 375, 768, 1024, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  for (const path of pages) {
   const response = await page.goto(path);
   expect(response, path + ' returned no response at ' + width + 'px').toBeTruthy();
   expect(response.status(), path + ' HTTP status at ' + width + 'px').toBeLessThan(400);
   const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    offenders: [...document.body.querySelectorAll('*')].map(element => {
     const rect = element.getBoundingClientRect();
     return { tag: element.tagName, className: typeof element.className === 'string' ? element.className : '', id: element.id, right: Math.round(rect.right), left: Math.round(rect.left), width: Math.round(rect.width), text: (element.innerText || '').slice(0, 70) };
    }).filter(item => item.right > document.documentElement.clientWidth + 1 || item.left < -1).sort((a, b) => b.right - a.right).slice(0, 8)
   }));
   expect(dimensions.content, path + ' horizontal overflow at ' + width + 'px; offenders: ' + JSON.stringify(dimensions.offenders)).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
 }
});


test('public pages expose canonical URLs and social metadata', async ({ page }) => {
 const canonicalPages = [
  ['index.html', 'https://orvaniaglobal.com/'],
  ['publishing-services.html', 'https://orvaniaglobal.com/publishing-services.html'],
  ['about.html', 'https://orvaniaglobal.com/about.html'],
  ['pricing.html', 'https://orvaniaglobal.com/pricing.html'],
  ['privacy-policy.html', 'https://orvaniaglobal.com/privacy-policy.html'],
  ['terms-of-use.html', 'https://orvaniaglobal.com/terms-of-use.html'],
  ['publishing-agreement.html', 'https://orvaniaglobal.com/publishing-agreement.html']
 ];
 for (const [path, canonical] of canonicalPages) {
  await page.goto(path);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /.+/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
 }
 const sitemap = await page.request.get('sitemap.xml');
 expect(sitemap.status()).toBe(200);
 const sitemapText = await sitemap.text();
 for (const publicPath of ['publishing-services.html','about.html','pricing.html','privacy-policy.html','terms-of-use.html','publishing-agreement.html']) {
  expect(sitemapText).toContain('https://orvaniaglobal.com/' + publicPath);
 }
 expect(sitemapText).not.toContain('admin.html');
 expect(sitemapText).not.toContain('login.html');
 expect(sitemapText).not.toContain('author-portal.html');
 expect(sitemapText).not.toContain('404.html');
 const robots = await page.request.get('robots.txt');
 expect(robots.status()).toBe(200);
 expect(await robots.text()).toContain('Sitemap: https://orvaniaglobal.com/sitemap.xml');
});

test('project documentation uses the canonical ORVANIA domain', async () => {
 const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
 const adminGuide = fs.readFileSync(path.join(__dirname, '..', 'ADMIN-SETUP.md'), 'utf8');
 expect(readme).toContain('https://orvaniaglobal.com/');
 expect(readme).not.toContain('mkguptaapl-pixel.github.io/ink-and-horizon');
 expect(adminGuide).toContain('https://orvaniaglobal.com/login.html');
 expect(adminGuide).not.toContain('mkguptaapl-pixel.github.io/ink-and-horizon');
});

test('custom not-found page provides a clear route home', async ({ page }) => {
 const response = await page.goto('404.html');
 expect(response.status()).toBe(200);
 await expect(page).toHaveTitle(/Page Not Found/);
 await expect(page.getByRole('heading', { level: 1 })).toContainText('This page seems to have wandered off');
 await expect(page.getByRole('link', { name: 'Return to homepage' })).toHaveAttribute('href', 'index.html');
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow');
 await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main-content');
 await expect(page.locator('main#main-content')).toHaveCount(1);
});

test('all primary public pages provide skip navigation and a main landmark', async ({ page }) => {
 for (const path of ['index.html','publishing-services.html','about.html','pricing.html','privacy-policy.html','terms-of-use.html','publishing-agreement.html']) {
  await page.goto(path);
  await expect(page.getByRole('link', { name: 'Skip to content' }), path + ' skip link').toHaveAttribute('href', '#main-content');
  await expect(page.locator('main#main-content'), path + ' main landmark').toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 }), path + ' page heading').toHaveCount(1);
 }
});

test('public content images have alternative text and form controls have labels', async ({ page }) => {
 await page.goto('./');
 const unlabeledImages = await page.locator('main img').evaluateAll(images => images.filter(img => !img.hasAttribute('alt')).length);
 expect(unlabeledImages, 'Every content image must have an alt attribute').toBe(0);
 for (const id of ['authorName','authorEmail','bookTitle','publishingType','bookNote']) {
  await expect(page.locator('label[for="' + id + '"]'), id + ' label').toHaveCount(1);
 }
 await expect(page.locator('input[name="privacyConsent"]')).toHaveAttribute('required', '');
});

test('homepage author invitation does not imply an unsupported manuscript upload', async ({ page }) => {
 await page.goto('./');
 await expect(page.locator('#authors')).toContainText('Start with the author enquiry form');
 await expect(page.locator('#authors')).toContainText('any secure submission method before requesting unpublished material');
 await expect(page.locator('#authors')).not.toContainText('Submit your manuscript for consideration');
 await expect(page.locator('#authors')).not.toContainText('Your name here');
 await expect(page.locator('#authors')).toContainText('Future Authors');
});

test('publishing services do not imply an unavailable manuscript upload or unclear fee promise', async ({ page }) => {
 await page.goto('publishing-services.html');
 await expect(page.locator('main')).toContainText('This enquiry page does not collect a submission fee');
 await expect(page.locator('main')).toContainText('Any fee for a later agreed service will be disclosed in writing before you commit');
 await expect(page.locator('main')).toContainText('Do not email an unpublished manuscript or sample until a secure submission method has been agreed');
});

test('publishing enquiry clearly discloses the email-client handoff', async ({ page }) => {
 await page.goto('./');
 const form = page.locator('#submissionForm');
 await expect(form).toBeVisible();
 await expect(form.locator('input[name="privacyConsent"]')).toHaveAttribute('required', '');
 await expect(form.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', 'privacy-policy.html');
 await expect(form).toContainText('opens my email application');
 await expect(form).toContainText('does not upload or store your manuscript');
 const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
 expect(source).toContain("mailto:mkguptaapl@gmail.com?subject=");
 expect(source).not.toMatch(/fetch\s*\([^)]*(?:enquir|submission)/i);
});


test('unified sign-in page matches ORVANIA branding and keeps admin login private', async ({ page }) => {
 const response = await page.goto('login.html');
 expect(response).toBeTruthy();
 expect(response.status()).toBeLessThan(400);
 await expect(page).toHaveTitle(/Sign In \| ORVANIA PUBLISHING/);
 await expect(page.getByRole('heading', { name: 'Sign in to your workspace' })).toBeVisible();
 await expect(page.getByLabel('Email address')).toBeVisible();
 await expect(page.getByLabel('Password')).toBeVisible();
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
 await expect(page.getByRole('link', { name: 'Return to ORVANIA' })).toHaveAttribute('href', './');
});


test('every in-page navigation link points to an existing section', async ({ page }) => {
 const pages = ['index.html','publishing-services.html','about.html','pricing.html','privacy-policy.html','terms-of-use.html','publishing-agreement.html','404.html'];
 for (const path of pages) {
  await page.goto(path);
  const broken = await page.locator('a[href*="#"]').evaluateAll(links => links
   .map(link => ({ href: link.getAttribute('href'), url: new URL(link.href, location.href) }))
   .filter(link => link.url.origin === location.origin && link.url.pathname === location.pathname && link.url.search === location.search && link.url.hash && !document.getElementById(decodeURIComponent(link.url.hash.slice(1))))
   .map(link => link.href));
  expect(broken, path + ' has in-page links with missing targets').toEqual([]);
 }
});

test('homepage enquiry button enforces required fields and privacy consent', async ({ page }) => {
 await page.goto('./');
 const form = page.locator('#submissionForm');
 await form.locator('button[type="submit"]').click();
 await expect(page.locator('#authorName')).toHaveJSProperty('validity.valid', false);
 await page.locator('#authorName').fill('Test Author');
 await page.locator('#authorEmail').fill('author@example.test');
 await page.locator('#bookTitle').fill('Test Book');
 await form.locator('button[type="submit"]').click();
 await expect(form.locator('input[name="privacyConsent"]')).toHaveJSProperty('validity.valid', false);
});
