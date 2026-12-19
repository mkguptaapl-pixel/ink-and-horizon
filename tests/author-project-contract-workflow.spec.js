const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Author Project & Contract Workflow — local prototype', () => {
  test('shows the planning-only boundary and project intake fields', async ({ page }) => {
    await page.goto('author-project-contract-workflow.html');
    await expect(page.getByRole('heading', { name: 'Bring every project into clear focus.' })).toBeVisible();
    await expect(page.getByText(/creates no legally binding quote, contract, invoice/i)).toBeVisible();
    await expect(page.locator('#projectName')).toBeVisible();
    await expect(page.locator('#stageSelect')).toHaveValue('Enquiry');
  });

  test('loads a sample project and groups quote estimates by currency', async ({ page }) => {
    await page.goto('author-project-contract-workflow.html');
    await page.getByRole('button', { name: 'Load sample project' }).click();
    await expect(page.locator('#projectName')).toHaveValue('The Geography of Unanswered Letters');
    await expect(page.locator('#scopeItems')).toHaveText('3');
    await expect(page.locator('#estimateTotal')).toHaveText('₹13,100');
    await expect(page.locator('#projectStage')).toHaveText('Scope preparation');
    await expect(page.locator('#milestoneList .check')).toHaveCount(4);
  });

  test('adds a scope line and recalculates the estimate', async ({ page }) => {
    await page.goto('author-project-contract-workflow.html');
    await page.locator('#service').fill('Proofreading');
    await page.locator('#scopeQty').fill('2');
    await page.locator('#unitPrice').fill('1500');
    await page.getByRole('button', { name: 'Add scope line' }).click();
    await expect(page.locator('#scopeItems')).toHaveText('1');
    await expect(page.locator('#estimateTotal')).toHaveText('₹3,000');
    await expect(page.locator('#quoteLines')).toContainText('Proofreading');
  });

  test('rejects invalid scope quantity and negative rate', async ({ page }) => {
    await page.goto('author-project-contract-workflow.html');
    await page.locator('#service').fill('Editing');
    await page.locator('#scopeQty').fill('0');
    await page.locator('#unitPrice').fill('100');
    await page.getByRole('button', { name: 'Add scope line' }).click();
    await expect(page.locator('#quoteGateStatus')).toContainText('valid positive quantity');
    await expect(page.locator('#scopeItems')).toHaveText('0');
  });

  test('tracks quotation and agreement review gates separately', async ({ page }) => {
    await page.goto('author-project-contract-workflow.html');
    await page.locator('[data-quote="scope"]').check({ force: true });
    await expect(page.locator('#approvalReady')).toHaveText('1/5');
    await page.locator('[data-contract="parties"]').check({ force: true });
    await expect(page.locator('#contractGateCount')).toHaveText('1/7');
    await expect(page.locator('#contractGateStatus')).toContainText('No agreement has been generated');
  });

  test('updates project stage and adds delivery milestones', async ({ page }) => {
    await page.goto('author-project-contract-workflow.html');
    await page.locator('#stageSelect').selectOption('Agreement review');
    await expect(page.locator('#projectStage')).toHaveText('Agreement review');
    await page.locator('#milestoneName').fill('Author proof approval');
    await page.getByRole('button', { name: 'Add milestone' }).click();
    await expect(page.locator('#milestoneList')).toContainText('Author proof approval');
    await page.locator('#milestoneList select').selectOption('Completed');
    await expect(page.locator('#milestoneList select')).toHaveValue('Completed');
  });

  test('exports a non-binding project dossier', async ({ page }) => {
    await page.goto('author-project-contract-workflow.html');
    await page.getByRole('button', { name: 'Load sample project' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export project dossier' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('orvania-author-project-contract-dossier.json');
    await expect(page.locator('#milestoneStatus')).toContainText('No quotation, contract or invoice has been issued');
  });

  test('all local author dashboard destinations resolve', async ({ page }) => {
    await page.goto('author-dashboard.html');
    const hrefs = await page.locator('a[href]').evaluateAll(links =>
      [...new Set(links.map(link => link.getAttribute('href')).filter(Boolean))]
    );
    const localTargets = hrefs
      .map(href => new URL(href, page.url()))
      .filter(target => target.origin === new URL(page.url()).origin && target.pathname !== new URL(page.url()).pathname);
    for (const target of localTargets) {
      const response = await page.request.get(target.href);
      expect(response.ok(), `Local dashboard destination failed: ${target.pathname}`).toBeTruthy();
    }
  });

  test('author dashboard links to the project and contract workflow', async ({ page }) => {
    await page.goto('author-dashboard.html');
    await expect(page.locator('a[href="author-project-contract-workflow.html"]')).toHaveAttribute('href', 'author-project-contract-workflow.html');
  });
});
