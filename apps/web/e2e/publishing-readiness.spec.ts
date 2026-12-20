import { expect, test } from "@playwright/test";

test("publishing readiness score updates as checklist items are completed", async ({ page }) => {
  await page.goto("/author/readiness");
  await expect(page.getByRole("heading", { name: /Publishing readiness/i })).toBeVisible();
  await expect(page.getByTestId("readiness-score")).toHaveText("0/100");
  await page.getByLabel("The manuscript has a clear beginning, middle and ending.").check();
  await expect(page.getByTestId("readiness-score")).toHaveText("5/100");
  await expect(page.getByRole("progressbar", { name: "Publishing readiness" })).toHaveAttribute("aria-valuenow", "5");
});

test("readiness report can be exported without account sign-in", async ({ page }) => {
  await page.goto("/author/readiness");
  await page.getByLabel("Book title (optional)").fill("A Test Book");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export report (JSON)" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orvania-publishing-readiness-report.json");
});
