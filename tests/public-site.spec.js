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

 test('all public pages provide a skip link, main landmark and named navigation', async ({ page }) => {
  for (const path of ['./','books.html','authors.html','publishing-services.html']) {
   await page.goto(path);
   await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main-content');
   await expect(page.locator('main#main-content')).toBeAttached();
   await expect(page.locator('nav[aria-label="Main navigation"]')).toBeAttached();
  }
 });

 test('skip link is keyboard reachable and visibly focused', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip-link')).toBeFocused();
  const outline = await page.locator('a.skip-link').evaluate(el => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('solid');
 });

 test('muted text color token meets the AA contrast threshold on the paper surface', async ({ page }) => {
  for (const path of ['./','books.html','authors.html','publishing-services.html']) {
   await page.goto(path);
   const muted = await page.locator('html').evaluate(el => getComputedStyle(el).getPropertyValue('--muted').trim());
   expect(muted, 'Unexpected muted text color on ' + path).toBe('#647276');
  }
 });

 test('homepage metadata does not imply unavailable audio or video catalogues are published', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Explore confirmed published books, discover stories by mood, and use ORVANIA PUBLISHING reader and author tools.');
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', 'Explore confirmed published books, discover stories by mood, and use ORVANIA PUBLISHING reader and author tools.');
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute('content', 'Explore confirmed published books, discover stories by mood, and use ORVANIA PUBLISHING reader and author tools.');
 });

 test('homepage exposes canonical URL and valid publisher structured data', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://orvaniaglobal.com/');
  const graph = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(graph);
  expect(data['@context']).toBe('https://schema.org');
  expect(data['@graph'].some(item => item['@type'] === 'Organization' && item.name === 'ORVANIA PUBLISHING')).toBeTruthy();
  expect(data['@graph'].some(item => item['@type'] === 'WebSite' && item.publisher?.['@id'] === 'https://orvaniaglobal.com/#organization')).toBeTruthy();
 });

 test('robots and sitemap are available and reference the same site', async ({ page, baseURL }) => {
  const robots = await page.request.get(new URL('robots.txt', baseURL).toString());
  expect(robots.ok(), 'robots.txt HTTP status: ' + robots.status()).toBeTruthy();
  expect(await robots.text()).toContain('https://orvaniaglobal.com/sitemap.xml');
  const sitemap = await page.request.get(new URL('sitemap.xml', baseURL).toString());
  expect(sitemap.ok(), 'sitemap.xml HTTP status: ' + sitemap.status()).toBeTruthy();
  const xml = await sitemap.text();
  for (const path of ['books.html','authors.html','publishing-services.html','mood-discovery.html','audio-books.html','video-books.html','author-workspace.html','reader-portal.html']) {
   expect(xml).toContain('https://orvaniaglobal.com/' + path);
  }
  const entries = xml.split('<url>').slice(1).map(entry => entry.split('</url>')[0]);
  expect(entries).toHaveLength(9);
  for (const entry of entries) expect(entry).toContain('<lastmod>2026-12-21</lastmod>');
 });

 test('llms.txt describes only published site pages and contact route', async ({ page, baseURL }) => {
  const response = await page.request.get(new URL('llms.txt', baseURL).toString());
  expect(response.ok(), 'llms.txt HTTP status: ' + response.status()).toBeTruthy();
  const content = await response.text();
  expect(content).toContain('# ORVANIA PUBLISHING');
  expect(content).toContain('https://orvaniaglobal.com/books.html');
  expect(content).toContain('https://orvaniaglobal.com/authors.html');
  for (const path of ['mood-discovery.html','audio-books.html','video-books.html','author-workspace.html','reader-portal.html']) {
   expect(content).toContain('https://orvaniaglobal.com/' + path);
  }
 });

 test('homepage language toggle switches translated hero content', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('heading', { name: 'जहाँ हर कहानी को मिलता है अपना पाठक।' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
 });

 test('local page links work across every public page', async ({ page }) => {
  const pages = [
   './','books.html','authors.html','publishing-services.html',
   'mood-discovery.html','audio-books.html','video-books.html',
   'author-workspace.html','reader-portal.html'
  ];
  for (const path of pages) {
   await page.goto(path);
   const links = await page.locator('a[href]').evaluateAll(nodes =>
    nodes.map(a => a.getAttribute('href')).filter(h =>
     h && !h.startsWith('#') && !h.startsWith('mailto:') &&
     !h.startsWith('tel:') && !h.startsWith('http') &&
     !h.startsWith('javascript:') && !h.startsWith('data:')
    )
   );
   expect(links.length, 'No local links found on ' + path).toBeGreaterThan(0);
   for (const href of [...new Set(links)]) {
    const target = new URL(href, page.url());
    const response = await page.request.get(target.toString());
    expect(response.ok(), 'Broken local link on ' + path + ': ' + href + ' (HTTP ' + response.status() + ')').toBeTruthy();
   }
  }
 });

 test('books catalogue page loads with honest availability labels', async ({ page }) => {
  const response = await page.goto('books.html');
  expect(response, 'Books page navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Books page HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.getByRole('heading', { name: 'Stories worth discovering.' })).toBeVisible();
  await expect(page.getByText('Published · Available title')).toBeVisible();
  await expect(page.getByText('The Geography of Unanswered Letters')).toHaveCount(0);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Browse confirmed published titles from ORVANIA PUBLISHING.');
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', 'Discover confirmed published books from ORVANIA PUBLISHING.');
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


test.describe('ORVANIA page-level discovery metadata', () => {
 test('homepage, books and authors expose a working large social preview image', async ({ page, baseURL }) => {
  for (const path of ['./','books.html','authors.html']) {
   await page.goto(path);
   const imageUrl = await page.locator('meta[property="og:image"]').getAttribute('content');
   expect(imageUrl, 'Missing Open Graph image on ' + path).toBe('https://orvaniaglobal.com/assets/orvania-social-preview.png');
   await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
   await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', imageUrl);
   const imageResponse = await page.request.get(new URL('assets/orvania-social-preview.png', baseURL).toString());
   expect(imageResponse.ok(), 'Social preview image HTTP status: ' + imageResponse.status()).toBeTruthy();
   expect(imageResponse.headers()['content-type']).toContain('image/png');
  }
 });

 test('books and authors pages publish page-specific schema linked to the publisher', async ({ page }) => {
  for (const [path, expectedType] of [['books.html', 'CollectionPage'], ['authors.html', 'ProfilePage']]) {
   await page.goto(path);
   const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
   expect(scripts.length, 'Missing JSON-LD on ' + path).toBeGreaterThan(0);
   const graph = JSON.parse(scripts[0]);
   expect(graph['@context']).toBe('https://schema.org');
   expect(graph['@type']).toBe(expectedType);
   expect(graph.publisher?.['@id']).toBe('https://orvaniaglobal.com/#organization');
   expect(graph.isPartOf?.['@id']).toBe('https://orvaniaglobal.com/#website');
  }
 });
});


test('publishing services page exposes the shared large social preview image', async ({ page, baseURL }) => {
 await page.goto('publishing-services.html');
 const imageUrl = await page.locator('meta[property="og:image"]').getAttribute('content');
 expect(imageUrl, 'Missing Open Graph image on publishing services').toBe('https://orvaniaglobal.com/assets/orvania-social-preview.png');
 await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
 await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', imageUrl);
 const imageResponse = await page.request.get(new URL('assets/orvania-social-preview.png', baseURL).toString());
 expect(imageResponse.ok(), 'Social preview image HTTP status: ' + imageResponse.status()).toBeTruthy();
 expect(imageResponse.headers()['content-type']).toContain('image/png');
});


test('public pages provide a keyboard skip link to main content', async ({ page }) => {
  for (const path of ['mood-discovery.html','audio-books.html','video-books.html','author-workspace.html','reader-portal.html']) {
    await page.goto(path);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main-content')).toBeFocused();
  }
});

test('mood selection can be cleared with keyboard focus restored', async ({ page }) => {
 await page.goto('mood-discovery.html');
 const reset = page.getByRole('button', { name: 'Clear mood selection' });
 await expect(reset).toBeHidden();
 const first = page.getByRole('button', { name: /Thoughtful/ });
 await first.click();
 await expect(first).toHaveAttribute('aria-pressed', 'true');
 await expect(reset).toBeVisible();
 await reset.click();
 await expect(reset).toBeHidden();
 await expect(first).toBeFocused();
 await expect(first).toHaveAttribute('aria-pressed', 'false');
 await expect(page.getByText('Choose a mood above to discover a matching published title.')).toBeVisible();
});

test('reader catalogue has a properly contained published book card', async ({ page }) => {
 await page.goto('reader-portal.html');
 const card = page.locator('article.book-card');
 await expect(card).toHaveCount(1);
 await expect(card.getByRole('heading', { name: 'The Salt Pan Letters' })).toBeVisible();
 await expect(card.getByRole('link', { name: /View book details/ })).toHaveAttribute('href', 'books.html');
});

test('local media players stay hidden until a file is selected', async ({ page }) => {
 for (const [path, player] of [['audio-books.html','#audioPreview'],['video-books.html','#videoPreview']]) {
  await page.goto(path);
  await expect(page.locator(player)).toBeHidden();
 }
});

test('author workspace initializes counter and release readiness', async ({ page }) => {
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto('author-workspace.html');
 await expect(page.locator('#wordCount')).toHaveText('0');
 await expect(page.locator('#exportReleasePlan')).toBeDisabled();
 await page.locator('#manuscriptText').fill('A story begins');
 await expect(page.locator('#wordCount')).toHaveText('3');
 await expect(page.locator('#characterCount')).toHaveText('14');
 expect(errors).toEqual([]);
});

test('local media preview exposes selected filename and player', async ({ page }) => {
 for (const [path, input, player, label, mime, name] of [
  ['audio-books.html','#audioFile','#audioPreview','#audioFilename','audio/mpeg','sample.mp3'],
  ['video-books.html','#videoFile','#videoPreview','#videoFilename','video/mp4','sample.mp4']
 ]) {
  await page.goto(path);
  await page.locator(input).setInputFiles({ name, mimeType: mime, buffer: Buffer.from('preview test') });
  await expect(page.locator(player)).toBeVisible();
  await expect(page.locator(label)).toContainText(name);
  await page.locator(input).setInputFiles([]);
  await expect(page.locator(player)).toBeHidden();
  await expect(page.locator(label)).toHaveText('No file selected.');
 }
});
