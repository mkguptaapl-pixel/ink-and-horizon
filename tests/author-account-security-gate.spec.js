const { test, expect } = require('@playwright/test');

test.describe('ORVANIA author access remains safely gated before launch', () => {
  test('keeps registration, login and recovery controls disabled without approved test configuration', async ({ page }) => {
    const supabaseRequests = [];
    const sdkRequests = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.hostname.endsWith('.supabase.co')) supabaseRequests.push(request.url());
      if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/@supabase/supabase-js')) sdkRequests.push(request.url());
    });
    await page.goto('author-account.html');

    await expect(page.locator('#configNotice')).toContainText('Registration and login remain disabled');
    await expect(page.locator('#loginEmail')).toBeDisabled();
    await expect(page.locator('#loginPassword')).toBeDisabled();
    await expect(page.locator('#loginButton')).toBeDisabled();
    await expect(page.locator('#forgotButton')).toBeDisabled();
    await expect(page.locator('#fullName')).toBeDisabled();
    await expect(page.locator('#signupEmail')).toBeDisabled();
    await expect(page.locator('#signupPassword')).toBeDisabled();
    await expect(page.locator('#confirmPassword')).toBeDisabled();
    await expect(page.locator('#privacyConsent')).toBeDisabled();
    await expect(page.locator('#signupButton')).toBeDisabled();
    await expect(page.locator('#recoveryPanel')).toBeHidden();
    expect(await page.evaluate(() => window.ORVANIA_AUTHOR_AUTH_CONFIG?.enabled)).toBe(false);
    expect(supabaseRequests).toHaveLength(0);
    expect(sdkRequests).toHaveLength(0);
    expect(await page.evaluate(() => window.supabase)).toBeUndefined();
  });

  test('does not expose dashboard or manuscript upload when author authentication is disabled', async ({ page }) => {
    const supabaseRequests = [];
    const sdkRequests = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.hostname.endsWith('.supabase.co')) supabaseRequests.push(request.url());
      if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/@supabase/supabase-js')) sdkRequests.push(request.url());
    });
    await page.goto('author-dashboard.html');

    await expect(page.getByRole('heading', { name: 'Workspace unavailable' })).toBeVisible();
    await expect(page.locator('#blockedMessage')).toContainText('isolated author authentication test environment is not enabled');
    await expect(page.locator('#dashboard')).toBeHidden();
    await expect(page.locator('#manuscriptFile')).toBeHidden();
    await expect(page.locator('#uploadManuscriptButton')).toBeHidden();
    expect(await page.evaluate(() => window.ORVANIA_AUTHOR_AUTH_CONFIG?.enabled)).toBe(false);
    expect(supabaseRequests).toHaveLength(0);
    expect(sdkRequests).toHaveLength(0);
    expect(await page.evaluate(() => window.supabase)).toBeUndefined();
  });
});
