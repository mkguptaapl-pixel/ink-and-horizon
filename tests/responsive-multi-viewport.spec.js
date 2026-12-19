const { test, expect } = require('@playwright/test');

const MOCK_PUBLIC_SUPABASE = `window.supabase = {
  createClient() {
    return {
      from() {
        return {
          select() { return this; },
          order() { return this; },
          then(resolve, reject) {
            return Promise.resolve({ data: [], error: null }).then(resolve, reject);
          }
        };
      },
      functions: { invoke: async () => ({ data: { ok: true }, error: null }) }
    };
  }
};`;

const VIEWPORTS = [
  { width: 320, height: 740, label: 'small handset' },
  { width: 360, height: 800, label: 'compact handset' },
  { width: 375, height: 812, label: 'iPhone-sized handset' },
  { width: 390, height: 844, label: 'standard handset' },
  { width: 414, height: 896, label: 'large handset' },
  { width: 540, height: 900, label: 'wide handset' },
  { width: 700, height: 960, label: 'small tablet portrait' },
  { width: 760, height: 1024, label: 'tablet breakpoint edge' },
  { width: 768, height: 1024, label: 'tablet portrait' },
  { width: 980, height: 1024, label: 'tablet navigation breakpoint' },
  { width: 1024, height: 768, label: 'small laptop' },
  { width: 1280, height: 800, label: 'desktop' },
  { width: 1440, height: 900, label: 'large desktop' },
  { width: 1920, height: 1080, label: 'wide desktop' }
];

async function openIsolatedHomepage(page) {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: MOCK_PUBLIC_SUPABASE
    })
  );
  await page.goto('./');
}

for (const viewport of VIEWPORTS) {
  test(`homepage remains usable at ${viewport.width}px (${viewport.label})`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await openIsolatedHomepage(page);

    await expect(page.locator('#home')).toBeVisible();
    await expect(page.locator('#books')).toBeAttached();
    await expect(page.locator('#submissionForm')).toBeAttached();

    const overflowReport = await page.evaluate(() => {
      const offenders = [...document.querySelectorAll('body *')]
        .map(element => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            element: element.tagName.toLowerCase(),
            id: element.id,
            className: typeof element.className === 'string' ? element.className : '',
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            position: style.position,
            overflow: style.overflow,
            text: (element.innerText || '').trim().slice(0, 70)
          };
        })
        .filter(item => item.width > 0 && item.right > innerWidth + 1)
        .sort((a, b) => b.right - a.right)
        .slice(0, 12);
      return { documentWidth: document.documentElement.scrollWidth, offenders };
    });
    expect(
      overflowReport.documentWidth,
      `Unexpected horizontal document overflow at ${viewport.width}px: ${JSON.stringify(overflowReport)}`
    ).toBeLessThanOrEqual(viewport.width);

    const menu = page.locator('#menuBtn');
    const nav = page.locator('#navLinks');
    if (viewport.width <= 1100) {
      await expect(menu).toBeVisible();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await menu.click();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await expect(nav).toBeVisible();
      await nav.locator('a[href="#books"]').click();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
    } else {
      await expect(menu).toBeHidden();
      await expect(nav).toBeVisible();
    }

    await expect(page.locator('#bookSearch')).toBeVisible();
    await expect(page.locator('#authorName')).toBeAttached();
  });
}
