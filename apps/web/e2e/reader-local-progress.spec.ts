import { expect, test } from "@playwright/test";

test("sample reader restores chapter progress and bookmarks in this browser", async ({ page }) => {
  await page.goto("/reader/sample-preview");
  await page.getByRole("button", { name: "Next chapter" }).click();
  await expect(page.getByRole("heading", { name: "The Map Room" })).toBeVisible();
  await page.getByRole("button", { name: "Bookmark this chapter" }).click();
  await expect(page.getByRole("button", { name: "Remove bookmark" })).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(page.getByRole("heading", { name: "The Map Room" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove bookmark" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Chapter 2 of 3")).toBeVisible();
});

test("sample reader keeps bookmarks separate for each chapter", async ({ page }) => {
  await page.goto("/reader/sample-preview");
  await page.getByRole("button", { name: "Bookmark this chapter" }).click();
  await page.getByRole("button", { name: "Next chapter" }).click();
  await expect(page.getByRole("button", { name: "Bookmark this chapter" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Bookmark this chapter" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "The Map Room" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove bookmark" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "← Previous" }).click();
  await expect(page.getByRole("heading", { name: "The Letter Without a Name" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove bookmark" })).toHaveAttribute("aria-pressed", "true");
});

test("sample reader remembers the reader's text size in this browser", async ({ page }) => {
  await page.goto("/reader/sample-preview");
  await page.getByRole("button", { name: "Increase text size" }).click();
  await expect(page.getByTestId("reader-content")).toHaveCSS("font-size", "20px");
  await page.reload();
  await expect(page.getByTestId("reader-content")).toHaveCSS("font-size", "20px");
});

test("sample reader fits mobile and desktop viewports without horizontal scrolling", async ({ page }) => {
  await page.goto("/reader/sample-preview");
  await expect(page.getByText("SAMPLE EDITION · PREVIEW ONLY")).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewportWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    readerWidth: document.querySelector(".ebook-reader")?.getBoundingClientRect().width ?? 0,
  }));

  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.readerWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  await expect(page.getByRole("button", { name: "Increase text size" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Bookmark this chapter|Remove bookmark/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Chapter navigation" })).toBeVisible();
});
