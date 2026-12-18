const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Book Trailer & Video Studio — local prototype', () => {
  test('shows the storyboard-only boundary and project brief', async ({ page }) => {
    await page.goto('book-trailer-video-studio.html');
    await expect(page.getByRole('heading', { name: 'Turn a story into a moving picture.' })).toBeVisible();
    await expect(page.getByText(/does not generate or render video/i)).toBeVisible();
    await expect(page.locator('#timeline .empty')).toBeVisible();
  });

  test('loads a five-scene sample and calculates runtime', async ({ page }) => {
    await page.goto('book-trailer-video-studio.html');
    await page.getByRole('button', { name: 'Load sample storyboard' }).click();
    await expect(page.locator('#timeline .scene')).toHaveCount(5);
    await expect(page.locator('#sceneCount')).toHaveText('5');
    await expect(page.locator('#totalDuration')).toHaveText('45 sec');
    await expect(page.locator('#targetRuntime')).toHaveText('45 sec');
    await expect(page.locator('#difference')).toHaveText('0 sec');
  });

  test('adds a scene and refreshes storyboard timing and voiceover metrics', async ({ page }) => {
    await page.goto('book-trailer-video-studio.html');
    await page.locator('#sceneName').fill('Opening shot');
    await page.locator('#sceneDuration').fill('8');
    await page.locator('#visual').fill('A close-up of rain on a window.');
    await page.locator('#voiceover').fill('The story begins in silence.');
    await page.getByRole('button', { name: 'Add storyboard scene' }).click();
    await expect(page.locator('#timeline .scene')).toHaveCount(1);
    await expect(page.locator('#sceneCount')).toHaveText('1');
    await expect(page.locator('#totalDuration')).toHaveText('8 sec');
    await expect(page.locator('#voiceWords')).toHaveText('5');
  });

  test('reorders and removes storyboard scenes', async ({ page }) => {
    await page.goto('book-trailer-video-studio.html');
    await page.getByRole('button', { name: 'Load sample storyboard' }).click();
    const first = page.locator('#timeline .scene').first();
    await expect(first).toContainText('The letter');
    await first.getByRole('button', { name: '↓' }).click();
    await expect(page.locator('#timeline .scene').first()).toContainText('The journey');
    await page.locator('#timeline .scene').first().getByRole('button', { name: 'Remove' }).click();
    await expect(page.locator('#sceneCount')).toHaveText('4');
  });

  test('updates aspect ratio and technical output specifications', async ({ page }) => {
    await page.goto('book-trailer-video-studio.html');
    await page.locator('#format').selectOption('9:16');
    await page.locator('#resolution').selectOption('4K UHD');
    await page.locator('#fps').selectOption('30 fps');
    await expect(page.locator('#format')).toHaveValue('9:16');
    await expect(page.locator('#resolution')).toHaveValue('4K UHD');
    await expect(page.locator('#fps')).toHaveValue('30 fps');
  });

  test('tracks rights gates without treating them as release approval', async ({ page }) => {
    await page.goto('book-trailer-video-studio.html');
    await page.locator('[data-gate="art"]').check();
    await page.locator('[data-gate="music"]').check();
    await expect(page.locator('#rightsProgress')).toHaveText('2/8');
    await expect(page.locator('#gateStatus')).toContainText('Verify evidence');
  });

  test('exports a storyboard production brief without media files', async ({ page }) => {
    await page.goto('book-trailer-video-studio.html');
    await page.getByRole('button', { name: 'Load sample storyboard' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export production brief' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-book-trailer-production-brief.json');
    await expect(page.locator('#sceneStatus')).toContainText('No media files or source manuscript are included');
  });

  test('author dashboard links to the book trailer studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="book-trailer-video-studio.html"]')).toHaveAttribute('href', 'book-trailer-video-studio.html');
  });
});
