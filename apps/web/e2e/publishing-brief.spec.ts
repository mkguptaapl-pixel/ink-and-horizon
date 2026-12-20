import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("publishing brief validates required details before downloading", async ({ page }) => {
  await page.goto("/packages");
  await expect(page.getByRole("heading", { name: /Prepare your publishing brief/i })).toBeVisible();

  await page.getByRole("button", { name: /Download publishing brief/i }).click();
  await expect(page.getByTestId("brief-validation")).toContainText("Add your book title");

  await page.getByLabel("Book title").fill("The Quiet Horizon");
  await page.getByRole("button", { name: /Download publishing brief/i }).click();
  await expect(page.getByTestId("brief-validation")).toContainText("Add your author name");

  await page.getByLabel("Author name").fill("A Test Author");
  await page.getByRole("button", { name: /Download publishing brief/i }).click();
  await expect(page.getByTestId("brief-validation")).toContainText("Choose at least one service");
});

test("publishing brief exports the selected project details as a local not-submitted file", async ({ page }) => {
  await page.goto("/packages");
  await page.getByLabel("Book title").fill("The Quiet Horizon");
  await page.getByLabel("Author name").fill("A Test Author");
  await page.getByLabel("Book format").selectOption("multi-format");
  await page.getByLabel("Cover design").check();
  await page.getByLabel("Audiobook planning").check();
  await page.getByLabel("Preferred timeline").selectOption("1-to-3-months");
  await page.getByLabel("Project notes (optional)").fill("A literary fiction project for testing.");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download publishing brief/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orvania-publishing-brief-the-quiet-horizon.json");

  const brief = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(brief.format).toBe("orvania-publishing-enquiry-brief");
  expect(brief.schemaVersion).toBe("1.0");
  expect(brief.submissionStatus).toBe("not-submitted");
  expect(brief.project).toMatchObject({
    title: "The Quiet Horizon",
    author: "A Test Author",
    requestedFormat: "multi-format",
    services: ["cover-design", "audiobook"],
    preferredTimeline: "1-to-3-months",
    notes: "A literary fiction project for testing."
  });
  await expect(page.getByTestId("brief-validation")).toContainText("It has not been submitted or sent");
});
