const { test, expect } = require('@playwright/test');

const MOCK_SUPABASE = "(function () {\n  const db = {\n    books: [{ id: 'book-1', title: 'Mock Test Book', author_id: null, genre: 'Fiction', status: 'draft', created_at: '2026-01-01' }],\n    authors: [{ id: 'author-1', name: 'Mock Test Author', bio: 'Test biography', is_public: true, created_at: '2026-01-01' }]\n  };\n  function createQuery(table) {\n    let action = 'select', payload = null, filterId = null;\n    return {\n      select() { return this; },\n      order() { return this; },\n      eq(key, value) { if (key === 'id') filterId = value; return this; },\n      maybeSingle() {\n        return Promise.resolve({ data: table === 'admin_users' ? { user_id: 'mock-user', role: window.__ORVANIA_TEST_ROLE__ || 'admin' } : null, error: null });\n      },\n      insert(value) { action = 'insert'; payload = value; return this; },\n      update(value) { action = 'update'; payload = value; return this; },\n      delete() { action = 'delete'; return this; },\n      then(resolve, reject) {\n        try {\n          let result = { data: null, error: null };\n          if (table !== 'admin_users') {\n            if (action === 'select') result.data = db[table].map(row => ({ ...row }));\n            else if (action === 'insert') {\n              const row = { id: 'mock-new-' + (db[table].length + 1), created_at: '2026-01-02', ...payload };\n              db[table].push(row); result.data = [row];\n            } else if (action === 'update') {\n              const row = db[table].find(item => item.id === filterId);\n              if (row) Object.assign(row, payload);\n              result.data = row ? [row] : [];\n            } else if (action === 'delete') {\n              const index = db[table].findIndex(item => item.id === filterId);\n              if (index >= 0) db[table].splice(index, 1);\n            }\n          }\n          return Promise.resolve(resolve(result));\n        } catch (error) { return reject(error); }\n      }\n    };\n  }\n  window.supabase = {\n    createClient() {\n      return {\n        from: createQuery,\n        auth: {\n          getSession: async () => ({ data: { session: window.__ORVANIA_TEST_NO_SESSION__ ? null : { user: { id: 'mock-user', email: 'mock@orvania.test' } } } }),\n          onAuthStateChange() {},\n          signOut: async () => ({ error: null }),\n          signInWithPassword: async () => ({ data: { session: { user: { id: 'mock-user', email: 'mock@orvania.test' } } }, error: null })\n        }\n      };\n    }\n  };\n})();";

async function openMockAdmin(page, role = 'admin', noSession = false) {
  await page.addInitScript(({ role, noSession }) => {
    window.__ORVANIA_TEST_ROLE__ = role;
    window.__ORVANIA_TEST_NO_SESSION__ = noSession;
  }, { role, noSession });

  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: MOCK_SUPABASE
    })
  );

  await page.goto('admin.html');
}

test.describe('ORVANIA Admin UI - isolated mock data only', () => {
  test('admin can see dashboard and Delete controls', async ({ page }) => {
    await openMockAdmin(page, 'admin');
    await expect(page.locator('#appPanel')).toBeVisible();
    await expect(page.locator('#signedInAs')).toContainText('ADMIN');
    await expect(page.locator('[data-delete-index]').first()).toBeVisible();
  });

  test('editor can see dashboard but not Delete controls', async ({ page }) => {
    await openMockAdmin(page, 'editor');
    await expect(page.locator('#appPanel')).toBeVisible();
    await expect(page.locator('#signedInAs')).toContainText('EDITOR');
    await expect(page.locator('[data-edit-index]').first()).toBeVisible();
    await expect(page.locator('[data-delete-index]')).toHaveCount(0);
  });

  test('Edit opens existing book data and mock update is reflected', async ({ page }) => {
    await openMockAdmin(page, 'admin');
    await expect(page.locator('#appPanel')).toBeVisible();
    await page.locator('[data-edit-index]').first().click();
    await expect(page.locator('#bookTitle')).toHaveValue('Mock Test Book');
    await expect(page.locator('#saveBtn')).toHaveText('Update book');
    await page.locator('#bookTitle').fill('Mock Test Book Updated');
    await page.locator('#saveBtn').click();
    await expect(page.locator('#formMessage')).toContainText('Saved successfully.');
    await expect(page.locator('#records')).toContainText('Mock Test Book Updated');
  });

  test('Admin delete control opens one confirmation and deletes one mock record', async ({ page }) => {
    let confirmations = 0;
    page.on('dialog', async dialog => {
      confirmations += 1;
      await dialog.accept();
    });

    await openMockAdmin(page, 'admin');
    await expect(page.locator('#appPanel')).toBeVisible();
    await expect(page.locator('#records')).toContainText('Mock Test Book');

    await page.locator('[data-delete-index]').first().click();

    await expect(page.locator('#records')).not.toContainText('Mock Test Book');
    expect(confirmations).toBe(1);
  });

  test('successful sign-in hides login form and sign-out returns to login', async ({ page }) => {
    await openMockAdmin(page, 'admin', true);
    await expect(page.locator('#loginPanel')).toBeVisible();

    await page.locator('#email').fill('admin@orvania.test');
    await page.locator('#password').fill('MockPassword123');
    await page.locator('#loginForm').evaluate(form => form.requestSubmit());

    await expect(page.locator('#appPanel')).toBeVisible();
    await expect(page.locator('#loginPanel')).toBeHidden();
    // Chromium may repopulate a hidden login field through browser autofill.
    // Verify the fields are disabled while authenticated; verify blank values
    // after logout, when the login form is visible again.
    await expect(page.locator('#email')).toBeDisabled();
    await expect(page.locator('#password')).toBeDisabled();

    await page.locator('#logoutBtn').click();
    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#appPanel')).toBeHidden();
    await expect(page.locator('#email')).toHaveValue('');
    await expect(page.locator('#password')).toHaveValue('');
  });

  test('unknown role is denied dashboard access', async ({ page }) => {
    await openMockAdmin(page, 'visitor');
    await expect(page.locator('#appPanel')).toBeHidden();
    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#loginMessage')).toContainText('not authorised');
  });

  test('Admin can create a book and it appears in the catalogue', async ({ page }) => {
    await openMockAdmin(page, 'admin');
    await expect(page.locator('#appPanel')).toBeVisible();
    await page.locator('#bookTitle').fill('New QA Test Book');
    await page.locator('#bookGenre').fill('Non-fiction');
    await page.locator('#saveBtn').click();
    await expect(page.locator('#formMessage')).toContainText('Saved successfully.');
    await expect(page.locator('#records')).toContainText('New QA Test Book');
    await expect(page.locator('#records')).toContainText('Non-fiction');
  });

  test('Admin can create, update and delete an author using isolated mock data', async ({ page }) => {
    let confirmations = 0;
    page.on('dialog', async dialog => {
      confirmations += 1;
      await dialog.accept();
    });
    await openMockAdmin(page, 'admin');
    await expect(page.locator('#appPanel')).toBeVisible();

    await page.locator('[data-tab="authors"]').click();
    await expect(page.locator('#authorName')).toBeVisible();
    await page.locator('#authorName').fill('New QA Test Author');
    await page.locator('#authorBio').fill('Created by automated test');
    await page.locator('#authorVisible').selectOption('true');
    await page.locator('#saveBtn').click();
    await expect(page.locator('#formMessage')).toContainText('Saved successfully.');
    await expect(page.locator('#records')).toContainText('New QA Test Author');

    const newAuthor = page.locator('.item').filter({ hasText: 'New QA Test Author' });
    await newAuthor.locator('[data-edit-index]').click();
    await page.locator('#authorName').fill('Updated QA Test Author');
    await page.locator('#authorBio').fill('Updated biography');
    await page.locator('#saveBtn').click();
    await expect(page.locator('#formMessage')).toContainText('Saved successfully.');
    await expect(page.locator('#records')).toContainText('Updated QA Test Author');

    const updatedAuthor = page.locator('.item').filter({ hasText: 'Updated QA Test Author' });
    await updatedAuthor.locator('[data-delete-index]').click();
    await expect(page.locator('#records')).not.toContainText('Updated QA Test Author');
    expect(confirmations).toBe(1);
  });

});
