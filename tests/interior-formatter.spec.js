const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
async function openLocalPage(page, file) {
  let html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  if (file === 'interior-formatter.html') {
    const exporter = fs.readFileSync(path.join(__dirname, '..', 'epub-export.js'), 'utf8');
    html = html.replace('<script src="epub-export.js"></script>', '<script>' + exporter + '</script>');
  }
  await page.setContent(html);
}
test.describe('ORVANIA Interior Formatter prototype',()=>{
 test('counts chapters and safely renders manuscript text',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await expect(page.locator('#chapters')).toHaveText('2');
  await expect(page.locator('#words')).not.toHaveText('0');
  await page.locator('#manuscript').fill('Chapter 1\n\nHello <script>alert(1)</script>.\n\nChapter 2\n\nA second chapter.');
  await expect(page.locator('#chapters')).toHaveText('2');
  await expect(page.locator('#preview script')).toHaveCount(0);
  await expect(page.locator('#preview')).toContainText('Hello <script>alert(1)</script>.');
 });
 test('updates rough page estimate for long manuscript',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#manuscript').fill('A '.repeat(12000));
  await expect(page.locator('#words')).toHaveText('12,000');
  await expect(page.locator('#pages')).not.toHaveText('1');
 });
 test('exports local HTML proof',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export formatted HTML proof'}).click();
  expect((await download).suggestedFilename()).toBe('orvania-interior-proof.html');
 });
 test('exports an EPUB zip with mimetype first and Hindi language metadata',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#language').selectOption('hi');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export EPUB 3'}).click();
  const file=await download;
  expect(file.suggestedFilename()).toBe('orvania-book.epub');
  const bytes=fs.readFileSync(await file.path());
  expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
  const nameLength=bytes.readUInt16LE(26),dataLength=bytes.readUInt32LE(18);
  expect(bytes.subarray(30,30+nameLength).toString('utf8')).toBe('mimetype');
  expect(bytes.subarray(30+nameLength,30+nameLength+dataLength).toString('utf8')).toBe('application/epub+zip');
 });
 test('offers a browser print-to-PDF workflow and print layout rules',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await expect(page.getByRole('button',{name:'Print / Save as PDF'})).toBeVisible();
  const source=fs.readFileSync(path.join(__dirname,'..','interior-formatter.html'),'utf8');
  expect(source).toContain('@media print');
  expect(source).toContain('@page');
  await page.evaluate(()=>{window.print=()=>{window.__orvaniaPrintCalled=true;};});
  await page.getByRole('button',{name:'Print / Save as PDF'}).click();
  expect(await page.evaluate(()=>window.__orvaniaPrintCalled)).toBe(true);
 });
});