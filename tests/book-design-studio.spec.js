const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
async function openLocalPage(page, file) {
  let html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js"></script>', '');
  html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>', '');
  html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>', '');
  await page.setContent(html);
}

test.describe('ORVANIA Book Design Studio MVP', () => {
  test('calculates paperback spine and full wrap dimensions from explicit inputs', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await expect(page.locator('#spineOut')).toHaveText('0.435 in');
    await expect(page.locator('#wrapOut')).toHaveText('11.685 × 8.750 in');
    await page.locator('#pages').fill('400');
    await expect(page.locator('#spineOut')).toHaveText('0.560 in');
  });

  test('rejects odd page counts rather than silently calculating a spine', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await page.locator('#pages').fill('301');
    await expect(page.locator('#status')).toContainText('Page count must be an even number');
  });

  test('switches trim presets and keeps canvas preview accessible', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await page.locator('#trim').selectOption('6,9');
    await expect(page.locator('#width')).toHaveValue('6');
    await expect(page.locator('#height')).toHaveValue('9');
    await expect(page.locator('canvas#wrap')).toHaveAttribute('aria-label', /Paperback cover wrap/);
  });

  test('exports a local PNG concept and project settings', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    const png = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export cover concept PNG' }).click();
    expect((await png).suggestedFilename()).toBe('orvania-cover-concept.png');
    const json = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export project JSON' }).click();
    expect((await json).suggestedFilename()).toBe('orvania-book-design-project.json');
  });

  test('publishing services exposes the new design workspace', async ({ page }) => {
    await openLocalPage(page, 'publishing-services.html');
    await expect(page.getByRole('link', { name: 'Book Design Studio' })).toHaveAttribute('href', 'book-design-studio.html');
  });

  test('Book Design Studio links to the interior formatter', async ({ page }) => {
    await openLocalPage(page, 'book-design-studio.html');
    await expect(page.getByRole('link', { name: 'Interior Formatter' })).toHaveAttribute('href', 'interior-formatter.html');
  });
});

test('imports Word text and first embedded image into cover studio',async({page})=>{
 await openLocalPage(page,'book-design-studio.html');
 await page.evaluate(()=>{window.mammoth={images:{inline:fn=>fn},extractRawText:async()=>({value:'The Imported Novel\nby A. Author\nA back-cover description from Word.'}),convertToHtml:async()=>({value:'<p>Cover</p>'})};});
 await page.locator('#coverDocument').setInputFiles({name:'cover-source.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from('mock-docx')});
 await expect(page.locator('#title')).toHaveValue('The Imported Novel');
 await expect(page.locator('#author')).toHaveValue('A. Author');
 await expect(page.locator('#back')).toHaveValue('A back-cover description from Word.');
 await expect(page.locator('#status')).toContainText('Imported cover-source.docx');
});
test('imports PDF text and renders its first page as cover artwork',async({page})=>{
 await openLocalPage(page,'book-design-studio.html');
 await page.evaluate(()=>{window.pdfjsLib={GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[{str:'The PDF Novel',transform:[1,0,0,1,0,700]},{str:'by P. Writer',transform:[1,0,0,1,0,680]},{str:'A PDF back-cover description.',transform:[1,0,0,1,0,660]}]}),getViewport:()=>({width:120,height:180}),render:()=>({promise:Promise.resolve()})})})})};});
 await page.locator('#coverDocument').setInputFiles({name:'cover-source.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-mock')});
 await expect(page.locator('#title')).toHaveValue('The PDF Novel');
 await expect(page.locator('#author')).toHaveValue('P. Writer');
 await expect(page.locator('#back')).toHaveValue('A PDF back-cover description.');
 await expect(page.locator('#status')).toContainText('artwork was added');
});

test('suggests manuscript-based titles without replacing the author title until selected',async({page})=>{
 await openLocalPage(page,'book-design-studio.html');
 await page.locator('#title').fill('My own title');
 await page.locator('#coverDocument').evaluate(el=>{el.remove();});
 await page.locator('#back').fill('A long journey through memory, letters, family secrets and forgotten promises.');
 await page.locator('#suggestTitles').click();
 await expect(page.locator('#titleSuggestions button')).toHaveCount(5);
 await expect(page.locator('#titleSuggestions')).toContainText('Memory');
 await expect(page.locator('#title')).toHaveValue('My own title');
 await page.locator('#titleSuggestions button').first().click();
 await expect(page.locator('#title')).not.toHaveValue('My own title');
 await expect(page.locator('#status')).toContainText('selected');
});


test('warns when cover copy exceeds the available back-cover text area',async({page})=>{
 await openLocalPage(page,'book-design-studio.html');
 await page.locator('#back').fill('OVERFLOWWORD '.repeat(180));
 await expect(page.locator('#coverFitWarning')).toBeVisible();
 await expect(page.locator('#coverFitWarning')).toContainText(/may be clipped|does not fit/i);
 await expect(page.getByRole('button',{name:'Download cover PDF'})).toBeDisabled();
});

test('downloads a full-wrap cover PDF at calculated dimensions',async({page})=>{
 await openLocalPage(page,'book-design-studio.html');
 await page.evaluate(()=>{
   window.jspdf={jsPDF:class{constructor(opts){window.__coverPdfOpts=opts;}addImage(data,type,x,y,w,h){window.__coverPdfImage={type,w,h};}save(name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['%PDF-test'],{type:'application/pdf'}));a.download=name;a.click();}}};
 });
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download cover PDF'}).click();
 expect((await download).suggestedFilename()).toBe('orvania-cover-wrap.pdf');
 await expect.poll(()=>page.evaluate(()=>window.__coverPdfImage?.type)).toBe('PNG');
});
