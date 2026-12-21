import { expect, test } from "@playwright/test";

test("Audiobook page is honest about catalogue availability", async ({ page }) => {
  await page.goto("/audio-books.html");
  await expect(page.getByRole("heading", { name: /Listen to stories/i })).toBeVisible();
  await expect(page.getByRole("region", { name: "Published audiobook catalogue" })).toContainText("No published audiobook editions are available yet");
  await expect(page.getByText("The Salt Pan Letters", { exact: true })).toHaveCount(0);
});

test("Audiobook page previews a reader-selected local audio file without uploading it", async ({ page }) => {
  await page.goto("/audio-books.html");
  await page.locator("#audioFile").setInputFiles({ name: "sample.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("fake audio bytes") });
  await expect(page.getByRole("region", { name: "Local audio preview" })).toContainText("sample.mp3");
  await expect(page.locator("#audioPreview")).toHaveAttribute("controls", "");
});

test("Video book page is honest about catalogue availability", async ({ page }) => {
  await page.goto("/video-books.html");
  await expect(page.getByRole("heading", { name: /Stories on screen/i })).toBeVisible();
  await expect(page.getByRole("region", { name: "Published video book catalogue" })).toContainText("No published video book editions are available yet");
});

test("Video book page previews a reader-selected local video file without uploading it", async ({ page }) => {
  await page.goto("/video-books.html");
  await page.locator("#videoFile").setInputFiles({ name: "sample.mp4", mimeType: "video/mp4", buffer: Buffer.from("fake video bytes") });
  await expect(page.getByRole("region", { name: "Local video preview" })).toContainText("sample.mp4");
  await expect(page.locator("#videoPreview")).toHaveAttribute("controls", "");
});

test("Audio and video pages are linked from the homepage formats section", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Audiobooks/i })).toHaveAttribute("href", "audio-books.html");
  await expect(page.getByRole("link", { name: /Video Books/i })).toHaveAttribute("href", "video-books.html");
});
