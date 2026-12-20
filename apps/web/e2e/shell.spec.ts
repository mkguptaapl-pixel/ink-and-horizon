import { expect, test } from "@playwright/test";

test("public platform shell exposes the ORVANIA brand and primary journeys", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/ORVANIA/);
  await expect(page.getByRole("heading", { name: /Stories beyond pages/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Primary/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Discover books/i })).toHaveAttribute("href", "/bookstore");
  await expect(page.getByRole("link", { name: /For authors/i })).toHaveAttribute("href", "/author");
});

test("all planned product areas resolve to a meaningful route page", async ({ page }) => {
  const routes = ["/bookstore", "/media", "/moodverse", "/3d-world", "/packages", "/academy", "/auth", "/author", "/reader", "/checkout", "/admin"];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("main")).toContainText(/ORVANIA|publishing|reader|author|book/i);
  }
});

test("mobile layout keeps navigation and content within the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: /Primary/i })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
