import { expect, test } from "@playwright/test";

test("Mood Discovery offers clear mood choices and a published story result", async ({ page }) => {
  await page.goto("/mood-discovery.html");
  await expect(page.getByRole("heading", { name: /Find a story for the way you feel/i })).toBeVisible();
  await expect(page.getByRole("group", { name: "Choose your mood" })).toBeVisible();
  await page.getByRole("button", { name: "Thoughtful" }).click();
  await expect(page.getByRole("region", { name: "Story matches" })).toContainText("The Salt Pan Letters");
  await expect(page.getByRole("region", { name: "Story matches" })).not.toContainText("The Geography of Unanswered Letters");
});

test("Mood Discovery explains when no published match exists instead of inventing titles", async ({ page }) => {
  await page.goto("/mood-discovery.html");
  await page.getByRole("button", { name: "Light-hearted" }).click();
  await expect(page.getByRole("region", { name: "Story matches" })).toContainText("No published title matches this mood yet");
});

test("Mood Discovery works on a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/mood-discovery.html");
  await page.getByRole("button", { name: "Thoughtful" }).click();
  await expect(page.getByRole("region", { name: "Story matches" })).toBeVisible();
});
