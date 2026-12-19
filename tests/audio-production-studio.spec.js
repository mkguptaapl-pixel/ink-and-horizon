const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Audio Production Studio — local planning prototype', () => {
  test('shows production-only boundary and loads sample project', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await expect(page.getByRole('heading', { name: 'Give every chapter a voice.' })).toBeVisible();
    await expect(page.getByText(/does not record audio, generate speech, clone voices/i)).toBeVisible();
    await page.getByRole('button', { name: 'Load sample project' }).click();
    await expect(page.locator('#chapters')).toHaveText('3');
    await expect(page.locator('#cast')).toContainText('Mira');
    await expect(page.locator('#glossary')).toContainText('Alwar');
  });

  test('adds voice roles and pronunciation glossary entries', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await page.locator('#role').fill('Supporting narrator');
    await page.locator('#voiceStyle').fill('Clear, conversational');
    await page.getByRole('button', { name: 'Add voice role' }).click();
    await expect(page.locator('#cast')).toContainText('Supporting narrator');
    await page.locator('#term').fill('Chauhan');
    await page.locator('#pronounce').fill('Chow-hahn');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.locator('#glossary')).toContainText('Chauhan');
  });

  test('plans chapters, estimates runtime and prevents duplicate chapter names', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await page.locator('#chapterName').fill('Episode One');
    await page.locator('#chapterWords').fill('1450');
    await page.getByRole('button', { name: 'Add chapter session' }).click();
    await expect(page.locator('#chapters')).toHaveText('1');
    await expect(page.locator('#totalWords')).toHaveText('1,450');
    await page.locator('#chapterName').fill('Episode One');
    await page.getByRole('button', { name: 'Add chapter session' }).click();
    await expect(page.locator('#chapterStatus')).toContainText('already exists');
  });

  test('adds and removes chapter production cues', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await page.locator('#chapterName').fill('Chapter One');
    await page.locator('#chapterWords').fill('1200');
    await page.getByRole('button', { name: 'Add chapter session' }).click();
    await page.locator('#cueChapter').selectOption('0');
    await page.locator('#cueText').fill('Keep the opening intimate.');
    await page.getByRole('button', { name: 'Add production cue' }).click();
    await expect(page.locator('#cueList')).toContainText('Keep the opening intimate');
    await page.locator('#cueList').getByRole('button', { name: 'Remove' }).last().click();
    await expect(page.locator('#cueList')).toContainText('No cues added yet');
  });

  test('removes cues when their chapter session is deleted', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await page.locator('#chapterName').fill('Chapter One');
    await page.locator('#chapterWords').fill('1200');
    await page.getByRole('button', { name: 'Add chapter session' }).click();
    await page.locator('#cueChapter').selectOption('0');
    await page.locator('#cueText').fill('Keep the opening intimate.');
    await page.getByRole('button', { name: 'Add production cue' }).click();
    await page.locator('#chapterList').getByRole('button', { name: 'Remove' }).click();
    await expect(page.locator('#cueList')).toContainText('No cues added yet');
  });

  test('resets local checklist state when loading a different sample project', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await page.locator('[data-check="performer"]').check();
    await expect(page.locator('#gateCount')).toHaveText('1/10');
    await page.getByRole('button', { name: 'Load sample project' }).click();
    await expect(page.locator('#gateCount')).toHaveText('0/10');
    await expect(page.locator('[data-check="performer"]')).not.toBeChecked();
  });

  test('tracks rights and quality gates without implying release approval', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await page.locator('[data-check="performer"]').check();
    await page.locator('[data-check="voice"]').check();
    await expect(page.locator('#gateCount')).toHaveText('2/10');
    await expect(page.locator('#gateStatus')).toContainText('not an audio master approval');
  });

  test('exports a production brief without script or audio', async ({ page }) => {
    await page.goto('audio-production-studio.html');
    await page.getByRole('button', { name: 'Load sample project' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export production brief' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-audio-production-brief.json');
    await expect(page.locator('#chapterStatus')).toContainText('No manuscript script or audio is included');
  });

  test('author dashboard links to audio production studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="audio-production-studio.html"]')).toHaveAttribute('href', 'audio-production-studio.html');
  });
});
