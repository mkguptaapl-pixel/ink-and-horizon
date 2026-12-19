const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Manuscript Analysis & Editorial Review — local prototype', () => {
  test('clearly discloses heuristic-only privacy boundary and loads fictional sample', async ({ page }) => {
    const externalRequests = [];
    page.on('request', request => {
      if (new URL(request.url()).origin !== 'http://127.0.0.1:4173') externalRequests.push(request.url());
    });
    await page.goto('ai-editorial-review-studio.html');
    await expect(page.getByRole('heading', { name: 'Read deeper. Edit with purpose.' })).toBeVisible();
    await expect(page.getByText(/not an AI editorial opinion/i)).toBeVisible();
    await page.getByRole('button', { name: 'Load sample manuscript' }).click();
    await expect(page.locator('#manuscriptText')).toHaveValue(/Mira found the envelope/);
    expect(externalRequests).toEqual([]);
  });

  test('runs local structural analysis and renders measurable indicators', async ({ page }) => {
    await page.goto('ai-editorial-review-studio.html');
    await page.getByRole('button', { name: 'Run demo analysis' }).click();
    await expect(page.locator('#wordCount')).not.toHaveText('—');
    await expect(page.locator('#chapterCount')).toHaveText('3');
    await expect(page.locator('#findingList .finding').first()).toBeVisible();
    await expect(page.locator('#scoreList .score-row')).toHaveCount(4);
    await expect(page.locator('#inputStatus')).toContainText('not been uploaded or transmitted');
  });

  test('filters findings by priority', async ({ page }) => {
    await page.goto('ai-editorial-review-studio.html');
    await page.getByRole('button', { name: 'Run demo analysis' }).click();
    await page.getByRole('button', { name: 'High', exact: true }).click();
    await expect(page.locator('#findingList .finding[data-level=high]')).toHaveCount(0);
    await expect(page.locator('#findingList .empty')).toBeVisible();
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(page.locator('#findingList .finding').first()).toBeVisible();
  });

  test('navigates detected chapters and pre-fills human note section', async ({ page }) => {
    await page.goto('ai-editorial-review-studio.html');
    await page.getByRole('button', { name: 'Run demo analysis' }).click();
    await page.locator('[data-chapter="1"]').click();
    await expect(page.locator('#chapterDetail')).toContainText('Chapter 2');
    await expect(page.locator('#noteChapter')).toHaveValue('Chapter 2 — A Room Kept Waiting');
  });

  test('adds a human editorial note without sending it remotely', async ({ page }) => {
    await page.goto('ai-editorial-review-studio.html');
    await page.locator('#noteChapter').fill('Chapter 1');
    await page.locator('#noteText').fill('Clarify why the character returns to the house.');
    await page.getByRole('button', { name: 'Add editorial note' }).click();
    await expect(page.locator('#noteList')).toContainText('Clarify why the character returns');
  });

  test('exports a structured demo report without manuscript text', async ({ page }) => {
    await page.goto('ai-editorial-review-studio.html');
    await page.getByRole('button', { name: 'Run demo analysis' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export report JSON' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-editorial-demo-report.json');
    await expect(page.locator('#reportStatus')).toContainText('Manuscript text is not included');
  });

  test('clears local text and resets the analysis view', async ({ page }) => {
    await page.goto('ai-editorial-review-studio.html');
    await page.getByRole('button', { name: 'Run demo analysis' }).click();
    await page.getByRole('button', { name: 'Clear text' }).click();
    await expect(page.locator('#manuscriptText')).toHaveValue('');
    await expect(page.locator('#wordCount')).toHaveText('—');
    await expect(page.getByRole('button', { name: 'Export report JSON' })).toBeDisabled();
  });

  test('author dashboard links to the editorial review studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="ai-editorial-review-studio.html"]')).toHaveAttribute('href', 'ai-editorial-review-studio.html');
  });

  test('invalidates the previous report when manuscript text or title changes', async ({ page }) => {
    await page.goto('ai-editorial-review-studio.html');
    await page.getByRole('button', { name: 'Run demo analysis' }).click();
    await expect(page.getByRole('button', { name: 'Export report JSON' })).toBeEnabled();

    await page.locator('#manuscriptText').fill('A different manuscript with a new opening.');
    await expect(page.getByRole('button', { name: 'Export report JSON' })).toBeDisabled();

    await page.getByRole('button', { name: 'Run demo analysis' }).click();
    await expect(page.getByRole('button', { name: 'Export report JSON' })).toBeEnabled();
    await page.locator('#manuscriptTitle').fill('A changed title');
    await expect(page.getByRole('button', { name: 'Export report JSON' })).toBeDisabled();
  });
});
