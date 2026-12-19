const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Editorial Readiness Studio — browser-only preview', () => {
  test('shows clear prototype and privacy boundaries', async ({ page }) => {
    await page.goto('editorial-readiness-studio.html');
    await expect(page.getByRole('heading', { name: 'Prepare your story for its next chapter.' })).toBeVisible();
    await expect(page.getByText(/not an AI review, plagiarism scan, grammar checker or editorial approval/i)).toBeVisible();
    await expect(page.getByText(/No text is uploaded, saved or sent to ORVANIA/i)).toBeVisible();
    await expect(page.locator('#downloadButton')).toBeDisabled();
  });

  test('runs a structural snapshot and enables a JSON report download', async ({ page }) => {
    await page.goto('editorial-readiness-studio.html');
    const sample = [
      'The morning light entered the old library. Mira opened the letter and read every careful line.',
      'She had waited for an answer for many years. The paper was soft, but the handwriting remained clear.',
      'Outside, the city was waking slowly. She folded the letter and decided to begin again.'
    ].join('\\n\\n');
    await page.locator('#workTitle').fill('A Test Story');
    await page.locator('#manuscriptText').fill(sample);
    await expect(page.locator('#inputCount')).toContainText('words');
    await page.getByRole('button', { name: 'Run local structure check' }).click();
    await expect(page.locator('#wordMetric')).toHaveText('49');
    await expect(page.locator('#paragraphMetric')).toHaveText('3');
    await expect(page.locator('#summaryMessage')).toContainText('Local structural signals only');
    await expect(page.locator('#checks .check')).toHaveCount(6);
    await expect(page.locator('#downloadButton')).toBeEnabled();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#downloadButton').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-editorial-readiness-report.json');
  });

  test('empty input does not generate a report and clear resets results', async ({ page }) => {
    await page.goto('editorial-readiness-studio.html');
    await page.getByRole('button', { name: 'Run local structure check' }).click();
    await expect(page.locator('#summaryMessage')).toContainText('Add a manuscript excerpt');
    await expect(page.locator('#downloadButton')).toBeDisabled();
    await page.locator('#manuscriptText').fill('A short sample sentence. Another short sentence.');
    await page.getByRole('button', { name: 'Run local structure check' }).click();
    await expect(page.locator('#downloadButton')).toBeEnabled();
    await page.getByRole('button', { name: 'Clear text' }).click();
    await expect(page.locator('#manuscriptText')).toHaveValue('');
    await expect(page.locator('#wordMetric')).toHaveText('—');
    await expect(page.locator('#downloadButton')).toBeDisabled();
  });

  test('author dashboard contains the readiness studio link without bypassing its auth gate', async ({ page }) => {
    await page.goto('author-dashboard.html');
    const dashboard = page.locator('#editorialStudioPanel');
    await expect(dashboard).toHaveAttribute('id', 'editorialStudioPanel');
    await expect(dashboard.locator('a.button')).toHaveAttribute('href', 'editorial-readiness-studio.html');
    await expect(page.locator('#dashboard')).toBeHidden();
  });

  test('invalidates a downloaded report when the title or manuscript changes', async ({ page }) => {
    await page.goto('editorial-readiness-studio.html');
    await page.locator('#workTitle').fill('Original title');
    await page.locator('#manuscriptText').fill('A sample manuscript with enough text to create a report. Another sentence follows. A third sentence completes the sample.');
    await page.getByRole('button', { name: 'Run local structure check' }).click();
    await expect(page.locator('#downloadButton')).toBeEnabled();

    await page.locator('#manuscriptText').fill('The manuscript has now changed.');
    await expect(page.locator('#downloadButton')).toBeDisabled();

    await page.getByRole('button', { name: 'Run local structure check' }).click();
    await expect(page.locator('#downloadButton')).toBeEnabled();
    await page.locator('#workTitle').fill('Updated title');
    await expect(page.locator('#downloadButton')).toBeDisabled();
  });
});
