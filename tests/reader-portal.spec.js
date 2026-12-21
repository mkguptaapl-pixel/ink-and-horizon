import { expect, test } from "@playwright/test";

test("Reader Portal lists only the confirmed published title and does not invent a sample", async ({ page }) => {
  await page.goto("/reader-portal.html");
  const catalogue = page.getByRole("region", { name: "Published reading catalogue" });
  await expect(catalogue).toContainText("The Salt Pan Letters");
  await expect(catalogue).toContainText("Official digital sample is not available yet");
  await expect(catalogue).not.toContainText("The Geography of Unanswered Letters");
});

test("Reader Portal opens a local text file for reading in the browser", async ({ page }) => {
  await page.goto("/reader-portal.html");
  await page.locator("#readerFile").setInputFiles({
    name: "chapter-one.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("The sea was quiet.\n\nA letter waited on the table.")
  });
  await expect(page.getByRole("region", { name: "Local reading desk" })).toContainText("The sea was quiet.");
  await expect(page.getByRole("region", { name: "Local reading desk" })).toContainText("A letter waited on the table.");
  await expect(page.locator("#readerFileStatus")).toContainText("chapter-one.txt");
});

test("Reader Portal can change reading size and save a local bookmark", async ({ page }) => {
  await page.goto("/reader-portal.html");
  await page.locator("#readerFile").setInputFiles({
    name: "chapter-one.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("A first paragraph for reading.\n\nA second paragraph for reading.")
  });
  await page.getByRole("button", { name: "Larger text" }).click();
  await expect(page.locator("#readingContent")).toHaveAttribute("data-font-size", "large");
  await page.getByRole("button", { name: "Save reading position" }).click();
  await expect(page.locator("#bookmarkStatus")).toContainText("Reading position saved");
  await page.reload();
  await page.locator("#readerFile").setInputFiles({
    name: "chapter-one.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("A first paragraph for reading.\n\nA second paragraph for reading.")
  });
  await expect(page.locator("#bookmarkStatus")).toContainText("Saved position available");
});

test("Reader Portal is usable on a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/reader-portal.html");
  await expect(page.getByRole("heading", { name: /A quieter place to read/i })).toBeVisible();
  await expect(page.getByRole("region", { name: "Local reading desk" })).toBeVisible();
});

test("Homepage exposes the Reader Portal navigation link", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: /Open menu/i });
  if (await menu.isVisible()) await menu.click();
  await expect(page.getByRole("link", { name: "Reader portal" })).toHaveAttribute("href", "reader-portal.html");
});


test("Reader Portal can resume a saved reading position after reopening the same local file", async ({ page }) => {
  await page.goto("/reader-portal.html");
  const longText = Array.from({ length: 90 }, (_, index) => `Paragraph ${index + 1}: A saved reading position should take the reader back to this part of the manuscript.`).join("\n\n");
  const file = { name: "long-chapter.txt", mimeType: "text/plain", buffer: Buffer.from(longText) };
  await page.locator("#readerFile").setInputFiles(file);
  await expect(page.locator("#readingContent")).toContainText("Paragraph 90");
  const shell = page.locator("#readingShell");
  await shell.evaluate((element) => { element.style.scrollBehavior = "auto"; element.scrollTop = element.scrollHeight - element.clientHeight; });
  await expect.poll(() => shell.evaluate((element) => Math.round(element.scrollTop / (element.scrollHeight - element.clientHeight) * 100))).toBe(100);
  await page.getByRole("button", { name: "Save reading position" }).click();
  await expect(page.locator("#bookmarkStatus")).toContainText("100%");
  await page.reload();
  await page.locator("#readerFile").setInputFiles(file);
  await page.getByRole("button", { name: "Resume saved position" }).click();
  await expect.poll(() => shell.evaluate((element) => Math.round(element.scrollTop / (element.scrollHeight - element.clientHeight) * 100))).toBeGreaterThan(90);
});


test("Reader Portal previews a selected PDF locally without uploading it", async ({ page }) => {
  await page.goto("/reader-portal.html");
  const minimalPdf = Buffer.from("%PDF-1.4\\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\\ntrailer<</Root 1 0 R>>\\n%%EOF");
  await page.locator("#readerFile").setInputFiles({
    name: "sample-proof.pdf",
    mimeType: "application/pdf",
    buffer: minimalPdf
  });
  await expect(page.locator("#pdfViewer")).toBeVisible();
  await expect(page.locator("#readerFileStatus")).toContainText("sample-proof.pdf");
  await expect(page.locator("#readerFileStatus")).toContainText("not uploaded");
  await expect(page.locator("#saveBookmark")).toBeDisabled();
});
