const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Print Inventory & Fulfilment — local prototype', () => {
  test('shows inventory disclaimer and empty edition register', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await expect(page.getByRole('heading', { name: 'Know what is printed, reserved and ready.' })).toBeVisible();
    await expect(page.getByText(/does not connect to a warehouse, printer, courier/i)).toBeVisible();
    await expect(page.locator('#editionCount')).toHaveText('0');
  });

  test('loads synthetic inventory and computes available/low-stock quantities', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.getByRole('button', { name: 'Load sample inventory' }).click();
    await expect(page.locator('#editionCount')).toHaveText('2');
    await expect(page.locator('#availableUnits')).toHaveText('235');
    await expect(page.locator('#reservedUnits')).toHaveText('41');
    await expect(page.locator('#lowStockCount')).toHaveText('1');
    await expect(page.locator('#inventoryRows tr')).toHaveCount(2);
  });

  test('reserves stock only up to the available quantity', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.getByRole('button', { name: 'Load sample inventory' }).click();
    await page.locator('#movementEdition').selectOption('sample-1');
    await page.locator('#movementType').selectOption('reserve');
    await page.locator('#movementQty').fill('30');
    await page.getByRole('button', { name: 'Apply local movement' }).click();
    await expect(page.locator('#availableUnits')).toHaveText('205');
    await expect(page.locator('#reservedUnits')).toHaveText('71');
    await page.locator('#movementQty').fill('300');
    await page.getByRole('button', { name: 'Apply local movement' }).click();
    await expect(page.locator('#movementStatus')).toContainText('Not enough available stock');
    await expect(page.locator('#availableUnits')).toHaveText('205');
  });

  test('keeps customer returns on inspection hold until restocked', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.getByRole('button', { name: 'Load sample inventory' }).click();
    await page.locator('#movementEdition').selectOption('sample-1');
    await page.locator('#movementType').selectOption('return');
    await page.locator('#movementQty').fill('2');
    await page.getByRole('button', { name: 'Apply local movement' }).click();
    await expect(page.locator('#inventoryRows')).toContainText('5');
    await expect(page.locator('#availableUnits')).toHaveText('235');
    await page.locator('#movementType').selectOption('restock');
    await page.getByRole('button', { name: 'Apply local movement' }).click();
    await expect(page.locator('#availableUnits')).toHaveText('237');
    await expect(page.locator('#ledger .ledger-row')).toHaveCount(2);
  });

  test('adds a new edition with stock validation', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.locator('#editionTitle').fill('New Print Edition');
    await page.locator('#sku').fill('ORV-NEW-PB-01');
    await page.locator('#warehouse').fill('Storage B');
    await page.locator('#openingStock').fill('10');
    await page.locator('#openingReserved').fill('12');
    await page.getByRole('button', { name: 'Add edition' }).click();
    await expect(page.locator('#editionStatus')).toContainText('reservations cannot exceed');
    await page.locator('#openingReserved').fill('2');
    await page.getByRole('button', { name: 'Add edition' }).click();
    await expect(page.locator('#editionCount')).toHaveText('1');
    await expect(page.locator('#availableUnits')).toHaveText('8');
  });

  test('creates a local print job and updates its workflow state', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.getByRole('button', { name: 'Load sample inventory' }).click();
    await page.locator('#jobEdition').selectOption('sample-1');
    await page.locator('#supplier').fill('Demo printer');
    await page.locator('#jobQty').fill('150');
    await page.getByRole('button', { name: 'Add local production job' }).click();
    await expect(page.locator('#jobList')).toContainText('PRINT-003');
    await page.locator('#jobList select').last().selectOption('Quality control');
    await expect(page.locator('#jobList')).toContainText('Quality control');
    await expect(page.locator('#jobStatus')).toContainText('No supplier was contacted');
  });

  test('exports a synthetic inventory and stock movement report', async ({ page }) => {
    await page.goto('print-inventory-fulfilment-studio.html');
    await page.getByRole('button', { name: 'Load sample inventory' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export inventory report' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-print-inventory-fulfilment.json');
    await expect(page.locator('#editionStatus')).toContainText('No supplier or warehouse was contacted');
  });

  test('author dashboard links to inventory and fulfilment studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="print-inventory-fulfilment-studio.html"]')).toHaveAttribute('href', 'print-inventory-fulfilment-studio.html');
  });
});
