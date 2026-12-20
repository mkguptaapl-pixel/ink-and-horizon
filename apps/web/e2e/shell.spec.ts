import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";

async function waitForClientHydration(page: import("@playwright/test").Page) {
  const runtimeErrors: string[] = [];
  page.on("pageerror", error => runtimeErrors.push(`pageerror: ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error") runtimeErrors.push(`console: ${message.text()}`);
  });

  try {
    await expect(page.locator("main")).toHaveAttribute("data-hydrated", "true", { timeout: 10_000 });
  } catch (error) {
    const details = runtimeErrors.length ? runtimeErrors.join("\\n") : "No browser runtime errors were captured.";
    throw new Error(`Client hydration did not complete. Browser diagnostics:\\n${details}\\nOriginal failure: ${String(error)}`);
  }
}

test("public platform shell exposes the ORVANIA brand and primary journeys", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/ORVANIA/);
  await expect(page.getByRole("heading", { name: /Stories beyond pages/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Primary/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Discover books", exact: true })).toHaveAttribute("href", "/bookstore");
  await expect(page.getByRole("link", { name: "For authors", exact: true })).toHaveAttribute("href", "/author");
});

test("all planned product areas resolve to a meaningful route page", async ({ page }) => {
  const routes = ["/bookstore", "/media", "/moodverse", "/3d-world", "/packages", "/academy", "/checkout", "/admin"];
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
  await waitForClientHydration(page);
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
  await waitForClientHydration(page);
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
  await waitForClientHydration(page);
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
  await waitForClientHydration(page);
  await page.getByLabel("Line spacing").selectOption("1.8");
  await page.getByLabel("Paragraph alignment").selectOption("left");
  await page.getByLabel("First-line indent").selectOption("0.8");
  await page.getByLabel("Paragraph spacing").selectOption("9");
  await page.getByLabel("Page margins").selectOption("0.75");
  await page.getByLabel("Book language").selectOption("hi");
  await expect(page.getByLabel("Line spacing")).toHaveValue("1.8");
  await expect(page.getByTestId("interior-preview")).toHaveAttribute("data-line-spacing", "1.8");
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
  await waitForClientHydration(page);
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
  await expect(page.locator(".ebook-disclaimer")).toContainText("Preview only.");
});

test("interior studio imports a plain-text manuscript and reports its source", async ({ page }) => {
  await page.goto("/author/interior");
  await waitForClientHydration(page);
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
  await waitForClientHydration(page);
  await page.getByLabel("Import manuscript file").setInputFiles({
    name: "two-chapters.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("# The Archive\n\n## Chapter 1: The Letter\nFirst chapter text.\n\n## Chapter 2: The Key\nSecond chapter text.")
  });
  await expect(page.getByTestId("chapter-structure")).toContainText("Chapter 1: The Letter");
  await expect(page.getByTestId("chapter-structure")).toContainText("Chapter 2: The Key");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export reader content JSON/i }).click();
  expect((await download).suggestedFilename()).toBe("orvania-reader-content.json");
});

test("interior studio imports DOCX text and preserves chapter headings", async ({ page }) => {
  await page.goto("/author/interior");
  await waitForClientHydration(page);
  const docx = Buffer.from("UEsDBBQAAAAIANxulF15bjPX6AAAAK0BAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbH1QyU7DMBD9FWuuKHHggBCK0wPLETiUDxjZk8SqN3nc0v49Tlt6QIXjzFv1+tXeO7GjzDYGBbdtB4KCjsaGScHn+rV5AMEFg0EXAyk4EMNq6NeHRCyqNrCCuZT0KCXrmTxyGxOFiowxeyz1zJNMqDc4kbzrunupYygUSlMWDxj6Zxpx64p42df3qUcmxyCeTsQlSwGm5KzGUnG5C+ZXSnNOaKvyyOHZJr6pBJBXExbk74Cz7r0Ok60h8YG5vKGvLPkVs5Em6q2vyvZ/mys94zhaTRf94pZy1MRcF/euvSAebfjpL49zD99QSwMEFAAAAAgA3G6UXZv9N+qtAAAAKQEAAAsAAABfcmVscy8ucmVsc43POw7CMAwG4KtE3mlaBoRQ0y4IqSsqB7ASN61oHkrCo7cnAwNFDIy2f3+W6/ZpZnanECdnBVRFCYysdGqyWsClP232wGJCq3B2lgQsFKFt6jPNmPJKHCcfWTZsFDCm5A+cRzmSwVg4TzZPBhcMplwGzT3KK2ri27Lc8fBpwNpknRIQOlUB6xdP/9huGCZJRydvhmz6ceIrkWUMmpKAhwuKq3e7yCzwpuarF5sXUEsDBBQAAAAIANxulF3BnJ0zEQEAAE0CAAARAAAAd29yZC9kb2N1bWVudC54bWy1kk1rwzAMhv+K8H1128MYockOHWWHsZUtg101W00M/sLWmvXfz0mgu5Syy8BIGL08ei15c//tLBwpZRN8LVaLpQDyKmjju1q8t7ubOwGZ0Wu0wVMtTpTFfbMZKh3UlyPPUAA+V0MteuZYSZlVTw7zIkTypXYIySGXa+rkEJKOKSjKufCdlevl8lY6NF6MyM+gT2OOU9inKb3xyRIM1RFtLVrDloRsNvIsmAI3bU/w8LL9gJYyj2WeRGmWXqc+Eo7vXV0Eb3uMTAlWFexMygxPpuuvdDj7MRkiJuwSxh4UOoJDCg5wtnkwlhb/4XNdwTMN8BpQ57+5LIfL9DKp4DWomXPZW9HwPs3t523J35/Q/ABQSwECFAMUAAAACADcbpRdeW4z1+gAAACtAQAAEwAAAAAAAAAAAAAAgAEAAAAAW0NvbnRlbnRfVHlwZXNdLnhtbFBLAQIUAxQAAAAIANxulF2b/TfqrQAAACkBAAALAAAAAAAAAAAAAACAARkBAABfcmVscy8ucmVsc1BLAQIUAxQAAAAIANxulF3BnJ0zEQEAAE0CAAARAAAAAAAAAAAAAACAAe8BAAB3b3JkL2RvY3VtZW50LnhtbFBLBQYAAAAAAwADALkAAAAvAwAAAAA=", "base64");
  await page.getByLabel("Import manuscript file").setInputFiles({
    name: "sample.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: docx
  });
  await expect(page.getByLabel("Manuscript text")).toHaveValue(/This paragraph came from a DOCX file/);
  await expect(page.getByTestId("chapter-structure")).toContainText("Chapter 1: First Light");
  await expect(page.getByTestId("chapter-structure")).toContainText("Chapter 2: New Roads");
});

test("interior studio extracts selectable text and chapter headings from a PDF", async ({ page }) => {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    (() => { const stream = "BT /F1 18 Tf 72 720 Td (Chapter 1: First Light) Tj 0 -32 Td /F1 12 Tf (Selectable PDF manuscript paragraph.) Tj ET"; return "<< /Length " + Buffer.byteLength(stream, "binary") + " >>\nstream\n" + stream + "\nendstream"; })()
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "binary"));
    pdf += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
  });
  const xrefOffset = Buffer.byteLength(pdf, "binary");
  pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  offsets.slice(1).forEach(offset => { pdf += String(offset).padStart(10, "0") + " 00000 n \n"; });
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
  await page.goto("/author/interior");
  await waitForClientHydration(page);
  await page.getByLabel("Import manuscript file").setInputFiles({
    name: "selectable-manuscript.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf, "binary")
  });
  await expect(page.getByLabel("Manuscript text")).toHaveValue(/Selectable PDF manuscript paragraph/);
  await expect(page.getByTestId("chapter-structure")).toContainText("Chapter 1: First Light");
  await expect(page.getByTestId("manuscript-import-status")).toContainText("selectable-manuscript.pdf");
});

test("interior studio exports a valid EPUB 3 package with navigation and chapter content", async ({ page }) => {
  await page.goto("/author/interior");
  await waitForClientHydration(page);
  await page.getByLabel("Book title").fill("The EPUB Test");
  await page.getByLabel("Author").fill("ORVANIA Test Author");
  await page.getByLabel("Manuscript text").fill("## Chapter 1: The Beginning\nA first chapter for the reader.\n\n## Chapter 2: The Journey\nA second chapter for the reader.");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export EPUB/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("the-epub-test.epub");
  const zip = await JSZip.loadAsync(await readFile(await download.path()));
  expect(await zip.file("mimetype")?.async("string")).toBe("application/epub+zip");
  const packageXml = await zip.file("EPUB/package.opf")?.async("string");
  expect(packageXml).toContain("The EPUB Test");
  expect(packageXml).toContain("application/xhtml+xml");
  const navigation = await zip.file("EPUB/nav.xhtml")?.async("string");
  expect(navigation).toContain("Chapter 1: The Beginning");
  expect(navigation).toContain("Chapter 2: The Journey");
  const chapter = await zip.file("EPUB/text/chapter-1.xhtml")?.async("string");
  expect(chapter).toContain("A first chapter for the reader.");
});

test("interior studio autosaves a local draft and restores it after reload", async ({ page }) => {
  await page.goto("/author/interior");
  await waitForClientHydration(page);
  await page.getByLabel("Book title").fill("My Saved Manuscript");
  await page.getByLabel("Author").fill("A Test Author");
  await page.getByLabel("Manuscript text").fill("Chapter 1\n\nThis draft stays in this browser.");
  await expect.poll(async () => page.evaluate(() => window.localStorage.getItem("orvania:interior-draft:v1"))).toContain("My Saved Manuscript");
  await page.reload();
  await waitForClientHydration(page);
  await expect(page.getByLabel("Book title")).toHaveValue("My Saved Manuscript");
  await expect(page.getByLabel("Author")).toHaveValue("A Test Author");
  await expect(page.getByLabel("Manuscript text")).toHaveValue(/This draft stays in this browser/);
  await page.getByRole("button", { name: /Delete local draft/i }).click();
  await expect(page.getByTestId("local-draft-status")).toContainText("Local draft deleted");
});

test("interior studio exports and restores a complete editable project backup", async ({ page }) => {
  await page.goto("/author/interior");
  await waitForClientHydration(page);
  await page.getByLabel("Book title").fill("Backup Story");
  await page.getByLabel("Author").fill("Backup Author");
  await page.getByLabel("Body font size").selectOption("12");
  await page.getByLabel("Manuscript text").fill("Chapter 1\n\nBackup manuscript content.");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export editable project backup/i }).click();
  const download = await downloadPromise;
  const backupText = await readFile(await download.path(), "utf8");
  const backup = JSON.parse(backupText);
  expect(backup.format).toBe("orvania-interior-project");
  expect(backup.title).toBe("Backup Story");
  expect(backup.settings.size).toBe("12");
  await page.getByLabel("Book title").fill("Changed title");
  await page.getByLabel("Import manuscript file").setInputFiles({
    name: "orvania-project-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(backupText)
  });
  await expect(page.getByLabel("Book title")).toHaveValue("Backup Story");
  await expect(page.getByLabel("Author")).toHaveValue("Backup Author");
  await expect(page.getByLabel("Body font size")).toHaveValue("12");
  await expect(page.getByLabel("Manuscript text")).toHaveValue(/Backup manuscript content/);
});

test("interior studio keeps named local manuscript versions and restores a selected version", async ({ page }) => {
  await page.goto("/author/interior");
  await waitForClientHydration(page);
  await page.getByLabel("Book title").fill("Versioned Story");
  await page.getByLabel("Manuscript text").fill("Chapter 1\n\nOriginal manuscript version.");
  await page.getByRole("button", { name: /Save version now/i }).click();
  await expect(page.getByTestId("version-history")).toContainText("Version 1");
  await page.getByLabel("Manuscript text").fill("Chapter 1\n\nRevised manuscript version.");
  await page.getByRole("button", { name: /Save version now/i }).click();
  await expect(page.getByTestId("version-history")).toContainText("Version 2");
  await page.getByRole("button", { name: /Restore Version 1/i }).click();
  await expect(page.getByLabel("Manuscript text")).toHaveValue(/Original manuscript version/);
});


test("interior studio detects scanned PDFs and offers optional Hindi and English OCR", async ({ page }) => {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>",
    (() => { const stream = "BT ET"; return "<< /Length " + Buffer.byteLength(stream, "binary") + " >>\nstream\n" + stream + "\nendstream"; })()
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "binary"));
    pdf += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
  });
  const xrefOffset = Buffer.byteLength(pdf, "binary");
  pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  offsets.slice(1).forEach(offset => { pdf += String(offset).padStart(10, "0") + " 00000 n \n"; });
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
  await page.goto("/author/interior");
  await waitForClientHydration(page);
  await page.getByLabel("Import manuscript file").setInputFiles({
    name: "scanned-pages.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf, "binary")
  });
  await expect(page.getByTestId("ocr-panel")).toBeVisible();
  await expect(page.getByLabel("OCR language")).toHaveValue("eng");
  await page.getByLabel("OCR language").selectOption("eng+hin");
  await expect(page.getByRole("button", { name: /Run OCR on scanned PDF/i })).toBeVisible();
  await expect(page.getByTestId("ocr-status")).toContainText("Scanned PDF detected");
  await expect(page.getByText(/PDF is not uploaded/i)).toBeVisible();
});


test("account route clearly identifies configuration state and invite-only sign in", async ({ page }) => {
  await page.goto("/auth");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    await expect(page.getByTestId("supabase-unconfigured")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Connect ORVANIA authentication/i })).toBeVisible();
  } else {
    await expect(page.getByRole("heading", { name: /Sign in to ORVANIA/i })).toBeVisible();
    await expect(page.getByLabel("Email address")).toHaveAttribute("type", "email");
    await expect(page.getByLabel("Password")).toHaveAttribute("type", "password");
  }
});

test("author workspace never presents local browser data as cloud projects", async ({ page }) => {
  await page.goto("/author");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    await expect(page.getByRole("heading", { name: /Your author workspace/i })).toBeVisible();
    await expect(page.getByText(/Cloud workspace is not connected/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Open Book Design Studio/i })).toHaveAttribute("href", "/author/design");
    await expect(page.getByRole("link", { name: /Open Interior Formatter/i })).toHaveAttribute("href", "/author/interior");
  } else {
    await expect(page).toHaveURL(/\/auth\?next=/);
  }
});

test("bookstore never labels unverified or sample titles as published editions", async ({ page }) => {
  await page.goto("/bookstore");
  await expect(page.getByRole("heading", { name: /Find the story that finds you/i })).toBeVisible();
  await expect(page.getByTestId("catalogue-status")).toContainText("No verified ORVANIA editions are available yet");
  await expect(page.getByTestId("catalogue-status")).toContainText("Titles will appear only after publication and release checks are complete");
  await expect(page.getByTestId("published-book-card")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Try the sample reader/i })).toHaveAttribute("href", "/reader/sample-preview");
  await expect(page.getByText(/sample reader is a demonstration and is not a published book/i)).toBeVisible();
});

test("primary journeys and visible calls to action point to real application routes", async ({ page, request }) => {
  const pages = ["/", "/bookstore", "/packages", "/media", "/reader", "/author", "/academy"];
  const checked = new Set<string>();
  for (const route of pages) {
    await page.goto(route);
    const hrefs = await page.locator('a[href^="/"]').evaluateAll(links =>
      links.map(link => (link as HTMLAnchorElement).getAttribute("href") || "")
    );
    for (const href of hrefs) {
      if (!href || href.startsWith("#") || checked.has(href)) continue;
      checked.add(href);
      const response = await request.get(new URL(href, page.url()).toString(), { maxRedirects: 0 });
      expect(response.status(), `Internal link ${href} should not be broken`).not.toBe(404);
      expect(response.status(), `Internal link ${href} should not be a server error`).toBeLessThan(500);
    }
  }
});


test("publishing brief builder validates required fields and downloads an honest local brief", async ({ page }) => {
  await page.goto("/packages");
  await expect(page.getByRole("heading", { name: /Prepare your publishing brief/i })).toBeVisible();
  await expect(page.getByLabel("Book title")).toHaveAttribute("required", "");
  await expect(page.getByLabel("Author name")).toHaveAttribute("required", "");
  await expect(page.getByLabel("Project notes (optional)")).toHaveAttribute("maxlength", "3000");
  await page.getByLabel("Book title").fill("The Unanswered Letter");
  await page.getByLabel("Project notes (optional)").fill("Hindi-English literary fiction; manuscript complete.");
  await expect(page.getByText("52/3000 characters")).toBeVisible();
  await page.getByLabel("Book format").selectOption("ebook-audiobook");
  await page.getByLabel("Editorial review & editing").check();
  await page.getByLabel("Cover design").check();
  await page.getByRole("button", { name: /Download publishing brief/i }).click();
  await expect(page.getByTestId("brief-validation")).toContainText("Add your author name");
  await page.getByLabel("Author name").fill("A Test Author");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download publishing brief/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orvania-publishing-brief-the-unanswered-letter.json");
  const brief = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(brief.format).toBe("orvania-publishing-enquiry-brief");
  expect(brief.project.title).toBe("The Unanswered Letter");
  expect(brief.project.author).toBe("A Test Author");
  expect(brief.project.services).toEqual(["editing", "cover-design"]);
  expect(brief.project.notes).toBe("Hindi-English literary fiction; manuscript complete.");
  expect(brief.submissionStatus).toBe("not-submitted");
  await expect(page.getByText(/Brief downloaded to your device. It has not been submitted/i)).toBeVisible();
});
