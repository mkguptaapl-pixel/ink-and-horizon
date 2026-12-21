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
