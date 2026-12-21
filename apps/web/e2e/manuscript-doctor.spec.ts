import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("manuscript doctor reports word count, chapter headings and repeated words", async ({ page }) => {
  await page.goto("/author/manuscript-doctor");
  await expect(page.getByRole("heading", { name: /A clearer view of your manuscript/i })).toBeVisible();
  await page.getByLabel("Paste manuscript text").fill(
    "Chapter 1: The Beginning\n\nThe story begins. The story begins. " +
    "A thoughtful writer reviews every sentence and checks whether the chapter is clear, engaging, consistent, and ready for another careful revision."
  );
  await expect(page.getByTestId("manuscript-word-count")).not.toHaveText("0");
  await expect(page.getByTestId("chapter-heading-count")).toHaveText("1");
  await expect(page.getByText(/story · 2 occurrences/i)).toBeVisible();
});

test("manuscript doctor exports aggregate diagnostics without any manuscript vocabulary", async ({ page }) => {
  await page.goto("/author/manuscript-doctor");
  await page.getByLabel("Paste manuscript text").fill(
    "Chapter 1\\n\\nsecretword secretword. This sentence contains many words and continues with additional phrases so that the total length goes beyond the recommended reading threshold for a single sentence and should be considered for a careful split."
  );
  await expect(page.getByText("Long sentences", { exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export analysis summary" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orvania-manuscript-analysis.json");
  const report = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(report.analysis.repeatedWordCount).toBeGreaterThan(0);
  expect(report.analysis).not.toHaveProperty("repeatedWords");
  expect(JSON.stringify(report)).not.toContain("secretword");
});