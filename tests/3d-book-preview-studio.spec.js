const { test, expect } = require('@playwright/test');

test.describe('ORVANIA 3D Book Preview Studio — browser-only prototype', () => {
  test('shows the 3D book and clearly labels the concept-only boundary', async ({ page }) => {
    await page.goto('3d-book-preview-studio.html');
    await expect(page.getByRole('heading', { name: 'See your book take shape.' })).toBeVisible();
    await expect(page.getByText(/Visual concept only/i)).toBeVisible();
    await expect(page.locator('#book')).toBeVisible();
    await expect(page.locator('#frontTitle')).toContainText('The Geography of Unanswered Letters');
    await expect(page.locator('#spineLabel')).toContainText('Mayank K. Gupta');
    await expect(page.locator('#backDescription')).toContainText('Some letters arrive years too late');
  });

  test('updates front, spine and back text live', async ({ page }) => {
    await page.goto('3d-book-preview-studio.html');
    await page.locator('#title').fill('A New Story');
    await page.locator('#spineText').fill('A New Story · Author');
    await page.locator('#backCopy').fill('A different back cover description.');
    await expect(page.locator('#frontTitle')).toHaveText('A New Story');
    await expect(page.locator('#spineLabel')).toHaveText('A New Story · Author');
    await expect(page.locator('#backDescription')).toHaveText('A different back cover description.');
  });

  test('changes palette and 3D view controls', async ({ page }) => {
    await page.goto('3d-book-preview-studio.html');
    await page.getByRole('button', { name: 'Forest and brass' }).click();
    await expect(page.getByRole('button', { name: 'Forest and brass' })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#rotate').fill('32');
    await page.locator('#tilt').fill('-8');
    await page.locator('#thickness').fill('30');
    await expect(page.locator('#viewLabel')).toHaveText('3D angle: 32°');
    await expect(page.locator('html')).toHaveCSS('--depth', '30px');
    await expect(page.locator('#book')).toHaveCSS('transform', /matrix3d/);
  });

  test('rejects unsupported artwork and oversized image files', async ({ page }) => {
    await page.goto('3d-book-preview-studio.html');
    await page.locator('#artwork').setInputFiles({ name: 'artwork.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
    await expect(page.locator('#uploadStatus')).toContainText('Choose a PNG, JPEG or WEBP');
    await page.locator('#artwork').setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(8 * 1024 * 1024 + 1) });
    await expect(page.locator('#uploadStatus')).toContainText('Choose a PNG, JPEG or WEBP');
  });

  test('exports local project settings JSON', async ({ page }) => {
    await page.goto('3d-book-preview-studio.html');
    await page.locator('#title').fill('Export Test Title');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export project JSON' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-3d-book-mockup.json');
    await expect(page.locator('#exportStatus')).toContainText('Cover artwork itself is not included');
  });

  test('author dashboard links to the 3D preview studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="3d-book-preview-studio.html"]')).toHaveAttribute('href', '3d-book-preview-studio.html');
  });
});
