const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
function readStoredZipEntries(buffer) {
  const entries = new Map();
  let offset = 0;
  while (offset + 4 <= buffer.length && buffer.readUInt32LE(offset) === 0x04034b50) {
    const method = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const nameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = buffer.subarray(nameStart, nameStart + nameLength).toString('utf8');
    if (method !== 0) throw new Error('Unexpected ZIP compression method');
    entries.set(name, buffer.subarray(dataStart, dataStart + compressedSize).toString('utf8'));
    offset = dataStart + compressedSize;
  }
  return entries;
}
async function openLocalPage(page, file) {
  let html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  if (file === 'interior-formatter.html') {
    const exporter = fs.readFileSync(path.join(__dirname, '..', 'epub-export.js'), 'utf8');
    html = html.replace('<script src="epub-export.js"></script>', '<script>' + exporter + '</script>');
  }
  html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js"></script>', '');
  html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>', '');
  html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>', '');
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
})
 test('recognizes Hindi chapter headings in the EPUB table of contents',async({page},testInfo)=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#language').selectOption('hi');
  await page.locator('#manuscript').fill('अध्याय १\nपहला भाग।\n\nअध्याय २\nदूसरा भाग।');
  await expect(page.locator('#chapters')).toHaveText('2');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export EPUB 3'}).click();
  const file=await download;
  fs.mkdirSync(path.join(__dirname,'..','test-results'),{recursive:true});
  await file.saveAs(path.join(__dirname,'..','test-results','orvania-sample-'+testInfo.project.name+'.epub'));
  const entries=readStoredZipEntries(fs.readFileSync(await file.path()));
  expect(entries.get('OEBPS/nav.xhtml')).toContain('अध्याय १');
  expect(entries.get('OEBPS/nav.xhtml')).toContain('अध्याय २');
 });

 test('exports English chapter navigation and metadata for EPUBCheck',async({page},testInfo)=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#language').selectOption('en');
  await page.locator('#manuscript').fill('Chapter 1\\nThe opening.\\n\\nChapter 2\\nThe next part.');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export EPUB 3'}).click();
  const file=await download;
  await file.saveAs(path.join(__dirname,'..','test-results','orvania-sample-en-'+testInfo.project.name+'.epub'));
  const entries=readStoredZipEntries(fs.readFileSync(await file.path()));
  expect(entries.get('OEBPS/package.opf')).toContain('<dc:language>en</dc:language>');
  expect(entries.get('OEBPS/nav.xhtml')).toContain('Chapter 1');
  expect(entries.get('OEBPS/nav.xhtml')).toContain('Chapter 2');
 });
 test('sets print page dimensions from the selected trim size',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#trim').selectOption('6,9');
  await page.evaluate(()=>{window.print=()=>{};});
  await page.getByRole('button',{name:'Print / Save as PDF'}).click();
  await expect.poll(()=>page.locator('#orvania-print-page-size').evaluate(el=>el.textContent)).toContain('6in 9in');
 });;

test('exports the selected language in the HTML proof document',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#language').selectOption('hi');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export formatted HTML proof'}).click();
  const file=await download;
  const html=fs.readFileSync(await file.path(),'utf8');
  expect(html).toContain('<html lang="hi">');
});


test('uses Devanagari-capable fallback fonts for Hindi preview and HTML proof',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#language').selectOption('hi');
  await page.locator('#manuscript').fill('अध्याय १\nनमस्ते दुनिया।');
  await expect(page.locator('#preview .book-page')).toHaveAttribute('style',/Noto Serif Devanagari/);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export formatted HTML proof'}).click();
  const file=await download;
  const html=fs.readFileSync(await file.path(),'utf8');
  expect(html).toContain('Noto Serif Devanagari');
  expect(html).toContain('Nirmala UI');
});

 
test('generates a standards-compliant UUID identifier for EPUB metadata',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export EPUB 3'}).click();
  const file=await download;
  const entries=readStoredZipEntries(fs.readFileSync(await file.path()));
  const identifier=entries.get('OEBPS/package.opf').match(/<dc:identifier id="bookid">urn:uuid:([^<]+)<\/dc:identifier>/)?.[1];
  expect(identifier).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test('creates a valid UUID when crypto.randomUUID is unavailable',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.evaluate(()=>{
    Object.defineProperty(window.crypto,'randomUUID',{configurable:true,value:undefined});
  });
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export EPUB 3'}).click();
  const file=await download;
  const entries=readStoredZipEntries(fs.readFileSync(await file.path()));
  const identifier=entries.get('OEBPS/package.opf').match(/<dc:identifier id="bookid">urn:uuid:([^<]+)<\/dc:identifier>/)?.[1];
  expect(identifier).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test('adds folio page numbers and mirrored print margins to the HTML proof',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export formatted HTML proof'}).click();
  const file=await download;
  const html=fs.readFileSync(await file.path(),'utf8');
  expect(html).toContain('@bottom-center');
  expect(html).toContain('counter(page)');
  expect(html).toContain('@page:left');
  expect(html).toContain('@page:right');
});

test('paginates long manuscript content into multiple page-sized preview sheets without losing paragraphs',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  const paragraphs=Array.from({length:24},(_,i)=>'PARAGRAPH-'+String(i+1).padStart(2,'0')+' '+('This is a measured manuscript paragraph with enough words to occupy several lines on a paperback page. ').repeat(5));
  await page.locator('#manuscript').fill('Chapter 1\n\n'+paragraphs.join('\n\n'));
  const sheets=page.locator('#preview .book-page');
  await expect.poll(async()=>sheets.count(),{timeout:5000}).toBeGreaterThan(1);
  for(let i=1;i<=24;i++) await expect(page.locator('#preview')).toContainText('PARAGRAPH-'+String(i).padStart(2,'0'));
  await expect(page.locator('#preview .page-number').first()).toHaveText('1');
  await expect(page.locator('#preview .page-number').last()).toHaveText(String(await sheets.count()));
});


test('splits a single oversized paragraph across preview pages without dropping its words',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  const words=Array.from({length:1800},(_,i)=>'LONGWORD-'+String(i+1).padStart(4,'0'));
  await page.locator('#manuscript').fill('Chapter 1\n\n'+words.join(' '));
  const sheets=page.locator('#preview .book-page');
  await expect.poll(async()=>sheets.count(),{timeout:5000}).toBeGreaterThan(1);
  await expect(page.locator('#preview')).toContainText('LONGWORD-0001');
  await expect(page.locator('#preview')).toContainText('LONGWORD-1800');
  const rendered=await page.locator('#preview .page-content p:not(.by)').allTextContents();
  expect(rendered.join(' ').trim().split(/\s+/)).toEqual(words);
});


test('applies the selected body font size to the manuscript preview',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#size').selectOption('12');
  await expect.poll(()=>page.locator('#preview .page-content p:not(.by)').first().evaluate(el=>getComputedStyle(el).fontSize)).toBe('16px');
});

test('imports DOCX manuscript text directly into the editor',async({page})=>{
 await openLocalPage(page,'interior-formatter.html');
 await page.evaluate(()=>{window.mammoth={extractRawText:async()=>({value:'Chapter 1\nImported from Word.\n\nChapter 2\nSecond chapter.'})};});
 await page.locator('#manuscriptFile').setInputFiles({name:'sample.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from('mock-docx')});
 await expect(page.locator('#manuscript')).toHaveValue(/Imported from Word\./);
 await expect(page.locator('#chapters')).toHaveText('2');
 await expect(page.locator('#status')).toContainText('Imported sample.docx');
});
test('imports selectable PDF text directly into the editor',async({page})=>{
 await openLocalPage(page,'interior-formatter.html');
 await page.evaluate(()=>{window.pdfjsLib={GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[{str:'Chapter 1',transform:[1,0,0,1,0,700]},{str:'Imported from PDF.',transform:[1,0,0,1,0,680]}]})})})})};});
 await page.locator('#manuscriptFile').setInputFiles({name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-mock')});
 await expect(page.locator('#manuscript')).toHaveValue(/Imported from PDF\./);
 await expect(page.locator('#chapters')).toHaveText('1');
});

test('offers typography controls for body and chapter headings',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await expect(page.locator('#font option')).toContainText(['Garamond','Palatino Linotype','Baskerville']);
  await expect(page.locator('#size option')).toContainText(['9 pt','14 pt']);
  await expect(page.locator('#lineSpacing')).toBeVisible();
  await expect(page.locator('#alignment')).toBeVisible();
  await expect(page.locator('#indent')).toBeVisible();
  await expect(page.locator('#paragraphSpacing')).toBeVisible();
  await expect(page.locator('#chapterFont')).toBeVisible();
  await expect(page.locator('#chapterSize')).toBeVisible();
  await page.locator('#font').selectOption('Garamond');
  await page.locator('#size').selectOption('12');
  await page.locator('#lineSpacing').selectOption('1.8');
  await page.locator('#alignment').selectOption('left');
  await expect.poll(()=>page.locator('#preview .page-content p:not(.by)').first().evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Garamond');
  await expect.poll(()=>page.locator('#preview .page-content p:not(.by)').first().evaluate(el=>getComputedStyle(el).lineHeight)).toBe('28.8px');
  await expect.poll(()=>page.locator('#preview .page-content p:not(.by)').first().evaluate(el=>getComputedStyle(el).textAlign)).toBe('left');
});


test('supports right-aligned paragraphs and selectable print margins in preview and exports',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await expect(page.locator('#alignment option[value="right"]')).toHaveCount(1);
  await expect(page.locator('#pageMargin')).toBeVisible();
  await page.locator('#alignment').selectOption('right');
  await page.locator('#pageMargin').selectOption('0.85');
  await expect.poll(()=>page.locator('#preview .page-content p:not(.by)').first().evaluate(el=>getComputedStyle(el).textAlign)).toBe('right');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export formatted HTML proof'}).click();
  const file=await download;
  const html=fs.readFileSync(await file.path(),'utf8');
  expect(html).toContain('text-align:right');
  expect(html).toContain('margin:.85in');
  await page.evaluate(()=>{window.print=()=>{};});
  await page.getByRole('button',{name:'Print / Save as PDF'}).click();
  await expect.poll(()=>page.locator('#orvania-print-page-size').evaluate(el=>el.textContent)).toContain('margin:.85in');
});


test('warns when preview content still overflows a selected book page',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.locator('#manuscript').fill('Chapter 1\n\n'+('UNBREAKABLECONTENT'.repeat(400)));
  await expect(page.locator('#fitWarning')).toBeVisible();
  await expect(page.locator('#fitWarning')).toContainText(/may be clipped|overflow/i);
  await expect(page.getByRole('button',{name:'Download interior PDF'})).toBeDisabled();
});

test('downloads an interior PDF using the selected trim size',async({page})=>{
  await openLocalPage(page,'interior-formatter.html');
  await page.evaluate(()=>{
    window.html2pdf=()=>({set(opts){window.__pdfOpts=opts;return this;},from(node){window.__pdfText=node.textContent;return this;},save(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['%PDF-test'],{type:'application/pdf'}));a.download='orvania-interior.pdf';a.click();}});
  });
  await page.locator('#trim').selectOption('6,9');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download interior PDF'}).click();
  expect((await download).suggestedFilename()).toBe('orvania-interior.pdf');
  await expect.poll(()=>page.evaluate(()=>window.__pdfOpts.jsPDF.format)).toEqual([6,9]);
});
