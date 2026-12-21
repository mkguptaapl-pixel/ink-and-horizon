import { expect, test } from "@playwright/test";

test("Agent Office shows the management teams and honest operational states", async ({ page }) => {
  await page.goto("/office");
  await expect(page.getByRole("heading", { name: /Agent Office/i })).toBeVisible();
  await expect(page.getByText("Human approval required", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Publishing Operations" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quality & Release" })).toBeVisible();
  await expect(page.getByText("No agents are running live in this preview.", { exact: true })).toBeVisible();
});

test("Agent Office links to the actual author tools and release review", async ({ page }) => {
  await page.goto("/office");
  await expect(page.getByRole("link", { name: /Manuscript Doctor/i })).toHaveAttribute("href", "/author/manuscript-doctor");
  await expect(page.getByRole("link", { name: /Publishing readiness/i })).toHaveAttribute("href", "/author/readiness");
  await expect(page.getByRole("link", { name: /Author workspace/i })).toHaveAttribute("href", "/author");
});
