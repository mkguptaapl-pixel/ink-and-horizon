const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Sales & Royalty Analytics — local prototype', () => {
  test('shows financial disclaimer and starts with no imported records', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await expect(page.getByRole('heading', { name: 'Understand your book performance.' })).toBeVisible();
    await expect(page.getByText(/No retailer\/distributor feed, bank, payment provider/i)).toBeVisible();
    await expect(page.locator('#rowCount')).toHaveText('0');
  });

  test('loads synthetic statements and keeps currency totals separate', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.getByRole('button', { name: 'Load sample statements' }).click();
    await expect(page.locator('#statementRows tr')).toHaveCount(4);
    await expect(page.locator('#unitCount')).toHaveText('199');
    await expect(page.locator('#returnCount')).toHaveText('16');
    await expect(page.locator('#receiptGroups')).toHaveText('₹26,200 · $190');
    await expect(page.locator('#royaltyGroups')).toHaveText('₹13,100 · $76');
    await expect(page.locator('#currencyCount')).toHaveText('2');
  });

  test('validates that returns cannot exceed reported units', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.locator('#channel').fill('Test channel');
    await page.locator('#territory').fill('India');
    await page.locator('#units').fill('5');
    await page.locator('#returns').fill('8');
    await page.getByRole('button', { name: 'Add statement row' }).click();
    await expect(page.locator('#entryStatus')).toContainText('returns cannot exceed units sold');
    await expect(page.locator('#rowCount')).toHaveText('0');
  });

  test('adds a statement and calculates net units and illustrative royalties', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.locator('#channel').fill('Manual test statement');
    await page.locator('#territory').fill('India');
    await page.locator('#units').fill('25');
    await page.locator('#returns').fill('2');
    await page.locator('#receipts').fill('2500');
    await page.locator('#rate').fill('50');
    await page.getByRole('button', { name: 'Add statement row' }).click();
    await expect(page.locator('#rowCount')).toHaveText('1');
    await expect(page.locator('#unitCount')).toHaveText('23');
    await expect(page.locator('#returnCount')).toHaveText('2');
    await expect(page.locator('#statementRows')).toContainText('₹1,250');
  });

  test('updates reconciliation state and filters displayed rows', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.getByRole('button', { name: 'Load sample statements' }).click();
    await page.locator('#statementRows select').first().selectOption('Reconciled');
    await expect(page.locator('#reconciledCount')).toHaveText('1/4');
    await page.locator('#currencyFilter').selectOption('USD');
    await expect(page.locator('#statementRows tr')).toHaveCount(2);
    await expect(page.locator('#tableStatus')).toContainText('2 row(s) shown');
    await expect(page.locator('#receiptGroups')).toHaveText('₹26,200 · $190');
  });

  test('exports an analytics report with synthetic-data disclaimer', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.getByRole('button', { name: 'Load sample statements' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export analytics report' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-sales-royalty-analytics.json');
    await expect(page.locator('#entryStatus')).toContainText('exported locally');
  });

  test('author dashboard links to sales and royalty analytics', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="sales-royalty-analytics-studio.html"]')).toHaveAttribute('href', 'sales-royalty-analytics-studio.html');
  });
});
