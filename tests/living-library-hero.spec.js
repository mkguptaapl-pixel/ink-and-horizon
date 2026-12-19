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

test.describe('ORVANIA living-library hero', () => {
  test('keeps the featured title central and layers a decorative spatial library around it', async ({ page }) => {
    await openLocalHomepage(page);
    const scene = page.locator('[data-living-library-scene]');
    await expect(scene).toBeVisible();
    await expect(scene.locator('[data-orbit-volume]')).toHaveCount(3);
    await expect(scene.locator('[data-orbit-volume]').first()).toHaveAttribute('aria-hidden', 'true');
    await expect(scene.locator('.book-object')).toBeVisible();
    await expect(scene.locator('.feature-caption')).toBeVisible();
  });

  test('removes ambient animation when reduced motion is requested', async ({ page }) => {
    await openLocalHomepage(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const motion = await page.locator('[data-orbit-volume]').first().evaluate(el => getComputedStyle(el).animationName);
    expect(motion).toBe('none');
  });

  test('keeps the spatial hero within a narrow mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await openLocalHomepage(page);
    const metrics = await page.locator('[data-living-library-scene]').evaluate(el => ({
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
