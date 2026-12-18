const { test, expect } = require('@playwright/test');

const MOCK_SUPABASE = "(function () {\n  const db = {\n    books: [{ id: 'book-1', title: 'Mock Test Book', author_id: null, genre: 'Fiction', status: 'draft', created_at: '2026-01-01' }],\n    authors: [{ id: 'author-1', name: 'Mock Test Author', bio: 'Test biography', is_public: true, created_at: '2026-01-01' }],\n    author_enquiries: [{\n      id: 'enquiry-1',\n      author_name: 'Mock Enquiry Author',\n      author_email: 'mock-author@example.com',\n      book_title: 'Mock Enquiry Book',\n      enquiry_type: 'self_publishing',\n      summary: 'A test enquiry summary.',\n      status: 'new',\n      created_at: '2026-12-18T10:00:00.000Z'\n    }],\n    project_milestones: [{ id: 'milestone-1', book_id: 'book-1', title: 'Editing and development', status: 'pending', created_at: '2026-01-02', books: { title: 'Mock Test Book', authors: { name: 'Mock Test Author' } } }],\n    author_accounts: [{ id: 'account-1', auth_user_id: 'mock-author-user-id', author_id: 'author-1', account_status: 'active', created_at: '2026-01-02', authors: { name: 'Mock Test Author' } }]\n  };\n  function createQuery(table) {\n    let action = 'select', payload = null, filterId = null;\n    return {\n      select() { return this; },\n      order() { return this; },\n      limit() { return this; },\n      eq(key, value) { if (key === 'id') filterId = value; return this; },\n      maybeSingle() {\n        return Promise.resolve({ data: table === 'admin_users' ? { user_id: 'mock-user', role: window.__ORVANIA_TEST_ROLE__ || 'admin' } : null, error: null });\n      },\n      insert(value) { action = 'insert'; payload = value; return this; },\n      update(value) { action = 'update'; payload = value; return this; },\n      delete() { action = 'delete'; return this; },\n      then(resolve, reject) {\n        try {\n          let result = { data: null, error: null };\n          if (table !== 'admin_users') {\n            if (action === 'select') result.data = (db[table] || []).map(row => ({ ...row }));\n            else if (action === 'insert') {\n              const row = { id: 'mock-new-' + ((db[table] || []).length + 1), created_at: '2026-01-02', ...payload };\n              db[table].push(row); result.data = [row];\n            } else if (action === 'update') {\n              const row = (db[table] || []).find(item => item.id === filterId);\n              if (row) Object.assign(row, payload);\n              result.data = row ? [row] : [];\n            } else if (action === 'delete') {\n              const index = (db[table] || []).findIndex(item => item.id === filterId);\n              if (index >= 0) db[table].splice(index, 1);\n            }\n          }\n          return Promise.resolve(resolve(result));\n        } catch (error) { return reject(error); }\n      }\n    };\n  }\n  window.supabase = {\n    createClient() {\n      return {\n        from: createQuery,\n        auth: {\n          getSession: async () => ({ data: { session: { user: { id: 'mock-user', email: 'mock@orvania.test' } } } }),\n          onAuthStateChange() {},\n          signOut: async () => ({ error: null }),\n          signInWithPassword: async () => ({ data: { session: { user: { id: 'mock-user', email: 'mock@orvania.test' } } }, error: null })\n        }\n      };\n    }\n  };\n})();";

async function openMockAdmin(page, role = 'admin') {
  await page.addInitScript(value => {
    window.__ORVANIA_TEST_ROLE__ = value;
  }, role);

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

  test('admin and editor can view an enquiry and update its status', async ({ page }) => {
    await openMockAdmin(page, 'editor');
    await page.locator('[data-tab="enquiries"]').click();
    await expect(page.locator('#recordFormPanel')).toBeHidden();
    await expect(page.locator('#recordsPanel')).toHaveClass(/full-width/);
    await expect(page.locator('#records')).toContainText('Mock Enquiry Author');
    await expect(page.locator('#records')).toContainText('Mock Enquiry Book');
    const status = page.locator('[data-enquiry-index="0"]');
    await expect(status).toHaveValue('new');
    await status.selectOption('in_review');
    await expect(page.locator('[data-enquiry-index="0"]')).toHaveValue('in_review');
  });

  test('admin and editor can update project milestone progress', async ({ page }) => {
    await openMockAdmin(page, 'editor');
    await page.locator('[data-tab="milestones"]').click();
    await expect(page.locator('#recordFormPanel')).toBeHidden();
    await expect(page.locator('#records')).toContainText('Mock Test Book');
    await expect(page.locator('#records')).toContainText('Mock Test Author');
    const status = page.locator('[data-milestone-index="0"]');
    await expect(status).toHaveValue('pending');
    await status.selectOption('in_progress');
    await expect(page.locator('[data-milestone-index="0"]')).toHaveValue('in_progress');
  });

  test('only admin can view and change author account status', async ({ page }) => {
    await openMockAdmin(page, 'admin');
    await expect(page.locator('#authorAccountsTab')).toBeVisible();
    await page.locator('#authorAccountsTab').click();
    await expect(page.locator('#records')).toContainText('Mock Test Author');
    const status = page.locator('[data-account-index="0"]');
    await expect(status).toHaveValue('active');
    await status.selectOption('suspended');
    await expect(page.locator('[data-account-index="0"]')).toHaveValue('suspended');

    await openMockAdmin(page, 'editor');
    await expect(page.locator('#authorAccountsTab')).toBeHidden();
  });

  test('unknown role is denied dashboard access', async ({ page }) => {
    await openMockAdmin(page, 'visitor');
    await expect(page.locator('#appPanel')).toBeHidden();
    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#loginMessage')).toContainText('not authorised');
  });
});
