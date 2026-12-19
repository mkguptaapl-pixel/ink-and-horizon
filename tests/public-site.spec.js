const { test, expect } = require('@playwright/test');

const MOCK_PUBLIC_SUPABASE = "(function () {\n  const books = [\n    { id: 'existing-book', title: 'The Salt Pan Letters', genre: 'Fiction', authors: { name: 'Mayank K. Gupta' } },\n    { id: 'new-book', title: 'Mock Published Title', genre: 'Poetry', authors: { name: 'Mock Author' } }\n  ];\n  const authors = [\n    { id: 'author-mayank', name: 'Mayank K. Gupta', bio: 'Existing profile' },\n    { id: 'author-new', name: 'Mock Public Author', bio: 'A test profile only.' }\n  ];\n  window.__ORVANIA_ENQUIRY_CALLS__ = [];\n  window.supabase = {\n    createClient() {\n      return {\n        from(table) {\n          return {\n            select() { return this; },\n            eq() { return this; },\n            order() { return this; },\n            then(resolve, reject) {\n              const data = table === 'books' ? books : table === 'authors' ? authors : [];\n              return Promise.resolve({ data, error: null }).then(resolve, reject);\n            }\n          };\n        },\n        functions: {\n          async invoke(name, options) {\n            window.__ORVANIA_ENQUIRY_CALLS__.push({ name, body: options.body });\n            return { data: { ok: true, enquiryId: 'mock-enquiry-id' }, error: null };\n          }\n        }\n      };\n    }\n  };\n})();";
const MOCK_SIGNED_OUT_SUPABASE = "window.supabase = { createClient() { return { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange() {} } }; } };";

const MOCK_AUTHOR_AUTH = `window.__ORVANIA_AUTH_CALLS__ = [];
window.supabase = {
  createClient() {
    return {
      auth: {
        async getSession() { return { data: { session: null }, error: null }; },
        onAuthStateChange(callback) { window.__ORVANIA_AUTH_STATE_CALLBACK__ = callback; },
        async signUp({ email, password, options }) {
          window.__ORVANIA_AUTH_CALLS__.push({
            method: 'signUp', email, passwordLength: password.length, options
          });
          return { data: { session: null, user: { id: 'mock-author-id' } }, error: null };
        },
        async signInWithPassword({ email }) {
          window.__ORVANIA_AUTH_CALLS__.push({ method: 'signInWithPassword', email });
          return { data: null, error: { message: 'Invalid login credentials' } };
        },
        async resetPasswordForEmail(email, options) {
          window.__ORVANIA_AUTH_CALLS__.push({ method: 'resetPasswordForEmail', email, options });
          return { data: {}, error: null };
        },
        async updateUser({ password }) {
          window.__ORVANIA_AUTH_CALLS__.push({ method: 'updateUser', passwordLength: password.length });
          return { data: { user: { id: 'mock-author-id' } }, error: null };
        }
      }
    };
  }
};`;

const MOCK_AUTHOR_WORKSPACE = `(() => {
  const user = { id: '11111111-1111-4111-8111-111111111111', email: 'author@example.com', email_confirmed_at: '2026-12-18T10:00:00Z' };
  const files = [];
  const submissions = [];
  const milestones = [
    { id: 'milestone-1', book_id: 'book-a', milestone_key: 'manuscript_received', title: 'Manuscript received', status: 'completed', books: { title: 'Mock Author Book' } },
    { id: 'milestone-2', book_id: 'book-a', milestone_key: 'editing', title: 'Editing and development', status: 'in_progress', books: { title: 'Mock Author Book' } }
  ];
  window.__ORVANIA_STORAGE_CALLS__ = [];
  window.supabase = {
    createClient() {
      return {
        auth: {
          async getSession() { return { data: { session: { user } }, error: null }; },
          onAuthStateChange() {},
          async signOut() { return { error: null }; }
        },
        from(table) {
          let action = 'select', payload = null;
          const query = {
            select() { return this; },
            insert(value) { action = 'insert'; payload = value; return this; },
            eq() { return this; },
            is() { return this; },
            order() { return this; },
            limit() { return Promise.resolve({ data: [], error: null }); },
            async maybeSingle() { return { data: { id: 'account-a', author_id: 'author-a', account_status: 'active', authors: { name: 'Mock Author', bio: 'Private profile' } }, error: null }; },
            then(resolve, reject) {
              let data = [];
              if (table === 'project_milestones') data = milestones;
              else if (table === 'author_manuscript_submissions' && action === 'insert') {
                const row = { id: 'submission-' + (submissions.length + 1), scan_status: 'pending', review_status: 'blocked', object_deleted_at: null, ...payload };
                submissions.push(row); data = [row];
              } else if (table === 'author_manuscript_submissions') data = submissions;
              return Promise.resolve({ data, error: null }).then(resolve, reject);
            }
          };
          return query;
        },
        async rpc(name, args) {
          if (name !== 'mark_orvania_manuscript_deleted') return { data: false, error: null };
          const row = submissions.find(item => item.id === args.p_submission_id);
          if (!row || row.scan_status !== 'pending' || row.review_status !== 'blocked') return { data: false, error: null };
          row.object_deleted_at = new Date().toISOString();
          return { data: true, error: null };
        },
        storage: {
          from(bucket) {
            return {
              async list(prefix, options) {
                window.__ORVANIA_STORAGE_CALLS__.push({ method: 'list', bucket, prefix, options });
                return { data: files.map(file => ({ name: file.name, id: file.id, metadata: { size: file.size }, created_at: '2026-12-18T10:00:00Z' })), error: null };
              },
              async upload(path, file, options) {
                window.__ORVANIA_STORAGE_CALLS__.push({ method: 'upload', bucket, path, size: file.size, type: options.contentType });
                files.push({ name: path.slice(prefixLength(user.id)), id: 'file-' + files.length, size: file.size });
                return { data: { path }, error: null };
              },
              async download(path) {
                window.__ORVANIA_STORAGE_CALLS__.push({ method: 'download', bucket, path });
                return { data: new Blob(['private manuscript']), error: null };
              },
              async remove(paths) {
                window.__ORVANIA_STORAGE_CALLS__.push({ method: 'remove', bucket, paths });
                for (const path of paths) {
                  const name = path.slice(prefixLength(user.id));
                  const index = files.findIndex(file => file.name === name);
                  if (index >= 0) files.splice(index, 1);
                }
                return { data: [], error: null };
              }
            };
          }
        }
      };
    }
  };
  function prefixLength(id) { return id.length + 1; }
})();`; 
async function openConfiguredAuthorAccount(page) {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: MOCK_AUTHOR_AUTH })
  );
  await page.route('**/author-auth-config.js', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: "window.ORVANIA_AUTHOR_AUTH_CONFIG = Object.freeze({ enabled: true, projectRef: 'amxedgyomoyylifblzxv', url: 'https://amxedgyomoyylifblzxv.supabase.co', publishableKey: 'sb_publishable_mock_test_key_123456789' });"
    })
  );
  await page.goto('author-account.html');
}

async function openAuthorWorkspace(page) {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: MOCK_AUTHOR_WORKSPACE })
  );
  await page.route('**/author-auth-config.js', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: "window.ORVANIA_AUTHOR_AUTH_CONFIG = Object.freeze({ enabled: true, projectRef: 'amxedgyomoyylifblzxv', url: 'https://amxedgyomoyylifblzxv.supabase.co', publishableKey: 'sb_publishable_mock_test_key_123456789' });"
    })
  );
  await page.goto('author-dashboard.html');
}
async function openPublicHomepage(page) {
  // The public site intentionally uses smooth scrolling. Disable it in browser
  // automation so locator auto-scroll settles before pointer interactions,
  // especially in the mobile viewport.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: MOCK_PUBLIC_SUPABASE
    })
  );
  await page.goto('./');
}

test.describe('ORVANIA public website - isolated read-only checks', () => {
  test('homepage loads and key sections exist', async ({ page }) => {
    await openPublicHomepage(page);
    await expect(page.locator('body')).toBeVisible();
    for (const id of ['#home', '#books', '#process', '#services', '#approach', '#publishing', '#authors', '#contact']) {
      await expect(page.locator(id), 'Missing homepage section: ' + id).toBeAttached();
    }
    await expect(page.locator('#navLinks a[href="admin.html"]')).toHaveCount(0);
  });

  test('public catalogue adds database records without duplicating featured titles', async ({ page }) => {
    await openPublicHomepage(page);
    await expect(page.locator('#bookGrid')).toContainText('Mock Published Title');
    await expect(page.locator('#bookGrid h3').filter({ hasText: 'The Salt Pan Letters' })).toHaveCount(1);
    await expect(page.locator('#bookGrid h3').filter({ hasText: 'Mock Published Title' })).toHaveCount(1);
    await expect(page.locator('.author-grid')).toContainText('Mock Public Author');
    await expect(page.locator('.author-grid h3').filter({ hasText: 'Mayank K. Gupta' })).toHaveCount(1);
  });

  test('book search and fiction filter work', async ({ page }) => {
    await openPublicHomepage(page);
    await page.locator('#bookSearch').fill('Mock Published');
    await expect(page.locator('#bookGrid .book-card:visible')).toHaveCount(1);
    await page.locator('#bookSearch').fill('');
    const fictionFilter = page.locator('[data-filter="fiction"]');
    await fictionFilter.scrollIntoViewIfNeeded();
    const mobileLayout = await page.evaluate(() => {
      const target = document.querySelector('[data-filter="fiction"]');
      const rect = target.getBoundingClientRect();
      const pointX = rect.left + rect.width / 2;
      const pointY = rect.top + rect.height / 2;
      const hit = document.elementsFromPoint(pointX, pointY).slice(0, 6).map(el => ({
        tag: el.tagName, id: el.id, className: typeof el.className === 'string' ? el.className : ''
      }));
      const wide = [...document.querySelectorAll('body *')].map(el => {
        const r = el.getBoundingClientRect();
        return {tag:el.tagName,id:el.id,className:typeof el.className === 'string' ? el.className : '',
          left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)};
      }).filter(x => x.width && (x.left < -2 || x.right > window.innerWidth + 2)).sort((a,b)=>b.right-a.right).slice(0,12);
      return {innerWidth:window.innerWidth,clientWidth:document.documentElement.clientWidth,
        documentWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,
        scrollX:window.scrollX,filterRect:{left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom},hit,wide};
    });
    console.log('ORVANIA_MOBILE_LAYOUT ' + JSON.stringify(mobileLayout));
    expect(mobileLayout.documentWidth).toBeLessThanOrEqual(mobileLayout.innerWidth);
    expect(mobileLayout.filterRect.left).toBeGreaterThanOrEqual(0);
    expect(mobileLayout.filterRect.right).toBeLessThanOrEqual(mobileLayout.innerWidth);
    expect(mobileLayout.hit[0]?.tag).toBe('BUTTON');
    await fictionFilter.click();
    await expect(page.locator('#bookGrid .book-card:visible')).toHaveCount(2);
    await expect(page.locator('[data-filter="fiction"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('mobile navigation exposes and closes its expanded state', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPublicHomepage(page);
    const menu = page.locator('#menuBtn');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#navLinks')).toHaveClass(/open/);
    await page.locator('#navLinks a[href="#books"]').click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#navLinks')).not.toHaveClass(/open/);
  });

  test('local page links work', async ({ page, baseURL }) => {
    await openPublicHomepage(page);
    const links = await page.locator('a[href]').evaluateAll(nodes =>
      nodes.map(a => a.getAttribute('href')).filter(h =>
        h && !h.startsWith('#') && !h.startsWith('mailto:') &&
        !h.startsWith('tel:') && !h.startsWith('http')
      )
    );
    expect(links.length).toBeGreaterThan(0);
    for (const href of [...new Set(links)]) {
      const relativeHref = href.replace(/^[/]+/, '');
      const response = await page.request.get(new URL(relativeHref, baseURL).toString());
      expect(response.ok(), 'Broken local link: ' + href + ' (HTTP ' + response.status() + ')').toBeTruthy();
    }
  });

  test('publishing services page loads and explains the commercial terms', async ({ page }) => {
    const response = await page.goto('publishing-services.html');
    expect(response, 'Publishing services navigation returned no HTTP response').toBeTruthy();
    expect(response.status(), 'Publishing services HTTP status: ' + response.status()).toBeLessThan(400);
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('#routes')).toContainText('Traditional publishing consideration');
    await expect(page.locator('.pricing-panel')).toContainText('written quotation');
    await expect(page.locator('#faq')).toContainText('cannot be guaranteed');
  });

  test('author enquiry submits through the function and records consent', async ({ page }) => {
    await openPublicHomepage(page);
    await page.locator('#authorName').fill('Test Author');
    await page.locator('#authorEmail').fill('author@example.com');
    await page.locator('#bookTitle').fill('A Test Book');
    await page.locator('#enquiryType').selectOption('self_publishing');
    await page.locator('#bookNote').fill('A short project summary.');
    await page.locator('[name="privacyConsent"]').check();
    await page.locator('#submissionForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#enquiryStatus')).toContainText('enquiry has been received');
    const calls = await page.evaluate(() => window.__ORVANIA_ENQUIRY_CALLS__);
    expect(calls).toHaveLength(1);
    expect(calls[0].name).toBe('submit-author-enquiry');
    expect(calls[0].body).toMatchObject({
      name: 'Test Author',
      email: 'author@example.com',
      bookTitle: 'A Test Book',
      type: 'self_publishing',
      privacyConsent: true,
      privacyNoticeVersion: '2026-12-18-v1'
    });
  });

  test('author enquiry cannot submit without privacy consent', async ({ page }) => {
    await openPublicHomepage(page);
    await page.locator('#authorName').fill('Test Author');
    await page.locator('#authorEmail').fill('author@example.com');
    await page.locator('#bookTitle').fill('A Test Book');
    await page.locator('#submissionForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('[name="privacyConsent"]')).not.toBeChecked();
    const calls = await page.evaluate(() => window.__ORVANIA_ENQUIRY_CALLS__);
    expect(calls).toHaveLength(0);
  });

  test('signed-out visitor sees admin login, not dashboard', async ({ page }) => {
    await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: MOCK_SIGNED_OUT_SUPABASE })
    );
    const response = await page.goto('admin.html');
    expect(response, 'Admin page navigation returned no HTTP response').toBeTruthy();
    expect(response.status(), 'Admin page HTTP status: ' + response.status()).toBeLessThan(400);
    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#appPanel')).toBeHidden();
  });

  test('homepage explains publishing choices, scope and transparent expectations', async ({ page }) => {
    await openPublicHomepage(page);
    const clarity = page.locator('.clarity-section');
    await expect(clarity.getByRole('heading', { name: 'A thoughtful process. Clear decisions.' })).toBeVisible();
    await expect(clarity.locator('.clarity-card')).toHaveCount(3);
    await expect(clarity).toContainText('author-funded services');
    await expect(clarity).toContainText('written quotation');
    await expect(clarity).toContainText('Sales and rankings are never guaranteed.');
    await page.locator('#langBtn').dispatchEvent('click');
    await expect(clarity.getByRole('heading', { name: 'विचारपूर्ण प्रक्रिया। स्पष्ट निर्णय।' })).toBeVisible();
  });


  test('homepage exposes prominent author access, package pathways and why-choose-us content', async ({ page }) => {
    await openPublicHomepage(page);
    await expect(page.locator('.nav-actions a[href="author-account.html"]')).toContainText('Log in');
    await expect(page.locator('.nav-actions a[href="author-account.html#signup"]')).toContainText('Sign up');
    await expect(page.locator('#home-packages .home-package-card')).toHaveCount(3);
    await expect(page.locator('#home-packages')).toContainText('Book Ready');
    await expect(page.locator('#home-packages')).toContainText('Author Complete');
    await expect(page.locator('#home-packages')).toContainText('Author Signature');
    await expect(page.locator('#why-orvania')).toContainText('Written scope before payment');
    await expect(page.locator('#why-orvania')).toContainText('No guaranteed sales claims');
  });

  test('configured author sign-up validates consent and sends author-only metadata', async ({ page }) => {
    await openConfiguredAuthorAccount(page);
    await expect(page.locator('#signupButton')).toBeEnabled();
    await page.locator('#fullName').fill('Mock Author');
    await page.locator('#signupEmail').fill('mock.author@example.com');
    await page.locator('#signupPassword').fill('A-secure-test-passphrase');
    await page.locator('#confirmPassword').fill('A-secure-test-passphrase');
    await page.locator('#privacyConsent').check();
    await page.locator('#signupForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#signupStatus')).toContainText('verify your email');
    const calls = await page.evaluate(() => window.__ORVANIA_AUTH_CALLS__);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      method: 'signUp',
      email: 'mock.author@example.com',
      passwordLength: 24,
      options: {
        data: { full_name: 'Mock Author', account_type: 'author' }
      }
    });
    expect(calls[0].options.emailRedirectTo).toContain('/author-dashboard.html');
  });

  test('configured author login returns a generic error without exposing provider details', async ({ page }) => {
    await openConfiguredAuthorAccount(page);
    await page.locator('#loginEmail').fill('mock.author@example.com');
    await page.locator('#loginPassword').fill('incorrect-test-password');
    await page.locator('#loginForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#loginStatus')).toContainText('We could not complete that request');
    await expect(page.locator('#loginStatus')).not.toContainText('Invalid login credentials');
    const calls = await page.evaluate(() => window.__ORVANIA_AUTH_CALLS__);
    expect(calls).toEqual([{ method: 'signInWithPassword', email: 'mock.author@example.com' }]);
  });

  test('author password recovery uses a generic response and a same-site redirect', async ({ page }) => {
    await openConfiguredAuthorAccount(page);
    await page.locator('#loginEmail').fill('mock.author@example.com');
    await page.locator('#forgotForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#loginStatus')).toContainText('If an account exists for this address');
    const calls = await page.evaluate(() => window.__ORVANIA_AUTH_CALLS__);
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('resetPasswordForEmail');
    expect(calls[0].email).toBe('mock.author@example.com');
    expect(calls[0].options.redirectTo).toContain('/author-account.html');
  });

  test('author recovery form enforces matching strong passwords before updating', async ({ page }) => {
    await openConfiguredAuthorAccount(page);
    await page.evaluate(() => window.__ORVANIA_AUTH_STATE_CALLBACK__?.('PASSWORD_RECOVERY', null));
    await expect(page.locator('#recoveryPanel')).toBeVisible();
    await page.locator('#newPassword').fill('short');
    await page.locator('#newPasswordConfirm').fill('different');
    await page.locator('#recoveryForm').evaluate(form => form.requestSubmit());
    expect(await page.locator('#newPassword').evaluate(input => input.validity.tooShort)).toBe(true);
    expect(await page.evaluate(() => window.__ORVANIA_AUTH_CALLS__)).toHaveLength(0);

    await page.locator('#newPassword').fill('A-valid-but-different-passphrase');
    await page.locator('#newPasswordConfirm').fill('Another-valid-password-phrase');
    await page.locator('#recoveryForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#recoveryStatus')).toContainText('Use at least 12 characters');
    expect(await page.evaluate(() => window.__ORVANIA_AUTH_CALLS__)).toHaveLength(0);

    await page.locator('#newPassword').fill('A-new-secure-test-passphrase');
    await page.locator('#newPasswordConfirm').fill('A-new-secure-test-passphrase');
    await page.locator('#recoveryForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#recoveryStatus')).toContainText('Password updated');
    const calls = await page.evaluate(() => window.__ORVANIA_AUTH_CALLS__);
    expect(calls).toEqual([{ method: 'updateUser', passwordLength: 28 }]);
    await expect(page.locator('#recoveryPanel')).toBeHidden();
  });

  test('author account preview is clearly inactive and does not collect credentials', async ({ page }) => {
    const response = await page.goto('author-account.html');
    expect(response).toBeTruthy();
    expect(response.status()).toBeLessThan(400);
    await expect(page.locator('.notice')).toContainText('test preparation');
    await expect(page.getByRole('button', { name: 'Log in — coming soon' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Create account — coming soon' })).toBeDisabled();
    await expect(page.locator('#loginEmail')).toBeDisabled();
    await expect(page.locator('#signupPassword')).toBeDisabled();
    await expect(page.locator('#privacyConsent')).toBeDisabled();
  });

  test('author dashboard blocks access while disposable auth is disabled', async ({ page }) => {
    await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.supabase = {};' })
    );
    const response = await page.goto('author-dashboard.html');
    expect(response).toBeTruthy();
    expect(response.status()).toBeLessThan(400);
    await expect(page.locator('#blockedPanel')).toBeVisible();
    await expect(page.locator('#blockedMessage')).toContainText('isolated author authentication test environment is not enabled');
    await expect(page.locator('#dashboard')).toBeHidden();
  });

  test('active author can upload a private PDF manuscript into their own storage path', async ({ page }) => {
    await openAuthorWorkspace(page);
    await expect(page.locator('#dashboard')).toBeVisible();
    await page.locator('#manuscriptFile').setInputFiles({
      name: 'My First Manuscript.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7 mock manuscript')
    });
    await page.locator('#manuscriptUploadForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#manuscriptStatus')).toContainText('uploaded to private quarantine');
    await expect(page.locator('#manuscriptList')).toContainText('My First Manuscript.pdf');
    const calls = await page.evaluate(() => window.__ORVANIA_STORAGE_CALLS__);
    const upload = calls.find(call => call.method === 'upload');
    expect(upload).toMatchObject({
      bucket: 'author-manuscripts',
      type: 'application/pdf',
      size: Buffer.byteLength('%PDF-1.7 mock manuscript')
    });
    expect(upload.path).toMatch(/^11111111-1111-4111-8111-111111111111\/[a-f0-9-]{36}-My-First-Manuscript\.pdf$/);
  });

  test('author can download and delete only a file in their private workspace', async ({ page }) => {
    await openAuthorWorkspace(page);
    await page.locator('#manuscriptFile').setInputFiles({
      name: 'Private Draft.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7 private draft')
    });
    await page.locator('#manuscriptUploadForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#manuscriptList')).toContainText('Private Draft.pdf');
    await page.getByRole('button', { name: 'Download' }).click();
    await expect(page.locator('#manuscriptStatus')).toContainText('download has started');
    page.on('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(page.locator('#manuscriptStatus')).toContainText('Manuscript deleted');
    await expect(page.locator('#manuscriptList')).toContainText('No manuscripts uploaded yet');
    const calls = await page.evaluate(() => window.__ORVANIA_STORAGE_CALLS__);
    expect(calls.some(call => call.method === 'download' && call.path.startsWith('11111111-1111-4111-8111-111111111111/'))).toBe(true);
    expect(calls.some(call => call.method === 'remove' && call.paths[0].startsWith('11111111-1111-4111-8111-111111111111/'))).toBe(true);
  });

  test('author sees read-only project milestones and progress summary', async ({ page }) => {
    await openAuthorWorkspace(page);
    await expect(page.locator('#milestoneList')).toContainText('Mock Author Book');
    await expect(page.locator('#milestoneList')).toContainText('1 of 2 milestones completed');
    await expect(page.locator('#milestoneList')).toContainText('Editing and development');
    await expect(page.locator('#milestoneList')).toContainText('in progress');
    await expect(page.locator('#milestoneList button, #milestoneList select')).toHaveCount(0);
  });

  test('author manuscript upload rejects unsupported file types before Storage access', async ({ page }) => {
    await openAuthorWorkspace(page);
    await page.locator('#manuscriptFile').setInputFiles({
      name: 'unsafe.exe',
      mimeType: 'application/x-msdownload',
      buffer: Buffer.from('not a manuscript')
    });
    await page.locator('#manuscriptUploadForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#manuscriptStatus')).toContainText('This file type is not supported');
    const calls = await page.evaluate(() => window.__ORVANIA_STORAGE_CALLS__);
    expect(calls.some(call => call.method === 'upload')).toBe(false);
  });

  test('author manuscript upload enforces the 25 MB size limit', async ({ page }) => {
    await openAuthorWorkspace(page);
    await page.locator('#manuscriptFile').setInputFiles({
      name: 'oversized.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(25 * 1024 * 1024 + 1)
    });
    await page.locator('#manuscriptUploadForm').evaluate(form => form.requestSubmit());
    await expect(page.locator('#manuscriptStatus')).toContainText('no larger than 25 MB');
    const calls = await page.evaluate(() => window.__ORVANIA_STORAGE_CALLS__);
    expect(calls.some(call => call.method === 'upload')).toBe(false);
  });

  test('public sitemap contains only canonical discoverable pages', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get(new URL('sitemap.xml', page.url()).toString());
    expect(response.status()).toBe(200);
    const xml = await response.text();
    expect(xml).toContain('https://orvaniaglobal.com/');
    expect(xml).toContain('https://orvaniaglobal.com/publishing-services.html');
    expect(xml).not.toContain('author-dashboard.html');
    expect(xml).not.toContain('author-account.html');
    expect(xml).not.toContain('admin.html');
    expect(xml).not.toContain('privacy.html');
    expect(xml).not.toContain('reader-bookshop-library.html');
    expect(xml).not.toContain('help-support-center.html');
  });

  test('robots policy keeps private and draft pages out of search indexing', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get(new URL('robots.txt', page.url()).toString());
    expect(response.status()).toBe(200);
    const robots = await response.text();
    expect(robots).toContain('Disallow: /admin.html');
    expect(robots).toContain('Disallow: /author-account.html');
    expect(robots).toContain('Disallow: /author-dashboard.html');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('User-agent: OAI-SearchBot');
    expect(robots).toContain('User-agent: GPTBot');
    expect(robots).toContain('Sitemap: https://orvaniaglobal.com/sitemap.xml');
    expect(robots).not.toContain('Disallow: /privacy.html');
    await page.goto('privacy.html');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
  });

  test('branded 404 page offers clear return paths', async ({ page }) => {
    const response = await page.goto('404.html');
    expect(response).toBeTruthy();
    expect(response.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /This page seems to have turned a page/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('link', { name: 'Publishing services' })).toHaveAttribute('href', '/publishing-services.html');
  });

  test('publishing packages show three distinct service pathways', async ({ page }) => {
    await page.goto('publishing-services.html#packages');
    await expect(page.locator('#packages .package-card')).toHaveCount(3);
    await expect(page.locator('#packages')).toContainText('Book Ready');
    await expect(page.locator('#packages')).toContainText('Author Complete');
    await expect(page.locator('#packages')).toContainText('Author Signature');
    await expect(page.locator('#packages')).toContainText('Custom quotation');
  });


  test('homepage provides canonical social metadata and publisher Organization schema', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://orvaniaglobal.com/');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /ORVANIA PUBLISHING/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /orvania-logo\.svg/);
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
    expect(schema).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'ORVANIA PUBLISHING',
      url: 'https://orvaniaglobal.com/'
    });
  });

  test('publishing services page exposes canonical social metadata and publisher identity', async ({ page }) => {
    await page.goto('publishing-services.html');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://orvaniaglobal.com/publishing-services.html');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://orvaniaglobal.com/publishing-services.html');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /orvania-logo\.svg/);
    const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schemas.length).toBeGreaterThan(0);
    expect(JSON.parse(schemas[0])).toMatchObject({ '@type': 'Organization', name: 'ORVANIA PUBLISHING' });
  });

  test('AI discovery guide contains only public canonical destinations', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get(new URL('llms.txt', page.url()).toString());
    expect(response.status()).toBe(200);
    const guide = await response.text();
    expect(guide).toContain('# ORVANIA PUBLISHING');
    expect(guide).toContain('https://orvaniaglobal.com/');
    expect(guide).toContain('https://orvaniaglobal.com/publishing-services.html');
    expect(guide).not.toContain('author-dashboard.html');
    expect(guide).not.toContain('admin.html');
  });

  test('tablet navigation uses the accessible menu without horizontal overflow', async ({ page }) => {
    for (const width of [768, 980]) {
      await page.setViewportSize({ width, height: 1024 });
      await openPublicHomepage(page);
      const menu = page.locator('#menuBtn');
      const nav = page.locator('#navLinks');
      await expect(menu).toBeVisible();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(documentWidth, 'Horizontal overflow at tablet width ' + width).toBeLessThanOrEqual(width);
      await menu.click();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await expect(nav).toBeVisible();
      await nav.locator('a[href="#books"]').click();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
    }
  });

});
