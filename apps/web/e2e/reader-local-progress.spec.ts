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
  await page.getByRole("button", { name: "Previous chapter" }).click();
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
