const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Publishing Production Studio — browser-only prototype', () => {
  test('discloses prototype boundaries and starts with no supplier price assumptions', async ({ page }) => {
    await page.goto('production-studio.html');
    await expect(page.getByRole('heading', { name: 'From manuscript to finished book.' })).toBeVisible();
    await expect(page.getByText(/Prototype only/i)).toBeVisible();
    await expect(page.getByText(/does not generate print-ready files/i)).toBeVisible();
    await expect(page.locator('#unitCost')).toHaveValue('');
    await expect(page.locator('#estimateResults')).toBeHidden();
  });

  test('validates a book specification without treating it as production approval', async ({ page }) => {
    await page.goto('production-studio.html');
    await page.locator('#bookTitle').fill('A Sample Novel');
    await page.locator('#trimWidth').fill('152.4');
    await page.locator('#trimHeight').fill('228.6');
    await page.locator('#pageCount').fill('320');
    await expect(page.locator('#specStatus')).toContainText('Core title, dimensions, page count and quantity are present');
    await page.getByRole('button', { name: 'Production checklist' }).click();
    await expect(page.locator('#readinessStatus')).toContainText('0 of 8 checks marked');
    for (const checkbox of await page.locator('[data-check]').all()) await checkbox.check();
    await expect(page.locator('#readinessStatus')).toContainText('All checklist items are marked, but this does not authorise production release');
  });

  test('calculates estimate only from explicit supplier quote inputs', async ({ page }) => {
    await page.goto('production-studio.html');
    await page.locator('#quantity').fill('10');
    await page.getByRole('button', { name: 'Supplier estimate' }).click();
    await page.locator('#supplier').fill('Synthetic Supplier');
    await page.locator('#unitCost').fill('100');
    await page.locator('#setupCost').fill('500');
    await page.locator('#shippingCost').fill('200');
    await page.locator('#taxRate').fill('18');
    await page.getByRole('button', { name: 'Calculate estimate' }).click();
    await expect(page.locator('#resultSubtotal')).toContainText('1,700');
    await expect(page.locator('#resultTax')).toContainText('306');
    await expect(page.locator('#resultTotal')).toContainText('2,006');
    await page.locator('#taxRate').fill('180');
    await page.getByRole('button', { name: 'Calculate estimate' }).click();
    await expect(page.locator('#estimateResults')).toBeHidden();
    await expect(page.locator('#estimateStatus')).toContainText('tax cannot exceed 100%');
  });

  test('exports a planning JSON snapshot, not an order', async ({ page }) => {
    await page.goto('production-studio.html');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export planning JSON' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-production-planning-snapshot.json');
    await expect(page.locator('#exportStatus')).toContainText('Planning snapshot exported');
  });

  test('author dashboard links to production studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="production-studio.html"]')).toHaveAttribute('href', 'production-studio.html');
  });
});
