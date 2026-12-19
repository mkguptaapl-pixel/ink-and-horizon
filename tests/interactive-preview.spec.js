const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const previewFile = path.resolve('dist-preview/index.html');
const previewUrl = pathToFileURL(previewFile).href;

test.describe('ORVANIA isolated preview - interactive browser regression', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(previewUrl);
  });

  test('switches the homepage between English and Hindi', async ({ page }) => {
    const heading = page.locator('.hero h1');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(heading).toContainText('Where every story finds');

    await page.getByRole('button', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(heading).toContainText('जहाँ हर कहानी को मिलता है');
    await expect(page.getByRole('button', { name: 'English' })).toBeVisible();

    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(heading).toContainText('Where every story finds');
  });

  test('filters the catalogue to the expected book counts', async ({ page }) => {
    const visibleBooks = page.locator('.book-card:visible');
    await expect(visibleBooks).toHaveCount(4);

    await page.locator('.filter[data-filter="fiction"]').click();
    await expect(visibleBooks).toHaveCount(4);

    await page.locator('.filter[data-filter="english"]').click();
    await expect(visibleBooks).toHaveCount(3);

    await page.locator('.filter[data-filter="hindi"]').click();
    await expect(visibleBooks).toHaveCount(1);
    await expect(visibleBooks.first()).toContainText('Stories in Hindi');

    await page.locator('.filter[data-filter="all"]').click();
    await expect(visibleBooks).toHaveCount(4);
  });

  test('opens and closes the mobile navigation after a link is selected', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const nav = page.locator('#navlinks');
    const menuButton = page.locator('#menuBtn');

    await expect(nav).toBeHidden();
    await menuButton.click();
    await expect(nav).toBeVisible();

    await nav.getByRole('link', { name: 'Books' }).click();
    await expect(nav).toBeHidden();
    await expect(page).toHaveURL(/#books$/);
  });

  test('preview hides the admin portal link', async ({ page }) => {
    await expect(page.locator('a[href="admin.html"]')).toHaveCount(0);
  });
});
