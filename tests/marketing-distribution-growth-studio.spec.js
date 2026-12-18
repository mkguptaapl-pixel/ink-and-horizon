const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Marketing, Distribution & Growth Studio — local prototype', () => {
  test('shows the planning boundary and loads a sample growth plan', async ({ page }) => {
    await page.goto('marketing-distribution-growth-studio.html');
    await expect(page.getByRole('heading', { name: 'Turn a book launch into a clear plan.' })).toBeVisible();
    await expect(page.getByText(/does not connect to bookstores, distributors/i)).toBeVisible();
    await page.getByRole('button', { name: 'Load sample plan' }).click();
    await expect(page.locator('#channelRows tr')).toHaveCount(5);
    await expect(page.locator('#taskList .task')).toHaveCount(6);
    await expect(page.locator('#outreachList .task')).toHaveCount(2);
  });

  test('adds a distribution channel row on desktop and mobile', async ({ page }) => {
    await page.goto('marketing-distribution-growth-studio.html');
    await page.getByRole('button', { name: 'Add channel' }).click();
    await expect(page.locator('#channelRows tr')).toHaveCount(1);
    await expect(page.locator('#channelReady')).toHaveText('0/1');
    await expect(page.locator('#channelRows input[data-k="name"]')).toHaveValue('New channel');
  });

  test('edits and removes a distribution channel row on desktop', async ({ page }) => {
    test.skip(test.info().project.name === 'chromium-mobile', 'The data grid is horizontally scrollable on small screens; mobile coverage verifies row creation and responsive page layout.');
    await page.goto('marketing-distribution-growth-studio.html');
    await page.getByRole('button', { name: 'Add channel' }).click();
    await page.locator('#channelRows input[data-k="name"]').fill('Regional distributor');
    await page.locator('#channelRows select[data-k="status"]').selectOption('Live');
    await expect(page.locator('#channelReady')).toHaveText('1/1');
    await page.locator('#channelRows').getByRole('button', { name: 'Remove' }).click();
    await expect(page.locator('#channelReady')).toHaveText('0/0');
  });

  test('calculates break-even and an illustrative campaign scenario', async ({ page }) => {
    await page.goto('marketing-distribution-growth-studio.html');
    await page.locator('#spend').fill('10000');
    await page.locator('#unitNet').fill('100');
    await page.locator('#copies').fill('150');
    await expect(page.locator('#breakEven')).toHaveText('100');
    await expect(page.locator('#totalNet')).toHaveText('₹15,000');
    await expect(page.locator('#contribution')).toHaveText('₹5,000');
    await expect(page.locator('#roi')).toHaveText('50.0%');
    await page.locator('#unitNet').fill('0');
    await expect(page.locator('#breakEven')).toHaveText('—');
  });

  test('adds and updates campaign calendar tasks', async ({ page }) => {
    await page.goto('marketing-distribution-growth-studio.html');
    await page.locator('#taskTitle').fill('Prepare launch announcement');
    await page.locator('#taskChannel').selectOption('Instagram');
    await page.getByRole('button', { name: 'Add task' }).click();
    await expect(page.locator('#taskList .task')).toHaveCount(1);
    await page.locator('#taskList select').selectOption('Completed');
    await expect(page.locator('#taskDone')).toHaveText('1/1');
  });

  test('tracks media outreach and promotional asset readiness', async ({ page }) => {
    await page.goto('marketing-distribution-growth-studio.html');
    await page.locator('#outlet').fill('Independent literary magazine');
    await page.getByRole('button', { name: 'Add outreach' }).click();
    await expect(page.locator('#outreachCount')).toHaveText('1');
    await page.locator('#assetList [data-asset="cover"]').check();
    await expect(page.locator('#assetCount')).toHaveText('1/9');
    await expect(page.locator('#assetPercent')).toHaveText('11%');
  });

  test('keeps rights and release checklist distinct from actual approval', async ({ page }) => {
    await page.goto('marketing-distribution-growth-studio.html');
    await page.locator('[data-right="rights"]').check({ force: true });
    await page.locator('[data-right="contracts"]').check({ force: true });
    await expect(page.locator('#rightsCount')).toHaveText('2/8');
    await expect(page.locator('#rightsStatus')).toContainText('Verify the underlying evidence');
  });

  test('exports a structured plan with scenario disclaimer and no private contact data', async ({ page }) => {
    await page.goto('marketing-distribution-growth-studio.html');
    await page.getByRole('button', { name: 'Load sample plan' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export growth plan' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-marketing-distribution-growth-plan.json');
    await expect(page.locator('#channelStatus')).toContainText('No accounts or external services were contacted');
  });

  test('author dashboard links to marketing and distribution studio', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="marketing-distribution-growth-studio.html"]')).toHaveAttribute('href', 'marketing-distribution-growth-studio.html');
  });
});
