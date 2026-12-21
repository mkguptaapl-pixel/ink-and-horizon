import { expect, test } from "@playwright/test";

test("reader library distinguishes sample, unavailable audio and unavailable video", async ({ page }) => {
  await page.goto("/reader");
  await expect(page.getByRole("heading", { name: /Your ORVANIA library/i })).toBeVisible();
  await expect(page.getByText("Sample preview available")).toBeVisible();
  await expect(page.getByText("No released eBook editions")).toBeVisible();
  await expect(page.getByText("Audio playback and narration are not connected")).toBeVisible();
  await expect(page.getByText("Video rendering and streaming are not connected")).toBeVisible();
  await expect(page.getByText("Not yet available").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Try the sample reader/i })).toHaveAttribute("href", "/reader/sample-preview");
});

test("sample reader remains explicitly labelled as a preview", async ({ page }) => {
  await page.goto("/reader/sample-preview");
  await expect(page.getByText("SAMPLE EDITION · PREVIEW ONLY")).toBeVisible();
  await expect(page.locator(".ebook-disclaimer")).toContainText("not a purchased or licensed edition");
});

test("reader does not expose arbitrary book IDs as released editions", async ({ page }) => {
  await page.goto("/reader/not-a-released-book");
  await expect(page.getByRole("heading", { name: /This page is still unwritten/i })).toBeVisible();
});

test("reader library remains usable without horizontal overflow on desktop and mobile", async ({ page }) => {
  await page.goto("/reader");
  await expect(page.getByRole("heading", { name: /Your ORVANIA library/i })).toBeVisible();

  const layout = await page.evaluate(() => ({
    viewportWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    formatColumns: getComputedStyle(document.querySelector(".reader-formats")!).gridTemplateColumns,
    libraryColumns: getComputedStyle(document.querySelector(".reader-library-panel")!).gridTemplateColumns,
  }));

  expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth);
  if (layout.viewportWidth <= 850) {
    expect(layout.formatColumns.trim().split(/\\s+/)).toHaveLength(1);
    expect(layout.libraryColumns.trim().split(/\\s+/)).toHaveLength(1);
  } else {
    expect(layout.formatColumns.trim().split(/\\s+/)).toHaveLength(3);
  }
});
