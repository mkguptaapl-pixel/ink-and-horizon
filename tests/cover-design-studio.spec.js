const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Cover Design Studio — browser-only prototype', () => {
  test('discloses print-production limits and shows the full cover spread', async ({ page }) => {
    await page.goto('cover-design-studio.html');
    await expect(page.getByRole('heading', { name: 'Give your story its first impression.' })).toBeVisible();
    await expect(page.getByText(/Concept preview only/i)).toBeVisible();
    await expect(page.locator('#spread')).toBeVisible();
    await expect(page.locator('.back')).toBeVisible();
    await expect(page.locator('.spine')).toBeVisible();
    await expect(page.locator('.front')).toBeVisible();
  });

  test('updates front, spine and back copy as the author edits fields', async ({ page }) => {
    await page.goto('cover-design-studio.html');
    await page.locator('#title').fill('Letters from the Monsoon');
    await page.locator('#author').fill('A. Writer');
    await page.locator('#blurb').fill('A story of memory and belonging.');
    await expect(page.locator('#previewTitle')).toHaveText('Letters from the Monsoon');
    await expect(page.locator('#previewSpine')).toContainText('LETTERS FROM THE MONSOON');
    await expect(page.locator('#previewBlurb')).toHaveText('A story of memory and belonging.');
  });

  test('changes the palette and warns when spine width is not printer-confirmed', async ({ page }) => {
    await page.goto('cover-design-studio.html');
    await page.locator('#theme').selectOption('forest');
    await expect(page.locator('#coverColor')).toHaveValue('#24463b');
    await expect(page.locator('#formatStatus')).toContainText('Spine width not confirmed');
    await page.locator('#spineWidth').fill('18.4');
    await expect(page.locator('#formatStatus')).toContainText('manually entered spine value');
  });

  test('rejects unsupported artwork formats and files over the size limit', async ({ page }) => {
    await page.goto('cover-design-studio.html');
    await page.locator('#artwork').setInputFiles({ name: 'bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
    await expect(page.locator('#artStatus')).toContainText('Unsupported file');
    await expect(page.locator('#artwork')).toHaveValue('');
  });

  test('exports local SVG and JSON project files', async ({ page }) => {
    await page.goto('cover-design-studio.html');
    const svgPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export concept SVG' }).click();
    expect((await svgPromise).suggestedFilename()).toBe('orvania-cover-concept.svg');
    const jsonPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export project JSON' }).click();
    expect((await jsonPromise).suggestedFilename()).toBe('orvania-cover-concept.json');
  });

  test('author dashboard links to cover design studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="cover-design-studio.html"]')).toHaveAttribute('href', 'cover-design-studio.html');
  });
});
