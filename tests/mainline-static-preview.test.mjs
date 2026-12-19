import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildPreview } from '../scripts/build-mainline-preview.mjs';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orvania-mainline-preview-'));
  fs.mkdirSync(path.join(root, 'assets'));
  fs.writeFileSync(path.join(root, 'index.html'), '<html><head><script>window.previewProbe = true;</script><link rel="canonical" href="https://orvaniaglobal.com/"><script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script src="supabase-config.js"></script></head><body><a href="publishing-services.html">Services</a><a href="assets/logo.svg">Logo</a><a href="admin.html">Admin portal</a><form><input type="file"><button type="submit">Send</button></form></body></html>');
  fs.writeFileSync(path.join(root, 'publishing-services.html'), '<html><head></head><body><h1>Services</h1></body></html>');
  fs.writeFileSync(path.join(root, '404.html'), '<html><head></head><body>Not found</body></html>');
  fs.writeFileSync(path.join(root, 'admin.html'), '<html>Private admin</html>');
  fs.writeFileSync(path.join(root, 'supabase-config.js'), 'secret config');
  fs.writeFileSync(path.join(root, 'assets', 'logo.svg'), '<svg/>');
  return root;
}

test('preview copies only explicitly public pages and assets', () => {
  const root = fixture();
  try {
    const out = buildPreview({ rootDir: root });
    for (const file of ['index.html', 'publishing-services.html', '404.html', 'assets/logo.svg']) assert.ok(fs.existsSync(path.join(out, file)), file);
    for (const file of ['admin.html', 'supabase-config.js']) assert.equal(fs.existsSync(path.join(out, file)), false, file);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('preview removes production metadata and Supabase script references', () => {
  const root = fixture();
  try {
    const out = buildPreview({ rootDir: root });
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.doesNotMatch(html, /orvaniaglobal\.com|supabase-js|supabase-config\.js/i);
    assert.match(html, /noindex,nofollow/);
    assert.match(html, /Content-Security-Policy/);
    assert.match(html, /connect-src ['\"]self['\"]/);
    assert.match(html, /script-src ['\"]self['\"] ['\"]unsafe-inline['\"]/);
    assert.doesNotMatch(html, /script-src[^>]*https:/i, 'preview must not allow arbitrary external scripts');
    assert.match(html, /TEST PREVIEW/);
    assert.ok(html.indexOf('orvania-preview-runtime') < html.indexOf('previewProbe'), 'guards must load before page scripts');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('preview disables forms, file uploads and Supabase network calls', () => {
  const root = fixture();
  try {
    const out = buildPreview({ rootDir: root });
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(html, /stopImmediatePropagation/);
    assert.match(html, /input\[type="file"\]/);
    assert.match(html, /supabase\.co/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('preview refuses output outside the repository dist-preview directory', () => {
  const root = fixture();
  try {
    assert.throws(() => buildPreview({ rootDir: root, outputDir: os.tmpdir() }), /repository-local dist-preview/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('preview removes navigation to private pages that are excluded from the artifact', () => {
  const root = fixture();
  try {
    const out = buildPreview({ rootDir: root });
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.doesNotMatch(html, /href=[\"'](?:\.\/)?admin\.html(?:[?#][^\"']*)?[\"']/i);
    const localLinks = [...html.matchAll(/\bhref=[\"']([^\"']+)[\"']/gi)].map(match => match[1]).filter(href => !href.startsWith('#') && !/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(href));
    for (const href of localLinks) {
      const target = path.resolve(out, href.replace(/^\/+/, '').split(/[?#]/, 1)[0]);
      assert.ok(target.startsWith(out + path.sep) && fs.existsSync(target), 'broken preview link: ' + href);
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});


test('preview refuses a symlinked public page source', () => {
  const root = fixture();
  const outside = path.join(path.dirname(root), path.basename(root) + '-outside.html');
  try {
    fs.writeFileSync(outside, '<html><body>outside runner file</body></html>');
    fs.rmSync(path.join(root, 'index.html'));
    fs.symlinkSync(outside, path.join(root, 'index.html'));
    assert.throws(() => buildPreview({ rootDir: root }), /symbolic link/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { force: true });
  }
});

test('preview refuses symlinks anywhere inside the public assets tree', () => {
  const root = fixture();
  const outside = path.join(path.dirname(root), path.basename(root) + '-outside.svg');
  try {
    fs.writeFileSync(outside, '<svg>outside runner file</svg>');
    fs.symlinkSync(outside, path.join(root, 'assets', 'leaked.svg'));
    assert.throws(() => buildPreview({ rootDir: root }), /symbolic link/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { force: true });
  }
});

test('preview refuses a symlinked assets directory', () => {
  const root = fixture();
  const outside = path.join(path.dirname(root), path.basename(root) + '-outside-assets');
  try {
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, 'leaked.svg'), '<svg>outside runner file</svg>');
    fs.rmSync(path.join(root, 'assets'), { recursive: true, force: true });
    fs.symlinkSync(outside, path.join(root, 'assets'), 'dir');
    assert.throws(() => buildPreview({ rootDir: root }), /symbolic link/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});
