const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
async function openLocalPage(page, file) {
  await page.setContent(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));
}

test.describe('ORVANIA Book Design Studio MVP', () => {
  test('calculates paperback spine and full wrap dimensions from explicit inputs', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await expect(page.locator('#spineOut')).toHaveText('0.435 in');
    await expect(page.locator('#wrapOut')).toHaveText('11.685 × 8.750 in');
    await page.locator('#pages').fill('400');
    await expect(page.locator('#spineOut')).toHaveText('0.560 in');
  });

  test('rejects odd page counts rather than silently calculating a spine', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await page.locator('#pages').fill('301');
    await expect(page.locator('#status')).toContainText('Page count must be an even number');
  });

  test('switches trim presets and keeps canvas preview accessible', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await page.locator('#trim').selectOption('6,9');
    await expect(page.locator('#width')).toHaveValue('6');
    await expect(page.locator('#height')).toHaveValue('9');
    await expect(page.locator('canvas#wrap')).toHaveAttribute('aria-label', /Paperback cover wrap/);
  });

  test('exports a local PNG concept and project settings', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    const png = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export cover concept PNG' }).click();
    expect((await png).suggestedFilename()).toBe('orvania-cover-concept.png');
    const json = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export project JSON' }).click();
    expect((await json).suggestedFilename()).toBe('orvania-book-design-project.json');
  });

  test('publishing services exposes the new design workspace', async ({ page }) => {
    await openLocalPage(page, 'publishing-services.html');
    await expect(page.getByRole('link', { name: 'Book Design Studio' })).toHaveAttribute('href', 'book-design-studio.html');
  });

  test('Book Design Studio links to the interior formatter', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await expect(page.getByRole('link', { name: 'Interior Formatter' })).toHaveAttribute('href', 'interior-formatter.html');
  });
});
