import { expect, test } from "@playwright/test";

test("book cost simulator calculates contribution and break-even", async ({ page }) => {
  await page.goto("/author/costs");
  await expect(page.getByRole("heading", { name: /Know your book’s numbers/i })).toBeVisible();
  await page.getByLabel("Editing and proofreading").fill("1000");
  await page.getByLabel("Cover design").fill("1000");
  await page.getByLabel("Production / delivery cost per sale").fill("50");
  await page.getByLabel("Planned selling price").fill("300");
  await page.getByLabel("Distribution fee assumption").fill("30");
  await page.getByLabel("Planned number of sales").fill("20");
  await expect(page.getByTestId("fixed-cost")).toHaveText("₹2,000");
  await expect(page.getByTestId("net-per-sale")).toHaveText("₹160");
  await expect(page.getByTestId("break-even")).toHaveText("13");
  await expect(page.getByTestId("projected-result")).toHaveText("₹1,200");
});

test("book cost scenario can be exported", async ({ page }) => {
  await page.goto("/author/costs");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export scenario (JSON)" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orvania-book-cost-scenario.json");
});
