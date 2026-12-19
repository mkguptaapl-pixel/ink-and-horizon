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

  test('previews a selected cover image locally without uploading it', async ({ page }) => {
    const cover = page.locator('#coverImageInput');
    await expect(cover).toHaveAttribute('type', 'file');
    await expect(cover).toBeEnabled();
    await cover.setInputFiles({
      name: 'sample-cover.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p6sAAAAASUVORK5CYII=', 'base64')
    });
    await expect(page.locator('#coverArtwork')).toBeVisible();
    await expect(page.locator('#coverArtwork')).toHaveAttribute('src', /^blob:/);
    await expect(page.locator('#studioNotice')).toContainText('stays on this device');
  });

  test('rejects a non-image file in the cover image selector', async ({ page }) => {
    page.on('dialog', dialog => dialog.accept());
    await page.locator('#coverImageInput').setInputFiles({
      name: 'not-an-image.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an image')
    });
    await expect(page.locator('#coverArtwork')).toBeHidden();
  });

  test('calculates estimated spine width from page count and paper PPI', async ({ page }) => {
    await page.getByLabel('Paper PPI').fill('500');
    await page.getByLabel('Page count').fill('300');
    await expect(page.locator('#spineEstimate')).toHaveText('0.600 in');
    await expect(page.locator('#spineStatus')).toContainText('Estimate only');
  });

  test('calculates full cover width including bleed and hinge allowance', async ({ page }) => {
    await page.getByLabel('Paper PPI').fill('500');
    await page.getByLabel('Page count').fill('300');
    await page.getByLabel('Bleed per edge').fill('0.125');
    await page.getByLabel('Hinge allowance').fill('0.25');
    await expect(page.locator('#coverWidthEstimate')).toHaveText('13.100 in');
  });

  test('validates paper PPI and page count inputs', async ({ page }) => {
    await page.getByLabel('Paper PPI').fill('0');
    await expect(page.locator('#spineStatus')).toContainText('Enter a valid PPI');
  });

  test('changes the visible book thickness with page count', async ({ page }) => {
    const book = page.locator('#book3d');
    await page.getByLabel('Page count').fill('240');
    const first = await book.evaluate(el => getComputedStyle(el).getPropertyValue('--thickness').trim());
    await page.getByLabel('Page count').fill('600');
    const second = await book.evaluate(el => getComputedStyle(el).getPropertyValue('--thickness').trim());
    expect(first).not.toBe(second);
  });
  
  test('contains no literal escaped newline sequences in the built HTML', async ({ page }) => {
    const file = path.resolve('dist-preview/3d-book-studio.html');
    const source = fs.readFileSync(file, 'utf8');
    expect(source).not.toContain(String.fromCharCode(92) + 'n');
  });

  test('keeps the spine face visible when the Spine view is selected', async ({ page }) => {
    await page.getByRole('button', { name: 'Spine view' }).click();
    const spineFaceIsHitTestable = await page.locator('.spine').evaluate(el => {
      const rect = el.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return Boolean(hit && hit.closest('.spine'));
    });
    expect(spineFaceIsHitTestable).toBeTruthy();
  });

});
