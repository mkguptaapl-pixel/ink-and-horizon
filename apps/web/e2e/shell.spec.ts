import { expect, test } from "@playwright/test";

test("public platform shell exposes the ORVANIA brand and primary journeys", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/ORVANIA/);
  await expect(page.getByRole("heading", { name: /Stories beyond pages/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Primary/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Discover books", exact: true })).toHaveAttribute("href", "/bookstore");
  await expect(page.getByRole("link", { name: "For authors", exact: true })).toHaveAttribute("href", "/author");
});

test("all planned product areas resolve to a meaningful route page", async ({ page }) => {
  const routes = ["/bookstore", "/media", "/moodverse", "/3d-world", "/packages", "/academy", "/auth", "/author", "/checkout", "/admin"];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("main .preview-note")).toHaveText("PLATFORM FOUNDATION · PREVIEW");
  }
});

test("mobile layout keeps navigation and content within the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: /Primary/i })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});


test("author design studio calculates a paperback spine and exports project settings", async ({ page }) => {
  await page.goto("/author/design");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: /Design your book cover/i })).toBeVisible();
  await expect(page.getByTestId("spine-width")).toHaveText("0.435 in");
  await page.getByLabel("Interior pages").fill("400");
  await expect(page.getByTestId("spine-width")).toHaveText("0.560 in");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export project settings/i }).click();
  expect((await download).suggestedFilename()).toBe("orvania-cover-settings.json");
});

test("interior studio updates live typography preview and exports a local HTML proof", async ({ page }) => {
  await page.goto("/author/interior");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: /Format your manuscript interior/i })).toBeVisible();
  await page.getByLabel("Manuscript text").fill("Chapter 1\nA beginning in a quiet town.");
  await page.getByLabel("Body font size").selectOption("12");
  await expect(page.getByTestId("interior-preview")).toContainText("A beginning in a quiet town.");
  await expect(page.getByTestId("interior-preview")).toHaveCSS("font-size", "16px");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export HTML proof/i }).click();
  expect((await download).suggestedFilename()).toBe("orvania-interior-proof.html");
});

test("cover studio supports subtitle, back-cover copy and local artwork preview", async ({ page }) => {
  await page.goto("/author/design");
  await page.getByLabel("Cover subtitle").fill("A story of memory");
  await page.getByLabel("Back-cover description").fill("Some letters change everything.");
  await expect(page.getByTestId("cover-subtitle-preview")).toHaveText("A story of memory");
  await expect(page.getByTestId("cover-back-preview")).toContainText("Some letters change everything.");
  const artwork = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Zx8AAAAASUVORK5CYII=", "base64");
  await page.getByLabel("Front-cover artwork").setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: artwork });
  await expect(page.getByTestId("cover-artwork-preview")).toBeVisible();
});

test("interior studio exposes book typography and paragraph layout controls", async ({ page }) => {
  await page.goto("/author/interior");
  await page.getByLabel("Line spacing").selectOption("1.8");
  await page.getByLabel("Paragraph alignment").selectOption("left");
  await page.getByLabel("First-line indent").selectOption("0.8");
  await page.getByLabel("Paragraph spacing").selectOption("9");
  await page.getByLabel("Page margins").selectOption("0.75");
  await page.getByLabel("Book language").selectOption("hi");
  await expect(page.getByTestId("interior-preview")).toHaveCSS("line-height", "1.8");
  await expect(page.getByTestId("interior-preview")).toHaveAttribute("lang", "hi");
});


test("reader library explains protected eBook, audiobook and video access without offering raw downloads", async ({ page }) => {
  await page.goto("/reader");
  await expect(page.getByRole("heading", { name: /Your ORVANIA library/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /eBooks/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Audiobooks/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Video books/i })).toBeVisible();
  await expect(page.getByText(/planned for supported devices/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /download book file/i })).toHaveCount(0);
});

test("sample eBook reader supports chapter navigation, text sizing and bookmarks", async ({ page }) => {
  await page.goto("/reader/sample-preview");
  await expect(page.getByRole("heading", { name: /The Quiet Archive/i })).toBeVisible();
  await expect(page.getByText("Chapter 1 of 3")).toBeVisible();
  await page.getByRole("button", { name: /Next chapter/i }).click();
  await expect(page.getByText("Chapter 2 of 3")).toBeVisible();
  await expect(page.getByRole("heading", { name: /The Map Room/i })).toBeVisible();
  const readerText = page.getByTestId("reader-content");
  await page.getByRole("button", { name: /Increase text size/i }).click();
  await expect(readerText).toHaveCSS("font-size", "20px");
  await page.getByRole("button", { name: /Bookmark this chapter/i }).click();
  await expect(page.getByRole("button", { name: /Remove bookmark/i })).toBeVisible();
  await expect(page.getByText(/Preview only/i)).toBeVisible();
});

test("interior studio imports a plain-text manuscript and reports its source", async ({ page }) => {
  await page.goto("/author/interior");
  await page.getByLabel("Import manuscript file").setInputFiles({
    name: "sample-manuscript.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("The Imported Story\\n\\nChapter 1\\nA manuscript imported from a local text file.")
  });
  await expect(page.getByLabel("Manuscript text")).toHaveValue(/A manuscript imported from a local text file\./);
  await expect(page.getByTestId("manuscript-import-status")).toContainText("sample-manuscript.txt");
});

test("interior studio structures imported chapters and exports a reader-ready content package", async ({ page }) => {
  await page.goto("/author/interior");
  await page.getByLabel("Import manuscript file").setInputFiles({
    name: "two-chapters.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("# The Archive\\n\\n## Chapter 1: The Letter\\nFirst chapter text.\\n\\n## Chapter 2: The Key\\nSecond chapter text.")
  });
  await expect(page.getByTestId("chapter-structure")).toContainText("Chapter 1: The Letter");
  await expect(page.getByTestId("chapter-structure")).toContainText("Chapter 2: The Key");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export reader content JSON/i }).click();
  expect((await download).suggestedFilename()).toBe("orvania-reader-content.json");
});
