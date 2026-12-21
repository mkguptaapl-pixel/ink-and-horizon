const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Print Inventory prototype - local-only behavior', () => {
  test('loads synthetic sample inventory and calculates available stock', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await expect(page.locator('#editionCount')).toHaveText('0');

    await page.locator('#loadSample').click();

    await expect(page.locator('#editionCount')).toHaveText('2');
    await expect(page.locator('#availableUnits')).toHaveText('235');
    await expect(page.locator('#reservedUnits')).toHaveText('41');
    await expect(page.locator('#lowStockCount')).toHaveText('1');
    await expect(page.locator('#inventoryRows')).toContainText('The Salt Pan Letters');
    await expect(page.locator('body')).toContainText('planning prototype only');
  });

  test('rejects reservations greater than available stock without changing stock', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.locator('#loadSample').click();
    await page.locator('#movementEdition').selectOption('sample-2');
    await page.locator('#movementType').selectOption('reserve');
    await page.locator('#movementQty').fill('35');
    await page.locator('#applyMovement').click();

    await expect(page.locator('#movementStatus')).toContainText('Not enough available stock');
    await expect(page.locator('#availableUnits')).toHaveText('235');
    await expect(page.locator('#reservedUnits')).toHaveText('41');
  });

  test('records valid stock receipt in local ledger and updates availability', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.locator('#loadSample').click();
    await page.locator('#movementEdition').selectOption('sample-1');
    await page.locator('#movementType').selectOption('receive');
    await page.locator('#movementQty').fill('10');
    await page.locator('#movementRef').fill('QA-SYNTHETIC-RECEIPT');
    await page.locator('#applyMovement').click();

    await expect(page.locator('#availableUnits')).toHaveText('245');
    await expect(page.locator('#ledger')).toContainText('QA-SYNTHETIC-RECEIPT');
    await expect(page.locator('#movementStatus')).toContainText('applied in this browser only');
  });

  test('rejects duplicate edition identifiers', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.locator('#editionTitle').fill('First test edition');
    await page.locator('#sku').fill('QA-DUPLICATE');
    await page.locator('#warehouse').fill('QA storage');
    await page.locator('#addEdition').click();
    await page.locator('#editionTitle').fill('Second test edition');
    await page.locator('#sku').fill('qa-duplicate');
    await page.locator('#warehouse').fill('QA storage');
    await page.locator('#addEdition').click();

    await expect(page.locator('#editionCount')).toHaveText('1');
    await expect(page.locator('#editionStatus')).toContainText('already exists');
  });

  test('exports a clearly labelled local prototype report', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.locator('#loadSample').click();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#export').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('orvania-print-inventory-fulfilment.json');
    await expect(page.locator('#editionStatus')).toContainText('exported locally');
  });
});

test.describe('ORVANIA Sales & Royalty Analytics prototype - local-only behavior', () => {
  test('loads synthetic statements and keeps currency totals separate', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.locator('#loadSample').click();

    await expect(page.locator('#rowCount')).toHaveText('4');
    await expect(page.locator('#unitCount')).toHaveText('199');
    await expect(page.locator('#currencyCount')).toHaveText('2');
    await expect(page.locator('#receiptGroups')).toContainText('₹26,200');
    await expect(page.locator('#receiptGroups')).toContainText('$190');
    await expect(page.locator('#royaltyGroups')).toContainText('₹13,100');
    await expect(page.locator('#royaltyGroups')).toContainText('$76');
    await expect(page.locator('body')).toContainText('Analytics prototype only');
  });

  test('rejects returns greater than units sold', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.locator('#channel').fill('QA synthetic channel');
    await page.locator('#period').fill('2026-12');
    await page.locator('#territory').fill('India');
    await page.locator('#units').fill('5');
    await page.locator('#returns').fill('6');
    await page.locator('#receipts').fill('100');
    await page.locator('#rate').fill('50');
    await page.locator('#addStatement').click();

    await expect(page.locator('#entryStatus')).toContainText('returns cannot exceed units sold');
    await expect(page.locator('#rowCount')).toHaveText('0');
  });

  test('calculates an illustrative royalty from net receipts and entered rate', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.locator('#channel').fill('QA synthetic channel');
    await page.locator('#period').fill('2026-12');
    await page.locator('#territory').fill('India');
    await page.locator('#units').fill('10');
    await page.locator('#returns').fill('2');
    await page.locator('#receipts').fill('1000');
    await page.locator('#rate').fill('40');
    await page.locator('#addStatement').click();

    await expect(page.locator('#rowCount')).toHaveText('1');
    await expect(page.locator('#unitCount')).toHaveText('8');
    await expect(page.locator('#statementRows')).toContainText('₹400');
    await expect(page.locator('#summaryStatus')).toContainText('not approved liabilities or payouts');
  });

  test('filters statement rows without mixing the all-currency summary', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.locator('#loadSample').click();
    await page.locator('#currencyFilter').selectOption('USD');

    await expect(page.locator('#statementRows tr')).toHaveCount(2);
    await expect(page.locator('#statementRows')).toContainText('Retail statement B');
    await expect(page.locator('#receiptGroups')).toContainText('₹26,200');
    await expect(page.locator('#receiptGroups')).toContainText('$190');
  });

  test('exports a clearly labelled local analytics report', async ({ page }) => {
    await page.goto('sales-royalty-analytics-studio.html');
    await page.locator('#loadSample').click();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#export').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('orvania-sales-royalty-analytics.json');
    await expect(page.locator('#entryStatus')).toContainText('exported locally');
  });
});
