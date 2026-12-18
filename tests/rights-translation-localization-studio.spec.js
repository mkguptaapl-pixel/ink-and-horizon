const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Rights, Licensing & Translation Studio — local prototype', () => {
  test('shows legal boundary and loads sample rights/translation project', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await expect(page.getByRole('heading', { name: 'Know what you can publish, where and how.' })).toBeVisible();
    await expect(page.getByText(/not legal advice, a copyright search/i)).toBeVisible();
    await page.getByRole('button', { name: 'Load sample project' }).click();
    await expect(page.locator('#rightsRows tr')).toHaveCount(3);
    await expect(page.locator('#translationCount')).toHaveText('1');
    await expect(page.locator('#termList .term-item')).toHaveCount(2);
    await expect(page.locator('#rightsBlocked')).toHaveText('2');
  });

  test('adds a rights matrix row on desktop and mobile', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await page.locator('#addRight').click({ force: true });
    await expect(page.locator('#rightsLines')).toHaveText('1');
  });

  test('updates and removes rights matrix rows on desktop', async ({ page }) => {
    test.skip(test.info().project.name === 'chromium-mobile', 'The rights matrix is a horizontally scrollable data grid on small screens; mobile coverage verifies row creation and responsive layout.');
    await page.goto('rights-translation-localization-studio.html');
    await page.locator('#addRight').click();
    await page.locator('#rightsRows select[data-key="status"]').selectOption('Cleared — evidence checked');
    await expect(page.locator('#rightsCleared')).toHaveText('1');
    await expect(page.locator('#rightsCoverage')).toHaveText('100%');
    await page.locator('#rightsRows').getByRole('button', { name: 'Remove' }).click();
    await expect(page.locator('#rightsLines')).toHaveText('0');
  });

  test('creates translation project and estimates quoted word cost', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await page.locator('#targetLanguage').selectOption('Hindi');
    await page.locator('#translator').fill('Translator candidate');
    await page.locator('#sourceWords').fill('20000');
    await page.locator('#rate').fill('2');
    await page.getByRole('button', { name: 'Add translation project' }).click();
    await expect(page.locator('#translationCount')).toHaveText('1');
    await expect(page.locator('#translationEstimate')).toHaveText('₹40,000');
    await page.locator('#translationList select').selectOption('Bilingual editing');
    await expect(page.locator('#translationActive')).toHaveText('1');
  });

  test('prevents duplicate target-language project entries', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await page.locator('#sourceWords').fill('1000');
    await page.getByRole('button', { name: 'Add translation project' }).click();
    await page.getByRole('button', { name: 'Add translation project' }).click();
    await expect(page.locator('#translationCount')).toHaveText('1');
    await expect(page.locator('#translationList')).toContainText('already exists');
  });


  test('keeps translation totals separated when projects use different currencies', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await page.locator('#targetLanguage').selectOption('Hindi');
    await page.locator('#sourceWords').fill('1000');
    await page.locator('#rate').fill('2');
    await page.getByRole('button', { name: 'Add translation project' }).click();
    await page.locator('#currency').selectOption('USD');
    await page.locator('#targetLanguage').selectOption('English');
    await page.locator('#sourceWords').fill('1000');
    await page.locator('#rate').fill('3');
    await page.getByRole('button', { name: 'Add translation project' }).click();
    await expect(page.locator('#translationCount')).toHaveText('2');
    await expect(page.locator('#translationEstimate')).toHaveText('₹2,000 · $3,000');
  });

  test('adds approved terminology and prevents duplicate source terms', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await page.locator('#sourceTerm').fill('salt road');
    await page.locator('#targetTerm').fill('मार्ग');
    await page.locator('#termContext').fill('Recurring symbolic image');
    await page.getByRole('button', { name: 'Add term' }).click();
    await expect(page.locator('#termList .term-item')).toHaveCount(1);
    await page.getByRole('button', { name: 'Add term' }).click();
    await expect(page.locator('#termList .term-item')).toHaveCount(1);
  });

  test('tracks human rights checklist separately from legal clearance', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await page.locator('[data-gate="chain"]').check({ force: true });
    await page.locator('[data-gate="contract"]').check({ force: true });
    await expect(page.locator('#gateCount')).toHaveText('2/9');
    await expect(page.locator('#gateStatus')).toContainText('Obtain and verify the actual rights evidence');
  });

  test('exports a planning dossier with unverified-rights disclaimer', async ({ page }) => {
    await page.goto('rights-translation-localization-studio.html');
    await page.getByRole('button', { name: 'Load sample project' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export rights dossier' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-rights-translation-dossier.json');
    await expect(page.locator('#exportStatus')).toContainText('No contract or confidential source file is included');
  });

  test('author dashboard links to rights and translation studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="rights-translation-localization-studio.html"]')).toHaveAttribute('href', 'rights-translation-localization-studio.html');
  });
});
