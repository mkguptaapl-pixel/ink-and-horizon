const { test, expect } = require('@playwright/test');

const repo = 'mkguptaapl-pixel/ink-and-horizon';

async function mockCommandCenterApi(page, { fail = false } = {}) {
  await page.route('https://api.github.com/**', async route => {
    const url = new URL(route.request().url());
    if (fail) {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'temporarily unavailable' }) });
      return;
    }
    if (url.pathname.endsWith('/pulls')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([
        { number: 87, title: 'Author Project & Contract Workflow', state: 'open', draft: true, html_url: 'https://github.com/' + repo + '/pull/87', head: { ref: 'feat/orvania-author-project-contract-workflow', sha: 'abc1234' }, base: { ref: 'feat/orvania-print-inventory-fulfilment-studio' }, mergeable: true, updated_at: '2026-12-19T03:00:00Z' },
        { number: 88, title: 'Mobile Homepage Interactions', state: 'open', draft: true, html_url: 'https://github.com/' + repo + '/pull/88', head: { ref: 'fix/orvania-mobile-homepage-interactions', sha: 'def5678' }, base: { ref: 'feat/orvania-author-project-contract-workflow' }, mergeable: false, updated_at: '2026-12-19T02:00:00Z' }
      ]) });
      return;
    }
    if (url.pathname.endsWith('/actions/runs')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ workflow_runs: [
        { id: 123, name: 'ORVANIA Website Tests', status: 'completed', conclusion: 'failure', html_url: 'https://github.com/' + repo + '/actions/runs/123', head_sha: 'abc1234', created_at: '2026-12-19T03:00:00Z' }
      ] }) });
      return;
    }
    if (url.pathname.endsWith('/branches')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ name: 'main', commit: { sha: '123456789' } }, { name: 'feat/orvania-command-center-dashboard', commit: { sha: 'abc1234' } }]) });
      return;
    }
    await route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await page.route('https://raw.githubusercontent.com/**', async route => {
    if (route.request().url().endsWith('/config/orvania-agent-skill-registry.json')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
        agents: {
          'orvania-coordinator.agent.md': ['command-orchestrator', 'product-manager', 'release-auditor'],
          'orvania-frontend.agent.md': ['frontend-engineering', 'ui-ux-accessibility', 'quality-assurance'],
          'orvania-mx-reader.agent.md': ['mx-reader-experience'],
          'orvania-immersive-3d.agent.md': ['immersive-web-3d-experience']
        }
      }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'text/markdown', body: '## Command Center Task Feed\n\n- [in-progress] Validate Command Center CI and review its exact-head results\n- [blocked] Resolve the stacked PR branch-divergence blockers safely\n' });
  });
}

test.describe('ORVANIA Command Center', () => {
  test('shows project modules, agent registry, pull requests and workflow health from read-only sources', async ({ page }) => {
    await mockCommandCenterApi(page);
    await page.goto('command-center.html');

    await expect(page.getByRole('heading', { name: 'Command Center' })).toBeVisible();
    await expect(page.getByText('Publishing Operations', { exact: true })).toBeVisible();
    await expect(page.getByText('MX Reader Experience', { exact: true })).toBeVisible();
    await expect(page.getByText(/Futuristic 3D website roadmap/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Project Roadmap & Active Tasks' })).toBeVisible();
    await expect(page.getByText('Validate Command Center CI and review its exact-head results')).toBeVisible();
    await expect(page.getByText('AI Agent Registry', { exact: true })).toBeVisible();
    await expect(page.getByText('orvania-coordinator')).toBeVisible();
    await expect(page.getByText('orvania-mx-reader')).toBeVisible();
    await expect(page.getByText('orvania-immersive-3d')).toBeVisible();
    await expect(page.getByText('#87 · Author Project & Contract Workflow')).toBeVisible();
    await expect(page.getByText('failure')).toBeVisible();
    await expect(page.getByText('Read-only preview.')).toBeVisible();
  });

  test('filters pull requests without changing repository state', async ({ page }) => {
    await mockCommandCenterApi(page);
    await page.goto('command-center.html');
    await page.getByLabel('Filter pull requests').selectOption('not-mergeable');
    await expect(page.getByText('#88 · Mobile Homepage Interactions')).toBeVisible();
    await expect(page.getByText('#87 · Author Project & Contract Workflow')).toHaveCount(0);
  });

  test('shows a clear degraded-state message when GitHub data is unavailable', async ({ page }) => {
    await mockCommandCenterApi(page, { fail: true });
    await page.goto('command-center.html');
    await expect(page.getByRole('alert')).toContainText('GitHub data could not be loaded');
    await expect(page.getByText('No live project status is available')).toBeVisible();
  });

  test('distinguishes conflict-free draft pull requests from merge-ready pull requests', async ({ page }) => {
    await mockCommandCenterApi(page);
    await page.goto('command-center.html');

    const authorWorkflow = page.locator('.pr-card').filter({ hasText: '#87 · Author Project & Contract Workflow' });
    const mobileHomepage = page.locator('.pr-card').filter({ hasText: '#88 · Mobile Homepage Interactions' });

    await expect(authorWorkflow.getByText('No merge conflicts', { exact: true })).toBeVisible();
    await expect(authorWorkflow.getByText('Draft · not merge-ready', { exact: true })).toBeVisible();
    await expect(mobileHomepage.getByText('Merge conflicts detected', { exact: true })).toBeVisible();
  });

});
