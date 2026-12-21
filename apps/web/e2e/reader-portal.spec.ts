import { expect, test } from "@playwright/test";

test("reader library clearly distinguishes sample preview from unavailable formats", async ({ page }) => {
  await page.goto("/reader");
  await expect(page.getByRole("heading", { name: /Your ORVANIA library/i })).toBeVisible();
  await expect(page.getByText(/No verified editions are currently available/i)).toBeVisible();
  await expect(page.getByText("Sample preview available", { exact: true })).toBeVisible();
  await expect(page.getByText("Not yet available", { exact: true })).toHaveCount(2);
  await expect(page.getByText(/Audio playback and narration are not connected/i)).toBeVisible();
  await expect(page.getByText(/Video rendering and streaming are not connected/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /Try the sample reader/i })).toHaveAttribute("href", "/reader/sample-preview");
});

test("reader sample route opens only the explicitly named sample edition", async ({ page }) => {
  await page.goto("/reader/sample-preview");
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByText(/sample/i).first()).toBeVisible();
});

test("reader does not expose arbitrary book IDs as released editions", async ({ page }) => {
  await page.goto("/reader/not-a-released-book");
  await expect(page.getByRole("heading", { name: /This page is still unwritten/i })).toBeVisible();
});
