const { test, expect } = require('@playwright/test');

test.describe('ORVANIA homepage virtual bookshelf', () => {
  test('provides an accessible, interactive bookshelf with a usable 2D fallback', async ({ page }) => {
    await page.goto('/');
    const shelf = page.locator('#virtual-bookshelf');
    await expect(shelf).toBeVisible();
    await expect(shelf).toHaveAttribute('aria-labelledby', 'bookshelf-title');
    await expect(page.locator('#bookshelf-title')).toHaveText(/A world of stories|कहानियों की दुनिया/i);
    await expect(shelf.locator('[data-shelf-book]')).toHaveCount(2);
    await expect(shelf.locator('[data-shelf-book]').first()).toHaveAttribute('tabindex', '0');
    await expect(shelf.locator('[data-shelf-book]').first()).toHaveAttribute('role', 'button');
    await expect(shelf.locator('[data-shelf-book]').first()).toHaveAttribute('aria-pressed', 'false');
  });

  test('filters books by search and genre without removing the catalogue', async ({ page }) => {
    await page.goto('/');
    await page.locator('#bookshelf-search').fill('Salt Pan');
    await expect(page.locator('#virtual-bookshelf [data-shelf-book]')).toHaveCount(1);
    await page.locator('#bookshelf-search').fill('no matching title');
    await expect(page.locator('#bookshelf-empty')).toBeVisible();
    await page.locator('#bookshelf-search').fill('');
    await page.getByRole('button', { name: 'Poetry' }).click();
    await expect(page.locator('#virtual-bookshelf [data-shelf-book]')).toHaveCount(0);
    await expect(page.locator('#bookshelf-empty')).toBeVisible();
  });

  test('supports keyboard selection and reduced-motion preference', async ({ page }) => {
    await page.goto('/');
    const firstBook = page.locator('#virtual-bookshelf [data-shelf-book]').first();
    await firstBook.focus();
    await page.keyboard.press('Enter');
    await expect(firstBook).toHaveAttribute('aria-pressed', 'true');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const durations = await page.locator('#virtual-bookshelf').evaluate(el => {
      const book = el.querySelector('[data-shelf-book]');
      return [getComputedStyle(book).transitionDuration, getComputedStyle(el).scrollBehavior];
    });
    expect(durations[0]).toBe('0s');
    expect(durations[1]).toBe('auto');
  });

  test('keeps the bookshelf within the mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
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
