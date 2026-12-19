const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test.describe('ORVANIA 3D Book Studio prototype', () => {
  test.beforeEach(async ({ page }) => {
    const file = path.resolve('dist-preview/3d-book-studio.html');
    expect(fs.existsSync(file), 'preview build must include the isolated 3D studio').toBeTruthy();
    await page.goto(pathToFileURL(file).href);
  });

  test('renders a 3D book and accessible studio controls', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /3D Book Studio/i })).toBeVisible();
    await expect(page.locator('#book3d')).toBeVisible();
    await expect(page.getByLabel('Book title')).toBeVisible();
    await expect(page.getByLabel('Author name')).toBeVisible();
    await expect(page.getByLabel('Page count')).toBeVisible();
  });

  test('updates title and author on the 3D cover', async ({ page }) => {
    await page.getByLabel('Book title').fill('The Test Story');
    await page.getByLabel('Author name').fill('A. Writer');
    await expect(page.locator('#coverTitle')).toHaveText('The Test Story');
    await expect(page.locator('#coverAuthor')).toHaveText('A. Writer');
  });

  test('rotates to front, spine and back views', async ({ page }) => {
    await page.getByRole('button', { name: 'Front view' }).click();
    await expect(page.locator('#book3d')).toHaveAttribute('data-view', 'front');
    await page.getByRole('button', { name: 'Spine view' }).click();
    await expect(page.locator('#book3d')).toHaveAttribute('data-view', 'spine');
    await page.getByRole('button', { name: 'Back view' }).click();
    await expect(page.locator('#book3d')).toHaveAttribute('data-view', 'back');
  });

  test('updates book format and page count metadata', async ({ page }) => {
    await page.getByLabel('Book format').selectOption('hardcover');
    await expect(page.locator('#book3d')).toHaveAttribute('data-format', 'hardcover');
    await page.getByLabel('Page count').fill('320');
    await expect(page.locator('#pageCountValue')).toHaveText('320 pages');
  });

  test('does not submit data or load external scripts', async ({ page }) => {
    const externalScripts = await page.locator('script[src]').count();
    expect(externalScripts).toBe(0);
    await expect(page.locator('#studioNotice')).toContainText('Preview only');
  });

  test('updates trim size and displayed physical dimensions', async ({ page }) => {
    await page.getByLabel('Trim size').selectOption('6x9');
    await expect(page.locator('#book3d')).toHaveAttribute('data-trim', '6x9');
    await expect(page.locator('#trimDimensions')).toHaveText('6 × 9 in');
  });

  test('changes the cover theme without changing book text', async ({ page }) => {
    await page.getByLabel('Cover theme').selectOption('midnight');
    await expect(page.locator('#book3d')).toHaveAttribute('data-theme', 'midnight');
    await expect(page.locator('#coverTitle')).toHaveText('The Salt Pan Letters');
  });
});
