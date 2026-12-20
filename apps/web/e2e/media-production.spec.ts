import { expect, test } from "@playwright/test";

test("author media production desk builds and exports an honest local production plan", async ({ page }) => {
  await page.goto("/author/media");
  await expect(page.getByRole("heading", { name: /Bring your story/i })).toBeVisible();
  await expect(page.getByText("PLANNING ONLY")).toBeVisible();
  await page.getByLabel("Book / project title").fill("The Quiet Archive");
  await page.getByLabel("Edition format").selectOption("video-book");
  await page.getByLabel("Primary language").selectOption("Hindi");
  await page.getByLabel("Creative direction / production notes").fill("Illustrated motion-comic adaptation.");
  const firstTask = page.getByLabel("Confirm final manuscript and chapter order");
  await firstTask.check();
  await expect(page.getByText("1 / 7 complete")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export production plan/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orvania-media-production-plan.json");
  const path = await download.path();
  expect(path).toBeTruthy();
  const fs = await import("node:fs/promises");
  const plan = JSON.parse(await fs.readFile(path!, "utf8"));
  expect(plan.projectTitle).toBe("The Quiet Archive");
  expect(plan.format).toBe("video-book");
  expect(plan.language).toBe("Hindi");
  expect(plan.status).toBe("planning-only");
  expect(plan.checklist.find((item: { task: string }) => item.task === "Confirm final manuscript and chapter order").complete).toBe(true);
  expect(plan.disclosure).toContain("No media has been uploaded");
});

test("author workspace exposes the media production desk", async ({ page }) => {
  await page.goto("/author");
  await expect(page.getByRole("link", { name: /Open Media Production Desk/i })).toHaveAttribute("href", "/author/media");
});
