import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPreview } from '../scripts/build-preview.mjs';

function fixture() {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'orvania-preview-'));
  fs.mkdirSync(path.join(rootDir, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(rootDir, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(rootDir, 'index.html'), `<!doctype html>
<html><head>
<link rel="canonical" href="https://orvaniaglobal.com/">
<meta property="og:url" content="https://orvaniaglobal.com/">
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="supabase-config.js"></script>
</head><body><main><form id="submissionForm"><button type="submit">Send</button><p role="status"></p></form></main></body></html>`);
  fs.writeFileSync(path.join(rootDir, 'author-account.html'), `<!doctype html>
<html><head><script src="author-auth-config.js"></script></head><body>
<form id="signupForm"><button type="submit">Create account</button></form>
</body></html>`);
  fs.writeFileSync(path.join(rootDir, 'admin.html'), '<html><body>Private admin portal</body></html>');
  fs.writeFileSync(path.join(rootDir, 'supabase-config.js'), 'window.ORVANIA_SUPABASE_CONFIG = { url: "https://production.supabase.co" };');
  fs.writeFileSync(path.join(rootDir, 'author-auth-config.js'), 'window.ORVANIA_AUTHOR_AUTH_CONFIG = { enabled: true };');
  fs.writeFileSync(path.join(rootDir, 'CNAME'), 'orvaniaglobal.com');
  fs.writeFileSync(path.join(rootDir, 'docs', 'private-plan.md'), 'Do not publish');
  fs.writeFileSync(path.join(rootDir, 'assets', 'orvania-logo.svg'), '<svg></svg>');
  return rootDir;
}

test('preview build copies public pages and assets but excludes admin and repository internals', () => {
  const rootDir = fixture();
  try {
    const outputDir = buildPreview({ rootDir });
    assert.equal(fs.existsSync(path.join(outputDir, 'index.html')), true);
    assert.equal(fs.existsSync(path.join(outputDir, 'author-account.html')), true);
    assert.equal(fs.existsSync(path.join(outputDir, 'assets', 'orvania-logo.svg')), true);
    for (const excluded of ['admin.html', 'supabase-config.js', 'author-auth-config.js', 'CNAME', 'docs']) {
      assert.equal(fs.existsSync(path.join(outputDir, excluded)), false, excluded + ' must not be published');
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('preview HTML removes production metadata and Supabase SDK/config references', () => {
  const rootDir = fixture();
  try {
    const outputDir = buildPreview({ rootDir });
    const html = fs.readFileSync(path.join(outputDir, 'index.html'), 'utf8');
    assert.doesNotMatch(html, /orvaniaglobal\.com/i);
    assert.doesNotMatch(html, /supabase-config\.js|supabase-js@2|production\.supabase\.co/i);
    assert.match(html, /name=["']robots["'] content=["']noindex,nofollow["']/i);
    assert.match(html, /ORVANIA TEST PREVIEW/i);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('preview blocks form submissions and Supabase network requests', () => {
  const rootDir = fixture();
  try {
    const outputDir = buildPreview({ rootDir });
    const html = fs.readFileSync(path.join(outputDir, 'index.html'), 'utf8');
    assert.match(html, /addEventListener\(['"]submit['"][\s\S]*true\)/);
    assert.match(html, /stopImmediatePropagation/);
    assert.match(html, /supabase\.co/);
    assert.match(html, /Form submissions are disabled in this test preview/);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('author authentication config is replaced with a disabled preview stub', () => {
  const rootDir = fixture();
  try {
    const outputDir = buildPreview({ rootDir });
    const html = fs.readFileSync(path.join(outputDir, 'author-account.html'), 'utf8');
    assert.doesNotMatch(html, /author-auth-config\.js/);
    assert.match(html, /ORVANIA_AUTHOR_AUTH_CONFIG/);
    assert.match(html, /enabled:false/);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('actual repository produces a public-only preview tree with no live integrations', () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const outputDir = buildPreview({ rootDir: repoRoot });
  try {
    assert.equal(fs.existsSync(path.join(outputDir, 'index.html')), true);
    assert.equal(fs.existsSync(path.join(outputDir, 'assets', 'orvania-logo.svg')), true);
    for (const excluded of ['admin.html', 'supabase-config.js', 'author-auth-config.js', 'CNAME', 'docs', 'supabase', 'services', 'tests']) {
      assert.equal(fs.existsSync(path.join(outputDir, excluded)), false, excluded + ' must not be published');
    }
    const htmlPages = fs.readdirSync(outputDir).filter((name) => name.endsWith('.html'));
    assert.ok(htmlPages.length >= 15, 'expected the current public pages and studio prototypes');
    for (const page of htmlPages) {
      const html = fs.readFileSync(path.join(outputDir, page), 'utf8');
      assert.match(html, /name=["']robots["'] content=["']noindex,nofollow["']/i, page);
      assert.match(html, /ORVANIA TEST PREVIEW/i, page);
      assert.match(html, /orvania-preview-runtime/, page);
      assert.match(html, /Content-Security-Policy/i, page);
      assert.match(html, /script-src ['\"]self['\"] ['\"]unsafe-inline['\"]/i, page);
      assert.doesNotMatch(html, /script-src[^>]*https:/i, page);
      assert.doesNotMatch(html, /<script[^>]+src=["'][^"']*(?:supabase-js|supabase-config\.js|author-auth-config\.js)/i, page);
      assert.doesNotMatch(html, /<link[^>]+rel=["']canonical["']/i, page);
      assert.doesNotMatch(html, /<meta[^>]+property=["']og:url["']/i, page);
    }
    const authorAccount = fs.readFileSync(path.join(outputDir, 'author-account.html'), 'utf8');
    assert.match(authorAccount, /enabled:false/);
    const homepage = fs.readFileSync(path.join(outputDir, 'index.html'), 'utf8');
    assert.match(homepage, /Form submissions are disabled in this test preview/);
    assert.match(homepage, /supabase\.co/);
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});


test('preview refuses a symlinked public page source', () => {
  const rootDir = fixture();
  const outside = path.join(path.dirname(rootDir), path.basename(rootDir) + '-outside.html');
  try {
    fs.writeFileSync(outside, '<html><body>outside runner file</body></html>');
    fs.rmSync(path.join(rootDir, 'index.html'));
    fs.symlinkSync(outside, path.join(rootDir, 'index.html'));
    assert.throws(() => buildPreview({ rootDir }), /symbolic link/i);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
    fs.rmSync(outside, { force: true });
  }
});

test('preview refuses symlinks inside public assets', () => {
  const rootDir = fixture();
  const outside = path.join(path.dirname(rootDir), path.basename(rootDir) + '-outside.svg');
  try {
    fs.writeFileSync(outside, '<svg>outside runner file</svg>');
    fs.symlinkSync(outside, path.join(rootDir, 'assets', 'leaked.svg'));
    assert.throws(() => buildPreview({ rootDir }), /symbolic link/i);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
    fs.rmSync(outside, { force: true });
  }
});

test('preview refuses a symlinked assets directory', () => {
  const rootDir = fixture();
  const outside = path.join(path.dirname(rootDir), path.basename(rootDir) + '-outside-assets');
  try {
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, 'leaked.svg'), '<svg>outside runner file</svg>');
    fs.rmSync(path.join(rootDir, 'assets'), { recursive: true, force: true });
    fs.symlinkSync(outside, path.join(rootDir, 'assets'), 'dir');
    assert.throws(() => buildPreview({ rootDir }), /symbolic link/i);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});
