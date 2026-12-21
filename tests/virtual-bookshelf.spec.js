const { test, expect } = require('@playwright/test');

async function openLocalHomepage(page) {
  await page.route('**/supabase-config.js', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.ORVANIA_SUPABASE_CONFIG = {};'
  }));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.supabase = undefined;'
  }));
  await page.goto('/');
}

test.describe('ORVANIA homepage virtual bookshelf', () => {
  test('provides an accessible 3D bookshelf with a readable 2D content fallback', async ({ page }) => {
    await openLocalHomepage(page);
    const shelf = page.locator('#virtual-bookshelf');
    await expect(shelf).toBeVisible();
    await expect(shelf).toHaveAttribute('aria-labelledby', 'bookshelf-title');
    await expect(page.locator('#bookshelf-title')).toHaveText('Find a story to stay with you.');
    await expect(shelf.locator('[data-shelf-book]')).toHaveCount(2);
    await expect(shelf.locator('[data-book-select]')).toHaveCount(2);
    await expect(shelf.locator('[data-book-select]').first()).toHaveAttribute('aria-pressed', 'false');
  });

  test('filters shelf titles through the existing catalogue search and genre controls', async ({ page }) => {
    await openLocalHomepage(page);
    await page.locator('#bookSearch').fill('Salt Pan');
    await expect(page.locator('#virtual-bookshelf [data-shelf-book]:visible')).toHaveCount(1);
    await page.locator('#bookSearch').fill('no matching title');
    await expect(page.locator('#bookEmpty')).toBeVisible();
    await page.locator('#bookSearch').fill('');
    await page.getByRole('button', { name: 'Fiction' }).click();
    await expect(page.locator('#virtual-bookshelf [data-shelf-book]:visible')).toHaveCount(2);
  });

  test('supports keyboard book selection and reduced-motion preferences', async ({ page }) => {
    await openLocalHomepage(page);
    const select = page.locator('#virtual-bookshelf [data-book-select]').first();
    await select.focus();
    await page.keyboard.press('Enter');
    await expect(select).toHaveAttribute('aria-pressed', 'true');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const duration = await page.locator('#virtual-bookshelf [data-shelf-book]').first().evaluate(el => getComputedStyle(el).transitionDuration);
    expect(duration).toBe('0s');
  });

  test('keeps the bookshelf within the mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await openLocalHomepage(page);
    const metrics = await page.locator('#virtual-bookshelf').evaluate(el => ({
      left: el.getBoundingClientRect().left,
      right: el.getBoundingClientRect().right,
      viewport: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth
    }));
    expect(metrics.left).toBeGreaterThanOrEqual(0);
    expect(metrics.right).toBeLessThanOrEqual(metrics.viewport);
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.viewport);
  });
});
