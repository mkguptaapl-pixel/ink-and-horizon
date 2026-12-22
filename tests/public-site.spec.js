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

 test('homepage makes the local author workspace discoverable from navigation and footer', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('nav[aria-label="Main navigation"] a[href="author-workspace.html"]')).toHaveText('Author Workspace');
  await expect(page.locator('footer a[href="author-workspace.html"]')).toHaveText('Author Workspace');
  await expect(page.locator('a[href="author-workspace.html"]')).toHaveCount(2);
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
  for (const path of ['books.html','authors.html','publishing-services.html']) {
   expect(xml).toContain('https://orvaniaglobal.com/' + path);
  }
  const entries = xml.split('<url>').slice(1).map(entry => entry.split('</url>')[0]);
  expect(entries).toHaveLength(4);
  for (const entry of entries) expect(entry).toContain('<lastmod>2026-12-20</lastmod>');
 });

 test('llms.txt describes only published site pages and contact route', async ({ page, baseURL }) => {
  const response = await page.request.get(new URL('llms.txt', baseURL).toString());
  expect(response.ok(), 'llms.txt HTTP status: ' + response.status()).toBeTruthy();
  const content = await response.text();
  expect(content).toContain('# ORVANIA PUBLISHING');
  expect(content).toContain('https://orvaniaglobal.com/books.html');
  expect(content).toContain('https://orvaniaglobal.com/authors.html');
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


test('publishing services clearly separates paid author and reader offers without activating checkout', async ({ page }) => {
 await page.goto('publishing-services.html');
 const authors = page.locator('#author-paid-services');
 const readers = page.locator('#reader-paid-services');
 await expect(authors).toBeVisible();
 await expect(readers).toBeVisible();
 await expect(authors.getByRole('heading', { name: 'Author services' })).toBeVisible();
 await expect(readers.getByRole('heading', { name: 'Reader services' })).toBeVisible();
 await expect(authors.getByText(/Quote required:/).first()).toBeVisible();
 await expect(readers.getByText(/Each listing will show its format, final price and applicable charges before purchase/)).toBeVisible();
 await expect(page.getByText('Checkout is not active yet')).toBeVisible();
 await expect(page.getByRole('link', { name: 'Request an author service quote' })).toHaveAttribute('href', 'index.html#publishing');
 await expect(page.getByRole('link', { name: 'Ask about reader editions' })).toHaveAttribute('href', 'index.html#contact');
});


test('publishing services offers tiered, transparent plans without invented prices or live checkout', async ({ page }) => {
 await page.goto('publishing-services.html');
 const plans = page.locator('#publishing-plans');
 await expect(plans).toBeVisible();
 for (const name of ['Basic', 'Standard', 'Premium', 'Custom']) {
  await expect(plans.getByRole('heading', { name: name + ' plan' })).toBeVisible();
 }
 await expect(plans.getByRole('table', { name: 'Publishing plan feature comparison' })).toBeVisible();
 await expect(plans.getByText('Price provided after project review', { exact: true })).toHaveCount(4);
 await expect(plans.getByText(/ISBN and distribution availability are confirmed per project/i)).toBeVisible();
 await expect(plans.getByText(/No plan guarantees sales, reviews or bestseller status/i)).toBeVisible();
 await expect(plans.getByRole('link', { name: /Request a scoped quote/i })).toHaveAttribute('href', 'index.html#publishing');
 await expect(page.getByText('Checkout is not active yet')).toBeVisible();
});


test('publishing services explains a self-publishing workflow and author controls without promising unavailable integrations', async ({ page }) => {
 await page.goto('publishing-services.html');
 const diy = page.locator('#self-publishing-workflow');
 await expect(diy).toBeVisible();
 for (const heading of ['Book setup', 'Manuscript preparation', 'Cover and interior', 'Formats and distribution', 'Price and royalty review', 'Proof and release']) {
  await expect(diy.getByRole('heading', { name: heading })).toBeVisible();
 }
 await expect(diy.getByText(/sales and royalty reports appear only when verified sales data is connected/i)).toBeVisible();
 await expect(diy.getByText(/ORVANIA does not currently promise print-on-demand fulfilment or third-party marketplace distribution/i)).toBeVisible();
 await expect(diy.getByRole('link', { name: /Open author workspace/i })).toHaveAttribute('href', 'author-workspace.html');
});


test('author workspace provides a local-only book setup brief that survives refresh', async ({ page }) => {
 await page.goto('author-workspace.html');
 await expect(page.getByRole('heading', { name: 'Your book project', exact: true })).toBeVisible();
 await page.getByRole('region', { name: 'Your book project' }).getByLabel('Book title', { exact: true }).fill('A Test Novel');
 await page.getByRole('region', { name: 'Your book project' }).getByLabel('Author name', { exact: true }).fill('Test Author');
 await page.getByLabel('Primary language').selectOption('English');
 await page.getByRole('region', { name: 'Your book project' }).getByRole('textbox', { name: 'Genre', exact: true }).fill('Literary fiction');
 await page.getByLabel('Planned format').selectOption('Paperback and ebook');
 await page.getByRole('region', { name: 'Your book project' }).getByLabel('Approximate word count', { exact: true }).fill('65000');
 await page.getByLabel('Short project description').fill('A story about memory and belonging.');
 await page.getByRole('button', { name: 'Save project brief' }).click();
 await expect(page.locator('#save-status')).toContainText('saved in this browser');
 await page.reload();
 await expect(page.getByRole('region', { name: 'Your book project' }).getByLabel('Book title', { exact: true })).toHaveValue('A Test Novel');
 await expect(page.getByRole('region', { name: 'Your book project' }).getByLabel('Author name', { exact: true })).toHaveValue('Test Author');
 await expect(page.getByText(/This workspace saves data only in this browser/i)).toBeVisible();
 await expect(page.getByText(/No manuscript upload, payment, ISBN assignment or distribution action is performed/i)).toBeVisible();
});


test('author workspace tracks production checklist completion and restores it after refresh', async ({ page }) => {
 await page.goto('author-workspace.html');
 const checklist = page.getByRole('region', { name: 'Production readiness checklist' });
 await expect(checklist).toBeVisible();
 await expect(checklist.getByText('0 of 6 complete')).toBeVisible();
 await checklist.getByLabel('Manuscript reviewed and finalised').check();
 await checklist.getByLabel('Editing or proofreading scope confirmed').check();
 await expect(checklist.getByText('2 of 6 complete')).toBeVisible();
 await page.reload();
 const restored = page.getByRole('region', { name: 'Production readiness checklist' });
 await expect(restored.getByLabel('Manuscript reviewed and finalised')).toBeChecked();
 await expect(restored.getByLabel('Editing or proofreading scope confirmed')).toBeChecked();
 await expect(restored.getByText('2 of 6 complete')).toBeVisible();
});


test('saving book details does not erase the production readiness checklist', async ({ page }) => {
 await page.goto('author-workspace.html');
 await page.getByRole('region', { name: 'Your book project' }).getByLabel('Book title', { exact: true }).fill('Checklist Retention');
 await page.getByRole('region', { name: 'Your book project' }).getByLabel('Author name', { exact: true }).fill('Test Author');
 await page.getByLabel('Manuscript reviewed and finalised').check();
 await page.getByRole('button', { name: 'Save project brief' }).click();
 await page.reload();
 await expect(page.getByLabel('Manuscript reviewed and finalised')).toBeChecked();
 await expect(page.getByText('1 of 6 complete')).toBeVisible();
});



test('author workspace presents the four-stage publishing journey and bilingual book information', async ({ page }) => {
 await page.goto('author-workspace.html');
 const diy = page.getByRole('region', { name: 'Guided publishing workflow' });
 await expect(diy.getByRole('heading', { name: 'Book Information' })).toBeVisible();
 for (const label of ['Book Language', 'Book Title (Hindi)', 'Book Title (English)', 'Book Subtitle (optional)', 'Author Name (Hindi)', 'Author Name (English)', 'Enter Contributors (optional)', 'Book Genre']) {
  await expect(diy.locator('#diy-language, #diy-title-hindi, #diy-title-english, #diy-subtitle, #diy-author-hindi, #diy-author-english, #diy-contributors, #diy-genre').nth(['Book Language','Book Title (Hindi)','Book Title (English)','Book Subtitle (optional)','Author Name (Hindi)','Author Name (English)','Enter Contributors (optional)','Book Genre'].indexOf(label))).toBeAttached();
 }
 for (const step of ['Book Information', 'Book Content & Design', 'Distribution & Pricing', 'Blurb and Metadata']) {
  await expect(diy.getByRole('button', { name: new RegExp(step, 'i') })).toBeVisible();
 }
});

test('publishing specifications expose book size, binding, interior, paper and cover choices', async ({ page }) => {
 await page.goto('author-workspace.html');
 const diy = page.getByRole('region', { name: 'Guided publishing workflow' });
 await diy.locator('#diy-language').selectOption('English');
 await diy.locator('#diy-title-english').fill('Test Book');
 await diy.locator('#diy-author-english').fill('Test Author');
 await diy.locator('#diy-genre').selectOption('Fiction');
 await diy.getByRole('button', { name: /Book Content & Design/i }).click();
 for (const label of ['Book size', 'Binding type', 'Book interior', 'Paper type', 'Book cover lamination', 'Interior Design', 'Cover Design']) {
  await expect(diy.getByLabel(label, { exact: true })).toBeVisible();
 }
 await expect(diy.getByText(/File selection is a local planning record only/i)).toBeVisible();
});

test('publishing metadata enforces description, biography and five-keyword guidance', async ({ page }) => {
 await page.goto('author-workspace.html');
 const diy = page.getByRole('region', { name: 'Guided publishing workflow' });
 await diy.locator('#diy-language').selectOption('English');
 await diy.locator('#diy-title-english').fill('Test Book');
 await diy.locator('#diy-author-english').fill('Test Author');
 await diy.locator('#diy-genre').selectOption('Fiction');
 await diy.getByRole('button', { name: /Blurb and Metadata/i }).click();
 await expect(diy.locator('#diy-description')).toHaveAttribute('maxlength', '1500');
 await expect(diy.locator('#diy-bio')).toHaveAttribute('maxlength', '2500');
 await expect(diy.getByText(/up to 5 keywords/i)).toBeVisible();
});

test('publishing workflow saves bilingual information and current stage locally across refresh', async ({ page }) => {
 await page.goto('author-workspace.html');
 const diy = page.getByRole('region', { name: 'Guided publishing workflow' });
 await diy.locator('#diy-language').selectOption('English');
 await diy.locator('#diy-genre').selectOption('Fiction');
 await diy.locator('#diy-title-hindi').fill('नमक के खेत के पत्र');
 await diy.locator('#diy-title-english').fill('The Salt Pan Letters');
 await diy.locator('#diy-author-english').fill('Mayank K. Gupta');
 await diy.getByRole('button', { name: /Save stage/i }).click();
 await expect(diy.locator('#diy-status')).toContainText(/saved in this browser/i);
 await diy.getByRole('button', { name: /Distribution & Pricing/i }).click();
 await expect(diy.getByRole('heading', { name: 'Distribution & Pricing' })).toBeVisible();
 await page.reload();
 const restored = page.getByRole('region', { name: 'Guided publishing workflow' });
 await expect(restored.getByRole('heading', { name: 'Distribution & Pricing' })).toBeVisible();
 await restored.getByRole('button', { name: /Book Information/i }).click();
 await expect(restored.locator('#diy-title-hindi')).toHaveValue('नमक के खेत के पत्र');
 await expect(restored.locator('#diy-title-english')).toHaveValue('The Salt Pan Letters');
});


test('publishing metadata prevents saving more than five keywords', async ({ page }) => {
 await page.goto('author-workspace.html');
 const diy = page.getByRole('region', { name: 'Guided publishing workflow' });
 await diy.locator('#diy-language').selectOption('English');
 await diy.locator('#diy-title-english').fill('Test Book');
 await diy.locator('#diy-author-english').fill('Test Author');
 await diy.locator('#diy-genre').selectOption('Fiction');
 await diy.getByRole('button', { name: /Blurb and Metadata/i }).click();
 await diy.locator('#diy-description').fill('A compelling test description.');
 await diy.locator('#diy-bio').fill('A short test biography.');
 await diy.locator('#diy-category').fill('Fiction');
 await diy.locator('#diy-keywords').fill('one, two, three, four, five, six');
 await diy.getByRole('button', { name: 'Save stage' }).click();
 await expect(diy.locator('#diy-status')).toContainText('no more than five keywords');
});


test('publishing workflow validates required book information before marking the stage complete', async ({ page }) => {
 await page.goto('author-workspace.html');
 const diy = page.getByRole('region', { name: 'Guided publishing workflow' });
 await diy.getByRole('button', { name: 'Save stage' }).click();
 await expect(diy.locator('#diy-status')).toContainText('Complete Book Language');
 await expect(diy.getByRole('button', { name: /Book Information/i })).not.toContainText('✓');
});

test('author can export the complete publishing brief without uploading source files', async ({ page }) => {
 await page.goto('author-workspace.html');
 const diy = page.getByRole('region', { name: 'Guided publishing workflow' });
 await diy.locator('#diy-title-english').fill('An Export Test');
 await diy.locator('#diy-author-english').fill('Test Author');
 await diy.locator('#diy-language').selectOption('English');
 await diy.locator('#diy-genre').selectOption('Fiction');
 const downloadPromise = page.waitForEvent('download');
 await diy.getByRole('button', { name: 'Download publishing brief' }).click();
 const download = await downloadPromise;
 expect(download.suggestedFilename()).toBe('orvania-publishing-brief.txt');
});


test('cover design brief captures print-cover requirements and persists locally', async ({ page }) => {
 await page.goto('author-workspace.html');
 const brief = page.getByRole('region', { name: 'Cover design brief' });
 await expect(brief).toBeVisible();
 await brief.getByLabel('Cover title', { exact: true }).fill('The Salt Pan Letters');
 await brief.getByLabel('Cover subtitle', { exact: true }).fill('A novel');
 await brief.getByLabel('Author name on cover', { exact: true }).fill('Mayank K. Gupta');
 await brief.getByLabel('Trim size', { exact: true }).selectOption('6 × 9 in');
 await brief.getByLabel('Cover type', { exact: true }).selectOption('Paperback front, spine and back');
 await brief.getByLabel('Genre and shelf', { exact: true }).fill('Literary fiction');
 await brief.getByLabel('Back cover description', { exact: true }).fill('A story of memory and belonging.');
 await brief.getByLabel('Estimated page count', { exact: true }).fill('320');
 await brief.getByLabel('Target readers', { exact: true }).fill('Adult literary fiction readers');
 await brief.getByLabel('Visual direction', { exact: true }).fill('Minimal, atmospheric, coastal landscape');
 await brief.getByRole('button', { name: 'Save cover brief' }).click();
 await expect(brief.locator('#cover-brief-status')).toContainText('saved in this browser');
 await page.reload();
 const restored = page.getByRole('region', { name: 'Cover design brief' });
 await expect(restored.getByLabel('Cover title', { exact: true })).toHaveValue('The Salt Pan Letters');
 await expect(restored.getByLabel('Trim size', { exact: true })).toHaveValue('6 × 9 in');
});

test('author-controlled production milestones persist and calculate completion', async ({ page }) => {
 await page.goto('author-workspace.html');
 const milestones = page.getByRole('region', { name: 'Production milestones' });
 await expect(milestones).toBeVisible();
 await expect(milestones.getByText('0 of 6 milestones complete')).toBeVisible();
 await milestones.getByLabel('Project brief approved').check();
 await milestones.getByLabel('Manuscript ready').check();
 await expect(milestones.getByText('2 of 6 milestones complete')).toBeVisible();
 await page.reload();
 const restored = page.getByRole('region', { name: 'Production milestones' });
 await expect(restored.getByLabel('Project brief approved')).toBeChecked();
 await expect(restored.getByLabel('Manuscript ready')).toBeChecked();
 await expect(restored.getByText('2 of 6 milestones complete')).toBeVisible();
 await expect(restored.getByText(/Owner-updated planning tracker/i)).toBeVisible();
});


test('manuscript readiness brief captures editorial, file and rights declarations and persists locally', async ({ page }) => {
 await page.goto('author-workspace.html');
 const brief = page.getByRole('region', { name: 'Manuscript readiness brief' });
 await expect(brief).toBeVisible();
 await brief.getByLabel('Manuscript status', { exact: true }).selectOption('Complete draft');
 await brief.getByLabel('Manuscript language', { exact: true }).selectOption('English');
 await brief.getByLabel('Approximate word count', { exact: true }).fill('65000');
 await brief.getByLabel('Manuscript file format', { exact: true }).selectOption('DOCX');
 await brief.getByLabel('Editing status', { exact: true }).selectOption('Copyedited');
 await brief.getByLabel('Rights and permissions reviewed', { exact: true }).check();
 await brief.getByLabel('Readiness notes', { exact: true }).fill('Final proofread pending.');
 await brief.getByRole('button', { name: 'Save manuscript brief' }).click();
 await expect(brief.locator('#manuscript-brief-status')).toContainText('saved in this browser');
 await page.reload();
 const restored = page.getByRole('region', { name: 'Manuscript readiness brief' });
 await expect(restored.getByLabel('Manuscript status', { exact: true })).toHaveValue('Complete draft');
 await expect(restored.getByLabel('Approximate word count', { exact: true })).toHaveValue('65000');
 await expect(restored.getByLabel('Rights and permissions reviewed', { exact: true })).toBeChecked();
 await expect(restored.getByText(/No manuscript file is uploaded or transmitted/i)).toBeVisible();
});

test('manuscript readiness does not mark a manuscript ready without required review declarations', async ({ page }) => {
 await page.goto('author-workspace.html');
 const brief = page.getByRole('region', { name: 'Manuscript readiness brief' });
 await expect(brief).toBeVisible();
 await brief.getByRole('button', { name: 'Save manuscript brief' }).click();
 await expect(brief.locator('#manuscript-brief-status')).toContainText(/complete the manuscript status, language and word count/i);
});

test('interior formatting brief captures print layout specifications and persists locally', async ({ page }) => {
 await page.goto('author-workspace.html');
 const brief = page.getByRole('region', { name: 'Interior formatting brief' });
 await expect(brief).toBeVisible();
 await brief.getByLabel('Trim size', { exact: true }).selectOption('6 × 9 in');
 await brief.getByLabel('Binding type', { exact: true }).selectOption('Paperback');
 await brief.getByLabel('Estimated page count', { exact: true }).fill('320');
 await brief.getByLabel('Paper stock', { exact: true }).selectOption('Cream');
 await brief.getByLabel('Inside margin (inches)', { exact: true }).fill('0.75');
 await brief.getByLabel('Outside margin (inches)', { exact: true }).fill('0.5');
 await brief.getByLabel('Top margin (inches)', { exact: true }).fill('0.6');
 await brief.getByLabel('Bottom margin (inches)', { exact: true }).fill('0.6');
 await brief.getByLabel('Body font', { exact: true }).selectOption('Garamond');
 await brief.getByLabel('Body font size (pt)', { exact: true }).fill('11');
 await brief.getByLabel('Line spacing', { exact: true }).selectOption('1.15');
 await brief.getByLabel('Chapter opening', { exact: true }).selectOption('New page');
 await brief.getByLabel('Page numbering', { exact: true }).selectOption('Front matter Roman, main text Arabic');
 await brief.getByRole('button', { name: 'Save interior brief' }).click();
 await expect(brief.locator('#interior-brief-status')).toContainText('saved in this browser');
 await page.reload();
 const restored = page.getByRole('region', { name: 'Interior formatting brief' });
 await expect(restored.getByLabel('Trim size', { exact: true })).toHaveValue('6 × 9 in');
 await expect(restored.getByLabel('Inside margin (inches)', { exact: true })).toHaveValue('0.75');
 await expect(restored.getByLabel('Body font', { exact: true })).toHaveValue('Garamond');
 await expect(restored.getByText(/Planning specification only; printer requirements must be confirmed/i)).toBeVisible();
});

test('interior formatting brief rejects invalid page count and margin values', async ({ page }) => {
 await page.goto('author-workspace.html');
 const brief = page.getByRole('region', { name: 'Interior formatting brief' });
 await expect(brief).toBeVisible();
 await brief.getByLabel('Estimated page count', { exact: true }).fill('0');
 await brief.getByLabel('Inside margin (inches)', { exact: true }).fill('-0.2');
 await brief.getByRole('button', { name: 'Save interior brief' }).click();
 await expect(brief.locator('#interior-brief-status')).toContainText(/enter a valid page count and positive margin values/i);
});

test('paid author and reader services switch between English and Hindi', async ({ page }) => {
 await page.goto('publishing-services.html');
 const authors = page.locator('#author-paid-services');
 const readers = page.locator('#reader-paid-services');

 await expect(authors.getByRole('heading', { name: 'Author services' })).toBeVisible();
 await expect(readers.getByRole('heading', { name: 'Reader services' })).toBeVisible();

 await page.getByRole('button', { name: 'हिन्दी' }).click();
 await expect(authors.getByRole('heading', { name: 'लेखकों के लिए सेवाएँ' })).toBeVisible();
 await expect(authors.getByText(/अपनी किताब के लिए ज़रूरी सहायता चुनें/)).toBeVisible();
 await expect(readers.getByRole('heading', { name: 'पाठकों के लिए सेवाएँ' })).toBeVisible();
 await expect(readers.getByText(/पाठक केवल वही संस्करण खरीद सकेंगे/)).toBeVisible();
 await expect(authors.getByText(/लिखित कोटेशन आवश्यक/).first()).toBeVisible();
 await expect(authors.getByText('संपादकीय', { exact: true })).toBeVisible();
 await expect(readers.getByText(/उपलब्धता और कीमत खरीद से पहले दिखाई जाएगी/)).toBeVisible();

 await page.getByRole('button', { name: 'English' }).click();
 await expect(authors.getByRole('heading', { name: 'Author services' })).toBeVisible();
 await expect(readers.getByRole('heading', { name: 'Reader services' })).toBeVisible();
});


test('publishing services Hindi mode translates navigation, routes, plans, workflow, FAQ and footer', async ({ page }) => {
 await page.goto('publishing-services.html');
 await page.getByRole('button', { name: 'हिन्दी' }).click();
 await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
 await expect(page.locator('header nav a[href="book-design-studio.html"]')).toHaveText('पुस्तक डिज़ाइन स्टूडियो');
 await expect(page.getByRole('heading', { name: 'प्रकाशन का तरीका चुनें।' })).toBeVisible();
 await expect(page.getByRole('heading', { name: 'पारंपरिक प्रकाशन' })).toBeVisible();
 await expect(page.getByRole('heading', { name: 'बेसिक योजना' })).toBeVisible();
 await expect(page.getByRole('heading', { name: 'लेखकों के लिए सेवाएँ' })).toBeVisible();
 await expect(page.getByRole('heading', { name: 'पाठकों के लिए सेवाएँ' })).toBeVisible();
 await expect(page.getByRole('heading', { name: 'पांडुलिपि की तैयारी' })).toBeVisible();
 await expect(page.getByRole('heading', { name: 'क्या हर पांडुलिपि स्वीकार की जाएगी?' })).toBeVisible();
 await expect(page.locator('footer a[href="index.html"]')).toHaveText('मुख्य पृष्ठ');
 await page.getByRole('button', { name: 'English' }).click();
 await expect(page.locator('html')).toHaveAttribute('lang', 'en');
 await expect(page.getByRole('heading', { name: 'Choose how to publish.' })).toBeVisible();
});

test('audiobook services separate free author tools from optional paid ORVANIA production', async ({ page }) => {
 await page.goto('publishing-services.html');
 const tools = page.locator('#free-ai-audiobook-tools');
 const paid = page.locator('#professional-audiobook-services');
 await expect(tools.getByRole('heading', { name: 'Free AI Audiobook Tools' })).toBeVisible();
 await expect(tools.getByRole('link', { name: /Mithi Tiny/i })).toHaveAttribute('href', 'https://huggingface.co/Oomni/mithi-tiny');
 await expect(tools.getByRole('link', { name: /Speechma/i })).toHaveAttribute('href', 'https://speechma.com/');
 await expect(tools.getByRole('link', { name: /TTSMaker/i })).toHaveAttribute('href', 'https://ttsmaker.com/');
 for (const link of await tools.locator('a[target="_blank"]').all()) {
  await expect(link).toHaveAttribute('rel', /noopener/);
 }
 await expect(tools.getByText(/2,000 characters per conversion/i)).toBeVisible();
 await expect(tools.locator('strong').filter({ hasText: 'Apache-2.0' })).toBeVisible();
 await expect(tools.getByText(/commercial-use rights to generated audio/i)).toBeVisible();
 await expect(paid.getByRole('heading', { name: 'Professional Audiobook Production' })).toBeVisible();
 await expect(paid.getByText(/₹999/i)).toBeVisible();
 await expect(paid.getByText(/₹1,999/i)).toBeVisible();
 await expect(paid.getByText(/₹9,999/i)).toBeVisible();
 await expect(paid.getByText(/written quotation and author approval/i)).toBeVisible();
 await expect(paid.getByText(/No payment is collected on this page/i)).toBeVisible();
});

test('audiobook tools and professional service content translate into Hindi', async ({ page }) => {
 await page.goto('publishing-services.html');
 await page.getByRole('button', { name: 'हिन्दी' }).click();
 const tools = page.locator('#free-ai-audiobook-tools');
 const paid = page.locator('#professional-audiobook-services');
 await expect(tools.getByRole('heading', { name: 'मुफ़्त AI ऑडियोबुक टूल' })).toBeVisible();
 await expect(paid.getByRole('heading', { name: 'प्रोफेशनल ऑडियोबुक निर्माण' })).toBeVisible();
 await expect(tools.getByText(/ऑडियोबुक बेचने या वितरित करने से पहले व्यावसायिक अधिकार/i)).toBeVisible();
 await page.getByRole('button', { name: 'English' }).click();
 await expect(tools.getByRole('heading', { name: 'Free AI Audiobook Tools' })).toBeVisible();
});

test('author workspace captures audiobook format and production preference in a local brief', async ({ page }) => {
 await page.goto('author-workspace.html');
 const formats = page.locator('#diy-formats');
 const formatOptions = await formats.locator('option').allTextContents();
 expect(formatOptions).toContain('Audiobook');
 expect(formatOptions).toContain('eBook and audiobook');
 await page.locator('#diy-language').selectOption('English');
 await page.locator('#diy-genre').selectOption('Fiction');
 await page.locator('#diy-title-english').fill('Test Audio Title');
 await page.locator('#diy-author-english').fill('Test Author');
 await page.locator('.diy-step[data-step="2"]').click();
 await page.locator('#diy-formats').selectOption('eBook and audiobook');
 const service = page.locator('#diy-audiobook-service');
 await expect(service).toBeVisible();
 await service.selectOption('Free AI tools — author self-service');
 await page.locator('#diy-save').click();
 await expect(page.locator('#diy-status')).toContainText('Stage saved');
 const downloadPromise = page.waitForEvent('download');
 await page.locator('#diy-export').click();
 const download = await downloadPromise;
 expect(download.suggestedFilename()).toBe('orvania-publishing-brief.txt');
 const stream = await download.createReadStream();
 let output = '';
 for await (const chunk of stream) output += chunk.toString();
 expect(output).toContain('formats: eBook and audiobook');
 expect(output).toContain('audiobookService: Free AI tools — author self-service');
 await expect(page.locator('#diy-workflow')).toContainText(/file is not uploaded or stored/i);
});

test('author workspace links audiobook choices to the matching service information', async ({ page }) => {
 await page.goto('author-workspace.html');
 await expect(page.locator('#diy-workflow a[href="publishing-services.html#free-ai-audiobook-tools"]')).toHaveText('Review free AI audiobook tools');
 await expect(page.locator('#diy-workflow a[href="publishing-services.html#professional-audiobook-services"]')).toHaveText('View ORVANIA audiobook production options');
 await expect(page.locator('#diy-workflow')).toContainText('Your manuscript is not sent from this workspace');
});


test('publishing and cover brief downloads use real line breaks between fields', async ({ page }) => {
 await page.goto('author-workspace.html');
 await page.locator('#book-title').fill('Project Line Break Test');
 await page.locator('#author-name').fill('Test Author');
 const projectDownloadPromise = page.waitForEvent('download');
 await page.locator('#export-brief').click();
 const projectDownload = await projectDownloadPromise;
 const projectStream = await projectDownload.createReadStream();
 let projectText = '';
 for await (const chunk of projectStream) projectText += chunk.toString();
 expect(projectText.split(/\r?\n/)).toContain('Book title: Project Line Break Test');
 expect(projectText.split(/\r?\n/)).toContain('Author: Test Author');
 await page.locator('#diy-language').selectOption('English');
 await page.locator('#diy-genre').selectOption('Fiction');
 await page.locator('#diy-title-english').fill('Line Break Test Book');
 await page.locator('#diy-author-english').fill('Test Author');
 await page.locator('.diy-step[data-step="2"]').click();
 await page.locator('#diy-formats').selectOption('eBook and audiobook');

 const publishingDownloadPromise = page.waitForEvent('download');
 await page.locator('#diy-export').click();
 const publishingDownload = await publishingDownloadPromise;
 const publishingStream = await publishingDownload.createReadStream();
 let publishingText = '';
 for await (const chunk of publishingStream) publishingText += chunk.toString();
 expect(publishingText.split(/\r?\n/)).toContain('titleEnglish: Line Break Test Book');
 expect(publishingText.split(/\r?\n/)).toContain('formats: eBook and audiobook');

 await page.locator('#cover-title').fill('Cover Line Break Test');
 await page.locator('#cover-author').fill('Test Author');
 const coverDownloadPromise = page.waitForEvent('download');
 await page.locator('#cover-brief-export').click();
 const coverDownload = await coverDownloadPromise;
 const coverStream = await coverDownload.createReadStream();
 let coverText = '';
 for await (const chunk of coverStream) coverText += chunk.toString();
 expect(coverText.split(/\r?\n/)).toContain('Cover title: Cover Line Break Test');
 expect(coverText.split(/\r?\n/)).toContain('Author name on cover: Test Author');
});


test('author workspace keeps selected PDF files local and never sends them to external services', async ({ page }) => {
 const requests = [];
 page.on('request', request => requests.push(request.url()));
 await page.goto('author-workspace.html');
 await page.locator('#diy-language').selectOption('English');
 await page.locator('#diy-genre').selectOption('Fiction');
 await page.locator('#diy-title-english').fill('Private Manuscript Test');
 await page.locator('#diy-author-english').fill('Test Author');
 await page.locator('.diy-step[data-step="1"]').click();
 await page.locator('#diy-interior-file').setInputFiles({
  name: 'private-manuscript.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4 private test content')
 });
 await page.locator('#diy-cover-file').setInputFiles({
  name: 'private-cover.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4 private cover test')
 });
 await page.locator('#diy-save').click();
 const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('orvania.authorProjectBrief.v1')));
 expect(saved.publishingWorkflow.fileNames.interior).toContain('private-manuscript.pdf');
 expect(saved.publishingWorkflow.fileNames.cover).toContain('private-cover.pdf');
 expect(JSON.stringify(saved)).not.toContain('private test content');
 expect(JSON.stringify(saved)).not.toContain('private cover test');
 const origin = new URL(page.url()).origin;
 expect(requests.every(url => new URL(url).origin === origin)).toBeTruthy();
 await expect(page.locator('#interior-file-note')).toContainText('not uploaded');
 await expect(page.locator('#cover-file-note')).toContainText('not uploaded');
});


test('ORVANIA main publishing pages keep local links and fragment targets valid', async ({ page, request }) => {
 const sourcePages = ['index.html', 'publishing-services.html', 'author-workspace.html'];
 const destinations = new Map();
 for (const source of sourcePages) {
  await page.goto(source);
  const hrefs = await page.locator('a[href]').evaluateAll(links =>
   links.map(link => link.getAttribute('href')).filter(Boolean)
  );
  for (const href of hrefs) {
   const target = new URL(href, page.url());
   if (target.origin !== new URL(page.url()).origin) continue;
   if (target.protocol !== 'http:' && target.protocol !== 'https:') continue;
   destinations.set(target.href, target);
  }
 }
 for (const target of destinations.values()) {
  const response = await request.get(target.origin + target.pathname + target.search);
  expect(response.ok(), 'local destination should load: ' + target.pathname).toBeTruthy();
  if (target.hash) {
   await page.goto(target.href);
   const fragment = decodeURIComponent(target.hash.slice(1));
   const found = await page.locator('[id]').evaluateAll((elements, expected) =>
    elements.some(element => element.id === expected), fragment
   );
   expect(found, 'fragment should exist: ' + target.pathname + target.hash).toBeTruthy();
  }
 }
});
