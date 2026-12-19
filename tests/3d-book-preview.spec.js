const { test, expect } = require('@playwright/test');

test.describe('ORVANIA 3D Book Preview Studio', () => {
  test('rotates the 3D book directly with pointer drag and respects reduced motion', async ({ page }) => {
    await page.goto('3d-book-preview-studio.html');
    const scene = page.locator('.scene');
    const bounds = await scene.boundingBox();
    expect(bounds).not.toBeNull();
    const before = await page.locator('#viewLabel').textContent();

    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width / 2 + 55, bounds.y + bounds.height / 2 - 20, { steps: 4 });
    await page.mouse.up();

    await expect(page.locator('#viewLabel')).not.toHaveText(before);
    await expect(page.locator('#rotate')).not.toHaveValue('-28');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const transitionDuration = await page.locator('#book').evaluate(el => getComputedStyle(el).transitionDuration);
    expect(transitionDuration).toBe('0s');
  });
});


test('shows the back cover with an explicit full-turn view control', async ({ page }) => {
  await page.goto('3d-book-preview-studio.html');
  await page.getByRole('button', { name: 'Show back cover' }).click();
  await expect(page.locator('#rotate')).toHaveValue('180');
  await expect(page.locator('#viewLabel')).toContainText('Back cover view');
  const transform = await page.locator('#book').evaluate(el => el.style.transform);
  expect(transform).toContain('rotateY(180deg)');
  await page.getByRole('button', { name: 'Show front cover' }).click();
  await expect(page.locator('#rotate')).toHaveValue('0');
});
