import { expect, test } from "@playwright/test";

test("Author Workspace separates published and in-development projects truthfully", async ({ page }) => {
  await page.goto("/author-workspace.html");
  await expect(page.getByRole("heading", { name: /Your writing desk/i })).toBeVisible();
  await expect(page.getByRole("region", { name: "Published work" })).toContainText("The Salt Pan Letters");
  await expect(page.getByRole("region", { name: "In-development projects" })).toContainText("The Geography of Unanswered Letters");
  await expect(page.getByRole("region", { name: "In-development projects" })).toContainText("Not published");
});

test("Author Workspace counts words and characters from pasted manuscript text", async ({ page }) => {
  await page.goto("/author-workspace.html");
  await page.getByLabel("Paste manuscript text").fill("Letters carry stories. Stories carry us.");
  await expect(page.locator("#wordCount")).toHaveText("6");
  await expect(page.locator("#characterCount")).toHaveText("40");
});

test("Author Workspace reads a selected text file locally", async ({ page }) => {
  await page.goto("/author-workspace.html");
  await page.locator("#manuscriptFile").setInputFiles({
    name: "chapter-one.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("A quiet beginning. A brave next step.")
  });
  await expect(page.locator("#wordCount")).toHaveText("7");
  await expect(page.locator("#fileStatus")).toContainText("chapter-one.txt");
});

test("Author Workspace checklist changes persist on this browser", async ({ page }) => {
  await page.goto("/author-workspace.html");
  const checkbox = page.getByRole("checkbox", { name: "Complete structural edit" });
  await checkbox.check();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Complete structural edit" })).toBeChecked();
});

test("Author Workspace is usable on a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/author-workspace.html");
  await expect(page.getByRole("heading", { name: /Your writing desk/i })).toBeVisible();
  await expect(page.getByRole("region", { name: "Manuscript word counter" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Author workspace" })).toHaveAttribute("href", "author-workspace.html");
});


test("Author Workspace exports its checklist as a local JSON backup", async ({ page }) => {
  await page.goto("/author-workspace.html");
  await page.getByRole("checkbox", { name: "Complete structural edit" }).check();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export checklist backup" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/orvania-author-checklist-backup.*\.json/);
  const backupPath = await download.path();
  expect(backupPath).toBeTruthy();
  const backup = JSON.parse(await (await import("node:fs/promises")).readFile(backupPath, "utf8"));
  expect(backup.version).toBe(1);
  expect(backup.checklist.structure).toBe(true);
});

test("Author Workspace restores a valid checklist backup locally", async ({ page }) => {
  await page.goto("/author-workspace.html");
  await page.getByRole("checkbox", { name: "Complete structural edit" }).check();
  await page.getByRole("checkbox", { name: "Complete line and language edit" }).uncheck();
  await page.locator("#checklistBackupFile").setInputFiles({
    name: "author-checklist.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, checklist: { structure: false, line: true } }))
  });
  await expect(page.getByRole("checkbox", { name: "Complete structural edit" })).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Complete line and language edit" })).toBeChecked();
  await expect(page.locator("#backupStatus")).toContainText("restored");
});

test("Author Workspace rejects malformed checklist backups without changing progress", async ({ page }) => {
  await page.goto("/author-workspace.html");
  const structural = page.getByRole("checkbox", { name: "Complete structural edit" });
  await structural.check();
  await page.locator("#checklistBackupFile").setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{not valid json")
  });
  await expect(structural).toBeChecked();
  await expect(page.locator("#backupStatus")).toContainText("could not be restored");
});


test("Author Workspace links the published title to the Reader Portal", async ({ page }) => {
  await page.goto("/author-workspace.html");
  const published = page.getByRole("region", { name: "Published work" });
  await expect(published.getByRole("link", { name: "View in Reader Portal" })).toHaveAttribute("href", "reader-portal.html");
});


test("Author Workspace prepares a draft release packet only after checklist and metadata are complete", async ({ page }) => {
  await page.goto("/author-workspace.html");
  const release = page.getByRole("region", { name: "Release preparation" });
  await expect(release).toContainText("Draft only");
  const exportButton = release.getByRole("button", { name: "Export release plan" });
  await expect(exportButton).toBeDisabled();
  await release.getByLabel("Planned release date").fill("2027-03-15");
  await release.getByLabel("Release format").selectOption("paperback");
  for (const name of [
    "Complete structural edit",
    "Complete line and language edit",
    "Complete proofreading and final proof",
    "Approve front and back cover",
    "Finalise book description and metadata",
    "Approve final files and release plan"
  ]) {
    await page.getByRole("checkbox", { name }).check();
  }
  await expect(exportButton).toBeEnabled();
  const downloadPromise = page.waitForEvent("download");
  await exportButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orvania-release-plan-draft.json");
  const filePath = await download.path();
  const packet = JSON.parse(await (await import("node:fs/promises")).readFile(filePath, "utf8"));
  expect(packet.status).toBe("draft-only");
  expect(packet.title).toBe("The Geography of Unanswered Letters");
  expect(packet.plannedReleaseDate).toBe("2027-03-15");
  expect(packet.format).toBe("paperback");
  await expect(release).toContainText("No book has been published or added to the public catalogue");
});


test("Author Workspace rejects checklist backups containing unknown fields", async ({ page }) => {
  await page.goto("/author-workspace.html");
  const structural = page.getByRole("checkbox", { name: "Complete structural edit" });
  await structural.check();
  await page.locator("#checklistBackupFile").setInputFiles({
    name: "unexpected-field.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, checklist: { structure: false, unexpected: true } }))
  });
  await expect(structural).toBeChecked();
  await expect(page.locator("#backupStatus")).toContainText("could not be restored");
});
