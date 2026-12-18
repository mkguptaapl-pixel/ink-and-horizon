const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Interior Formatting Studio — browser-only prototype', () => {
  test('discloses the prototype boundary and renders an interior page preview', async ({ page }) => {
    await page.goto('interior-formatting-studio.html');
    await expect(page.getByRole('heading', { name: 'Shape the reading experience.' })).toBeVisible();
    await expect(page.getByText(/Layout prototype only/i)).toBeVisible();
    await expect(page.locator('.page').first()).toBeVisible();
    await expect(page.locator('#wordCount')).not.toHaveText('0');
  });

  test('switches supported trim sizes and updates dimensions', async ({ page }) => {
    await page.goto('interior-formatting-studio.html');
    await page.locator('#trim').selectOption('5.5x8.5');
    await expect(page.locator('#width')).toHaveValue('5.5');
    await expect(page.locator('#height')).toHaveValue('8.5');
    await expect(page.locator('#dimensions')).toHaveText('5.5 × 8.5 in');
  });

  test('updates estimated word and page counts when sample text changes', async ({ page }) => {
    await page.goto('interior-formatting-studio.html');
    await page.locator('#manuscript').fill('A short sample paragraph for layout testing.');
    await expect(page.locator('#wordCount')).toHaveText('7');
    await expect(page.locator('#pageCount')).toHaveText('1');
    await expect(page.locator('.page-body').first()).toContainText('A short sample paragraph');
  });

  test('validates margins and reflects typography and chapter styles', async ({ page }) => {
    await page.goto('interior-formatting-studio.html');
    await page.locator('#inside').fill('1.4');
    await expect(page.locator('#marginStatus')).toContainText('Planning dimensions are within');
    await page.locator('#inside').fill('1.51');
    await page.locator('#outside').fill('1.2');
    await expect(page.locator('#marginStatus')).toContainText('Check trim and margin values');
    await page.locator('#inside').fill('.8');
    await page.locator('#outside').fill('.55');
    await page.locator('#chapterStyle').selectOption('numbered');
    await expect(page.locator('.chapter')).toContainText('Chapter 1');
    await page.locator('#fontSize').fill('12');
    await expect(page.locator('.page-body').first()).toHaveCSS('--body-size', '8.64px');
  });

  test('exports a local HTML concept proof and settings JSON', async ({ page }) => {
    await page.goto('interior-formatting-studio.html');
    const htmlPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export HTML proof' }).click();
    expect((await htmlPromise).suggestedFilename()).toBe('orvania-interior-concept-proof.html');
    await expect(page.locator('#exportStatus')).toContainText('not a final print-ready interior');
    const jsonPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export settings JSON' }).click();
    expect((await jsonPromise).suggestedFilename()).toBe('orvania-interior-format-settings.json');
  });

  test('author dashboard links to the interior formatting studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="interior-formatting-studio.html"]')).toHaveAttribute('href', 'interior-formatting-studio.html');
  });
});
