const { test, expect } = require('@playwright/test');

test.describe('ORVANIA Reader Bookshop & Digital Library — local prototype', () => {
  test('shows the storefront demo boundary and sample catalogue', async ({ page }) => {
    await page.goto('reader-bookshop-library.html');
    await expect(page.getByRole('heading', { name: 'Stories worth keeping close.' })).toBeVisible();
    await expect(page.getByText(/No checkout, payment, order, account or file delivery occurs/i)).toBeVisible();
    await expect(page.locator('#bookGrid .book-card')).toHaveCount(3);
  });

  test('filters the catalogue by genre and searches by title', async ({ page }) => {
    await page.goto('reader-bookshop-library.html');
    await page.getByRole('button', { name: 'Literary fiction' }).click();
    await expect(page.locator('#bookGrid .book-card')).toHaveCount(2);
    await page.getByRole('button', { name: 'Mystery' }).click();
    await expect(page.locator('#bookGrid .book-card')).toHaveCount(1);
    await page.locator('#search').fill('Clockmaker');
    await expect(page.locator('#bookGrid .book-card')).toHaveCount(1);
    await expect(page.locator('#bookGrid')).toContainText("The Clockmaker's Monsoon");
    await page.locator('#search').fill('no matching title');
    await expect(page.locator('#bookGrid .empty')).toBeVisible();
  });

  test('adds and removes illustrative basket items locally', async ({ page }) => {
    await page.goto('reader-bookshop-library.html');
    const saltCard = page.locator('#bookGrid .book-card').filter({ hasText: 'The Salt Pan Letters' });
    await saltCard.getByRole('button', { name: 'Add demo item' }).click();
    await expect(page.locator('#basketCount')).toHaveText('1 items');
    await expect(page.locator('#basketTotal')).toHaveText('₹399');
    await expect(page.locator('#basketList')).toContainText('The Salt Pan Letters');
    await page.locator('#basketList').getByRole('button', { name: 'Remove' }).click();
    await expect(page.locator('#basketCount')).toHaveText('0 items');
  });

  test('prevents purchase action for an in-development title', async ({ page }) => {
    await page.goto('reader-bookshop-library.html');
    const card = page.locator('#bookGrid .book-card').filter({ hasText: 'The Geography of Unanswered Letters' });
    await expect(card.getByRole('button', { name: 'Not for sale' })).toBeDisabled();
    await expect(card).toContainText('In development — not available for purchase');
  });

  test('wishlist toggles and catalogue details open locally', async ({ page }) => {
    await page.goto('reader-bookshop-library.html');
    const card = page.locator('#bookGrid .book-card').filter({ hasText: 'The Salt Pan Letters' });
    await card.getByRole('button', { name: 'Wishlist' }).click();
    await expect(card.getByRole('button', { name: 'Saved' })).toBeVisible();
    await card.getByRole('button', { name: 'Details' }).click();
    await expect(page.locator('#readerPreview')).toBeVisible();
    await expect(page.locator('#readerTitle')).toContainText('listing details');
    await expect(page.locator('#libraryStatus')).toContainText('No retailer or inventory was checked');
  });

  test('checkout preview never creates an order or payment', async ({ page }) => {
    await page.goto('reader-bookshop-library.html');
    await page.getByRole('button', { name: 'Preview checkout' }).click();
    await expect(page.locator('#checkoutStatus')).toContainText('No account, payment, order');
  });

  test('opens an original sample passage in the reader library preview', async ({ page }) => {
    await page.goto('reader-bookshop-library.html');
    await page.locator('#libraryList').getByRole('button', { name: 'Open sample' }).first().click();
    await expect(page.locator('#readerPreview')).toBeVisible();
    await expect(page.locator('#readerText')).toContainText('The afternoon light stretched');
    await expect(page.locator('#libraryStatus')).toContainText('No purchased file or manuscript was retrieved');
  });

  test('public navigation links to the reader bookshop', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('.nav-links a[href="reader-bookshop-library.html"]')).toHaveText('Bookshop');
  });
});
