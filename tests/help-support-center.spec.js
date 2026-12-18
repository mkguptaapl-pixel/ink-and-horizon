const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Help Centre & Support — local prototype', () => {
  test('shows the help centre boundary and FAQ knowledge base', async ({ page }) => {
    await page.goto('help-support-center.html');
    await expect(page.getByRole('heading', { name: 'Find the answer. Know your next step.' })).toBeVisible();
    await expect(page.getByText(/does not send email, open a company support ticket/i)).toBeVisible();
    await expect(page.locator('#faqList .faq')).toHaveCount(10);
  });

  test('searches knowledge base articles by keyword', async ({ page }) => {
    await page.goto('help-support-center.html');
    await page.locator('#globalSearch').fill('royalty');
    await expect(page.locator('#faqList .faq:visible')).toHaveCount(1);
    await expect(page.locator('#faqList .faq:visible')).toContainText('royalty');
    await page.locator('#globalSearch').fill('unmatched query');
    await expect(page.locator('#faqEmpty')).toBeVisible();
  });

  test('filters FAQ articles by category', async ({ page }) => {
    await page.goto('help-support-center.html');
    await page.locator('#categoryFilter').selectOption('Manuscript');
    await expect(page.locator('#faqList .faq:visible')).toHaveCount(2);
    await page.locator('#categoryFilter').selectOption('All');
    await expect(page.locator('#faqList .faq:visible')).toHaveCount(10);
  });

  test('opens an FAQ answer without leaving the page', async ({ page }) => {
    await page.goto('help-support-center.html');
    const item = page.locator('#faqList .faq').filter({ hasText: 'Can I upload my manuscript for review here?' });
    await item.locator('summary').click();
    await expect(item).toHaveAttribute('open', '');
    await expect(item).toContainText('This help centre does not accept files');
  });

  test('creates only a local support request draft', async ({ page }) => {
    await page.goto('help-support-center.html');
    await page.locator('#requestCategory').selectOption('Author account');
    await page.locator('#requestSubject').fill('Unable to open my author workspace');
    await page.locator('#requestMessage').fill('Please advise how to access the author workspace.');
    await page.getByRole('button', { name: 'Create local request draft' }).click();
    await expect(page.locator('#ticketList')).toContainText('ORV-DEMO-001');
    await expect(page.locator('#formStatus')).toContainText('No message was sent');
    await expect(page.locator('#exportDrafts')).toBeEnabled();
  });

  test('exports local drafts and supports clearing them', async ({ page }) => {
    await page.goto('help-support-center.html');
    await page.locator('#requestCategory').selectOption('Publishing enquiry');
    await page.locator('#requestSubject').fill('Question about a quote');
    await page.locator('#requestMessage').fill('Please explain what is included in a project-specific quotation.');
    await page.getByRole('button', { name: 'Create local request draft' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export drafts JSON' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-support-request-drafts.json');
    await expect(page.locator('#formStatus')).toContainText('They have not been submitted');
    await page.getByRole('button', { name: 'Clear drafts' }).click();
    await expect(page.locator('#ticketList .empty')).toBeVisible();
  });

  test('public navigation links to Help & Support', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('.nav-links a[href="help-support-center.html"]')).toHaveText('Help & Support');
  });

  test('help page makes no external requests', async ({ page }) => {
    const external = [];
    page.on('request', request => {
      if (new URL(request.url()).origin !== 'http://127.0.0.1:4173') external.push(request.url());
    });
    await page.goto('help-support-center.html');
    await expect(page.getByRole('heading', { name: 'Frequently asked questions' })).toBeVisible();
    expect(external).toEqual([]);
  });
});
