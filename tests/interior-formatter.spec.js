const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
async function openLocalPage(page, file) {
  await page.setContent(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));
}
test.describe('ORVANIA Interior Formatter prototype',()=>{
 test('counts chapters and safely renders manuscript text',async({page})=>{
  await page.goto('interior-formatter.html');
  await expect(page.locator('#chapters')).toHaveText('2');
  await expect(page.locator('#words')).not.toHaveText('0');
  await page.locator('#manuscript').fill('Chapter 1\n\nHello <script>alert(1)</script>.\n\nChapter 2\n\nA second chapter.');
  await expect(page.locator('#chapters')).toHaveText('2');
  await expect(page.locator('#preview script')).toHaveCount(0);
  await expect(page.locator('#preview')).toContainText('Hello <script>alert(1)</script>.');
 });
 test('updates rough page estimate for long manuscript',async({page})=>{
  await page.goto('interior-formatter.html');
  await page.locator('#manuscript').fill('A '.repeat(12000));
  await expect(page.locator('#words')).toHaveText('12,000');
  await expect(page.locator('#pages')).not.toHaveText('1');
 });
 test('exports local HTML proof',async({page})=>{
  await page.goto('interior-formatter.html');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export formatted HTML proof'}).click();
  expect((await download).suggestedFilename()).toBe('orvania-interior-proof.html');
 });
});