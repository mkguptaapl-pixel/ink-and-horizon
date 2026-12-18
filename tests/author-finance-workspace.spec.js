const { test, expect } = require('@playwright/test');

test.describe('ORVANIA author finance workspace — synthetic prototype', () => {
  test('discloses prototype boundary and renders synthetic orders', async ({ page }) => {
    await page.goto('author-finance-workspace.html');
    await expect(page.getByRole('heading', { name: 'Publishing finance workspace.' })).toBeVisible();
    await expect(page.getByText(/Prototype with synthetic data/i)).toBeVisible();
    await expect(page.getByText(/No payment or payout can be made here/i)).toBeVisible();
    await expect(page.locator('#orders').getByRole('cell', { name: 'DEMO-ORD-001' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Publishing orders' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('switches between invoices, statements and estimator', async ({ page }) => {
    await page.goto('author-finance-workspace.html');
    await page.getByRole('button', { name: 'Invoices' }).click();
    await expect(page.locator('#invoices')).toBeVisible();
    await expect(page.getByText('DEMO-INV-001')).toBeVisible();
    await page.getByRole('button', { name: 'Royalty statements' }).click();
    await expect(page.locator('#royalties')).toBeVisible();
    await expect(page.getByText('DEMO-RST-001')).toBeVisible();
    await page.getByRole('button', { name: 'Royalty estimator' }).click();
    await expect(page.locator('#estimator')).toBeVisible();
    await expect(page.locator('#royaltyResult')).toContainText('1,000');
  });

  test('estimator recalculates only from explicit hypothetical inputs', async ({ page }) => {
    await page.goto('author-finance-workspace.html');
    await page.getByRole('button', { name: 'Royalty estimator' }).click();
    await page.locator('#netReceipts').fill('2500');
    await page.locator('#royaltyRate').fill('12');
    await expect(page.locator('#royaltyResult')).toContainText('300');
    await page.locator('#royaltyRate').fill('120');
    await expect(page.locator('#royaltyResult')).toContainText('Enter valid');
  });

  test('author dashboard links to the finance workspace', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="author-finance-workspace.html"]')).toHaveAttribute('href', 'author-finance-workspace.html');
  });
});
