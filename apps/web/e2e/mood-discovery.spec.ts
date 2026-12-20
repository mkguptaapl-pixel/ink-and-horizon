import { expect, test } from "@playwright/test";

test("mood discovery offers selectable moods and truthfully reports the empty verified catalogue", async ({ page }) => {
  await page.goto("/moodverse");
  await expect(page.getByRole("heading", { name: /Choose a mood/i })).toBeVisible();
  const mystery = page.getByRole("button", { name: /Mystery & momentum/i });
  await mystery.click();
  await expect(mystery).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("mood-selection")).toContainText("Mystery & momentum");
  await expect(page.getByTestId("mood-selection")).toContainText("There are no verified ORVANIA editions available yet");
  await expect(page.getByRole("link", { name: /View verified catalogue/i })).toHaveAttribute("href", "/bookstore");
});

test("site navigation exposes the mood-led discovery journey", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: /Primary/i }).getByRole("link", { name: "By mood" })).toHaveAttribute("href", "/moodverse");
  await expect(page.locator(".footer-links").getByRole("link", { name: "By mood" })).toHaveAttribute("href", "/moodverse");
});
