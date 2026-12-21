import { expect, test } from "@playwright/test";

test("Paid Services explains author and reader offerings without pretending checkout is live", async ({ page }) => {
  await page.goto("/services");

  await expect(page.getByRole("heading", { name: "Services for authors and readers" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Author services" })).toBeVisible();
  await expect(page.getByText("Manuscript review", { exact: true })).toBeVisible();
  await expect(page.getByText("Book cover & interior design", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "For readers" }).click();
  await expect(page.getByRole("region", { name: "Reader services" })).toBeVisible();
  await expect(page.getByText("Paid book editions", { exact: true })).toBeVisible();
  await expect(page.getByText("No paid editions are available to purchase in this preview yet.", { exact: true })).toBeVisible();
  await expect(page.locator(".paid-services-action p")).toContainText("No payment is collected.");
});

test("Paid Services links authors to the publishing brief and readers to the bookstore", async ({ page }) => {
  await page.goto("/services");
  await page.getByRole("link", { name: /Start a publishing enquiry/i }).click();
  await expect(page).toHaveURL(/\/packages$/);

  await page.goto("/services");
  await page.getByRole("button", { name: "For readers" }).click();
  await page.getByRole("link", { name: /Browse the bookstore/i }).click();
  await expect(page).toHaveURL(/\/bookstore$/);
});
