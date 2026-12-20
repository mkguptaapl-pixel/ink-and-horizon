import { expect, test } from "@playwright/test";

test("media hub describes audiobook and video availability truthfully and links to reader services", async ({ page }) => {
  await page.goto("/media");
  await expect(page.getByRole("heading", { name: /One story world/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Audiobooks" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Video books" })).toBeVisible();
  await expect(page.getByText("No released audiobook editions yet.")).toBeVisible();
  await expect(page.getByText("No released video-book editions yet.")).toBeVisible();
  await expect(page.getByText(/Audio streaming, video streaming.*are not active/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /Open reader library/i })).toHaveAttribute("href", "/reader");
  await expect(page.getByRole("link", { name: /Explore publishing services/i })).toHaveAttribute("href", "/packages");
});

test("reader library routes readers to sample preview and discloses inactive media features", async ({ page }) => {
  await page.goto("/reader");
  await expect(page.getByRole("link", { name: /Try the sample reader/i })).toHaveAttribute("href", "/reader/sample-preview");
  await expect(page.getByText(/Offline playback, DRM licences and media streaming are not active/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /Explore the bookstore/i })).toHaveAttribute("href", "/bookstore");
});
