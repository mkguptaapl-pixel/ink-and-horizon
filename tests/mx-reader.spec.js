const { test, expect } = require('@playwright/test');
const zlib = require('node:zlib');

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeStoredZip(entries, method = 0) {
  const local = [], central = [];
  let offset = 0;
  const pairs = Array.isArray(entries) ? entries : Object.entries(entries);
  for (const [name, value] of pairs) {
    const nameBytes = Buffer.from(name);
    const data = Buffer.from(value);
    const packed = method === 8 ? zlib.deflateRawSync(data) : data;
    const crc = crc32(data);
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(packed.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBytes.length, 26);
    localHeader.writeUInt16LE(0, 28);
    local.push(localHeader, nameBytes, packed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(packed.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBytes.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    central.push(centralHeader, nameBytes);
    offset += localHeader.length + nameBytes.length + packed.length;
  }
  const centralBytes = Buffer.concat(central);
  const localBytes = Buffer.concat(local);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(pairs.length, 8);
  end.writeUInt16LE(pairs.length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(localBytes.length, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([localBytes, centralBytes, end]);
}

function sampleEpub() {
  return makeStoredZip({
    'mimetype': 'application/epub+zip',
    'META-INF/container.xml': '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'OEBPS/content.opf': '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Fixture Story</dc:title><dc:language>en</dc:language></metadata><manifest><item id="c1" href="chapter-one.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="chapter-two.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>',
    'OEBPS/chapter-one.xhtml': '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter One</title></head><body><h1>Chapter One</h1><p>This is a synthetic EPUB chapter for local reader testing.</p><p lang="hi">यह एक परीक्षण अध्याय है।</p><script>window.__epubInjected = true;</script></body></html>',
    'OEBPS/chapter-two.xhtml': '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter Two</title></head><body><h1>Chapter Two</h1><p>The next chapter renders without uploading the file.</p></body></html>'
  });
}

test.describe('ORVANIA MX Reader local prototype', () => {
  test('opens a synthetic EPUB, navigates chapters, and stores bookmarks and notes locally', async ({ page }) => {
    await page.goto('mx-reader.html');
    await page.locator('#bookFile').setInputFiles({
      name: 'fixture-story.epub',
      mimeType: 'application/epub+zip',
      buffer: sampleEpub(),
      lastModified: 1700000000000
    });

    await expect(page.locator('#chapterLabel')).toHaveText('Chapter One');
    await expect(page.getByText('This is a synthetic EPUB chapter for local reader testing.')).toBeVisible();
    await expect(page.getByText('यह एक परीक्षण अध्याय है।')).toBeVisible();
    await expect(page.locator('#epubPage script')).toHaveCount(0);
    expect(await page.evaluate(() => window.__epubInjected)).toBeUndefined();

    await page.getByRole('button', { name: 'Bookmark this chapter' }).click();
    await expect(page.locator('.bookmark-item')).toContainText('Chapter One');
    await page.locator('#readerNotes').fill('Remember this chapter for the editorial review.');
    await expect(page.locator('#notesStatus')).toContainText('Saved locally');

    await page.getByRole('button', { name: 'Next chapter' }).click();
    await expect(page.locator('#chapterLabel')).toHaveText('Chapter Two');
    await expect(page.getByText('The next chapter renders without uploading the file.')).toBeVisible();
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(page.locator('#chapterLabel')).toHaveText('Chapter One');
  });

  test('rejects unsupported file formats with a clear message', async ({ page }) => {
    await page.goto('mx-reader.html');
    await page.locator('#bookFile').setInputFiles({
      name: 'not-a-book.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an ebook')
    });
    await expect(page.getByRole('alert')).toContainText('Please choose an EPUB or PDF file');
  });
});

test('opens a PDF locally without uploading it', async ({ page }) => {
  await page.goto('mx-reader.html');
  await page.locator('#bookFile').setInputFiles({
    name: 'local-sample.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\\n% synthetic test PDF\\n')
  });
  await expect(page.locator('#pdfFrame')).toHaveAttribute('src', /^blob:/);
  await expect(page.locator('#formatLabel')).toContainText('PDF · browser viewer · local device');
  await expect(page.getByRole('button', { name: 'Close book' })).toBeEnabled();
});


test('rejects an oversized EPUB before reading its bytes into memory', async ({ page }) => {
  await page.goto('mx-reader.html');
  await page.evaluate(() => {
    const file = new File(['placeholder'], 'oversized.epub', { type: 'application/epub+zip' });
    Object.defineProperty(file, 'size', { configurable: true, value: 80 * 1024 * 1024 + 1 });
    file.arrayBuffer = () => { throw new Error('File bytes were read before the size check'); };
    const transfer = new DataTransfer();
    transfer.items.add(file);
    const input = document.querySelector('#bookFile');
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.getByRole('alert')).toContainText('smaller than 80 MB');
});


test('rejects EPUB entries whose actual expansion exceeds the safety limit', async ({ page }) => {
  await page.goto('mx-reader.html');
  const oversizedChapter = '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Oversized</title></head><body><p>' + 'A'.repeat(25 * 1024 * 1024 + 1) + '</p></body></html>';
  const archive = makeStoredZip({
    'mimetype': 'application/epub+zip',
    'META-INF/container.xml': '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'OEBPS/content.opf': '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Expansion test</dc:title></metadata><manifest><item id="c1" href="chapter.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>',
    'OEBPS/chapter.xhtml': oversizedChapter
  });
  const name = Buffer.from('OEBPS/chapter.xhtml');
  const centralNameOffset = archive.lastIndexOf(name);
  expect(centralNameOffset).toBeGreaterThan(46);
  archive.writeUInt32LE(1, centralNameOffset - 46 + 24);
  await page.locator('#bookFile').setInputFiles({ name: 'expansion-limit.epub', mimeType: 'application/epub+zip', buffer: archive });
  await expect(page.getByRole('alert')).toContainText('actual expanded content exceeds the prototype safety limit');
});


test('streams deflated EPUB entries and stops at the actual expansion limit', async ({ page }) => {
  await page.goto('mx-reader.html');
  const oversizedChapter = '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Oversized</title></head><body><p>' + 'B'.repeat(25 * 1024 * 1024 + 1) + '</p></body></html>';
  const archive = makeStoredZip({
    'mimetype': 'application/epub+zip',
    'META-INF/container.xml': '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'OEBPS/content.opf': '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Deflate expansion test</dc:title></metadata><manifest><item id="c1" href="chapter.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>',
    'OEBPS/chapter.xhtml': oversizedChapter
  }, 8);
  const name = Buffer.from('OEBPS/chapter.xhtml');
  const centralNameOffset = archive.lastIndexOf(name);
  expect(centralNameOffset).toBeGreaterThan(46);
  archive.writeUInt32LE(1, centralNameOffset - 46 + 24);
  await page.locator('#bookFile').setInputFiles({ name: 'deflated-expansion-limit.epub', mimeType: 'application/epub+zip', buffer: archive });
  await expect(page.getByRole('alert')).toContainText('actual expanded content exceeds the prototype safety limit');
});


test('rejects EPUB entries whose stored size disagrees with the ZIP directory', async ({ page }) => {
  await page.goto('mx-reader.html');
  const archive = sampleEpub();
  const name = Buffer.from('OEBPS/chapter-one.xhtml');
  const centralNameOffset = archive.lastIndexOf(name);
  expect(centralNameOffset).toBeGreaterThan(46);
  archive.writeUInt32LE(1, centralNameOffset - 46 + 24);
  await page.locator('#bookFile').setInputFiles({ name: 'mismatched-entry.epub', mimeType: 'application/epub+zip', buffer: archive });
  await expect(page.getByRole('alert')).toContainText('entry size does not match its ZIP directory');
});

test('rejects EPUB archives whose combined declared expansion exceeds 100 MB while each entry stays below 25 MB', async ({ page }) => {
  await page.goto('mx-reader.html');
  const chapterSize = 20 * 1024 * 1024;
  const chapterIds = Array.from({ length: 5 }, (_, i) => 'c' + (i + 1));
  const manifest = chapterIds.map((id, i) => '<item id="' + id + '" href="chapter-' + (i + 1) + '.xhtml" media-type="application/xhtml+xml"/>').join('');
  const spine = chapterIds.map(id => '<itemref idref="' + id + '"/>').join('');
  const entries = {
    'mimetype': 'application/epub+zip',
    'META-INF/container.xml': '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'OEBPS/content.opf': '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Cumulative directory limit test</dc:title></metadata><manifest>' + manifest + '</manifest><spine>' + spine + '</spine></package>'
  };
  for (let i = 0; i < chapterIds.length; i++) {
    entries['OEBPS/chapter-' + (i + 1) + '.xhtml'] =
      '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter ' + (i + 1) + '</title></head><body><p>' +
      String.fromCharCode(65 + i).repeat(chapterSize) + '</p></body></html>';
  }
  const archive = makeStoredZip(entries, 8);
  await page.locator('#bookFile').setInputFiles({
    name: 'cumulative-directory-limit.epub',
    mimeType: 'application/epub+zip',
    buffer: archive
  });
  await expect(page.getByRole('alert')).toContainText('expands beyond the prototype safety limit (25 MB per entry / 100 MB total)');
});



test('rejects EPUB archives whose central directory offset points outside the file', async ({ page }) => {
  await page.goto('mx-reader.html');
  const archive = sampleEpub();
  const eocdOffset = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  expect(eocdOffset).toBeGreaterThan(0);
  archive.writeUInt32LE(archive.length + 128, eocdOffset + 16);
  await page.locator('#bookFile').setInputFiles({
    name: 'invalid-directory-offset.epub',
    mimeType: 'application/epub+zip',
    buffer: archive
  });
  await expect(page.getByRole('alert')).toContainText('The EPUB archive directory is damaged.');
});


test('rejects EPUB entries when the local filename differs from the central directory', async ({ page }) => {
  await page.goto('mx-reader.html');
  const archive = sampleEpub();
  const localName = Buffer.from('META-INF/container.xml');
  const localNameOffset = archive.indexOf(localName);
  expect(localNameOffset).toBeGreaterThan(30);
  archive[localNameOffset] = 'X'.charCodeAt(0);
  await page.locator('#bookFile').setInputFiles({
    name: 'local-central-name-mismatch.epub',
    mimeType: 'application/epub+zip',
    buffer: archive
  });
  await expect(page.getByRole('alert')).toContainText('The EPUB local file entry does not match its directory.');
});


test('rejects duplicate ZIP entry names instead of silently selecting one copy', async ({ page }) => {
  await page.goto('mx-reader.html');
  const archive = makeStoredZip([
    ['mimetype', 'application/epub+zip'],
    ['META-INF/container.xml', '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>'],
    ['OEBPS/content.opf', '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf"><manifest/><spine/></package>'],
    ['OEBPS/content.opf', '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf"><manifest/><spine/></package>']
  ]);
  await page.locator('#bookFile').setInputFiles({
    name: 'duplicate-entry.epub',
    mimeType: 'application/epub+zip',
    buffer: archive
  });
  await expect(page.getByRole('alert')).toContainText('duplicate file names');
});

test('rejects EPUB manifest paths that escape the archive root', async ({ page }) => {
  await page.goto('mx-reader.html');
  const archive = sampleEpub();
  const opf = Buffer.from('OEBPS/content.opf');
  const opfOffset = archive.indexOf(opf);
  expect(opfOffset).toBeGreaterThan(0);
  const oldHref = Buffer.from('chapter-one.xhtml');
  const hrefOffset = archive.indexOf(oldHref, opfOffset);
  expect(hrefOffset).toBeGreaterThan(opfOffset);
  archive.write('..%2F..%2Foutside.xhtml', hrefOffset, 'utf8');
  await page.locator('#bookFile').setInputFiles({
    name: 'path-traversal.epub',
    mimeType: 'application/epub+zip',
    buffer: archive
  });
  await expect(page.getByRole('alert')).toContainText('unsafe path');
});
