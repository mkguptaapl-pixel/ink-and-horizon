import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_PAGES = [
  'index.html', 'publishing-services.html', 'privacy.html', '404.html',
  'author-account.html', 'author-dashboard.html',
  '3d-book-preview-studio.html', 'ai-editorial-review-studio.html',
  'audio-production-studio.html', 'author-finance-workspace.html',
  'author-project-contract-workflow.html', 'book-trailer-video-studio.html',
  'cover-design-studio.html', 'editorial-readiness-studio.html',
  'help-support-center.html', 'interior-formatting-studio.html',
  'marketing-distribution-growth-studio.html', 'print-inventory-fulfilment-studio.html',
  'production-studio.html', 'reader-bookshop-library.html',
  'rights-translation-localization-studio.html', 'sales-royalty-analytics-studio.html'
];

const PREVIEW_CSP = \`<meta http-equiv="Content-Security-Policy" content="default-src 'self' data:; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-src 'none'; object-src 'none'; base-uri 'self'">\`;

const PREVIEW_STYLE = `<style id="orvania-preview-style">
#orvania-preview-banner{position:relative;z-index:2147483000;background:#8b2f24;color:#fff;padding:9px 14px;text-align:center;font:700 11px/1.45 Arial,sans-serif;letter-spacing:1.1px;text-transform:uppercase}
#orvania-preview-feedback{position:fixed;z-index:2147483001;right:14px;bottom:14px;max-width:min(420px,calc(100vw - 28px));padding:12px 15px;border-radius:8px;background:#10232b;color:#fff;font:600 12px/1.5 Arial,sans-serif;box-shadow:0 8px 28px #0003}
#orvania-preview-feedback[hidden]{display:none}
</style>`;

const PREVIEW_RUNTIME = `<script id="orvania-preview-runtime">
(() => {
  'use strict';
  const message = 'Form submissions are disabled in this test preview.';
  const isSupabaseUrl = (value) => {
    try {
      const raw = typeof value === 'string' ? value : value && value.url;
      const hostname = new URL(raw, window.location.href).hostname.toLowerCase();
      return hostname === 'supabase.co' || hostname.endsWith('.supabase.co') ||
        hostname === 'supabase.in' || hostname.endsWith('.supabase.in');
    } catch { return false; }
  };
  const feedback = () => document.getElementById('orvania-preview-feedback');
  document.addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const form = event.target;
    const localStatus = form.querySelector('[role="status"], .status, .file-status, .form-note');
    if (localStatus) localStatus.textContent = message;
    const notice = feedback();
    if (notice) { notice.textContent = message; notice.hidden = false; }
  }, true);

  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (isSupabaseUrl(input)) return Promise.reject(new Error('Supabase network access is disabled in preview.'));
    return originalFetch(input, init);
  };

  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (isSupabaseUrl(url)) throw new Error('Supabase network access is disabled in preview.');
    return originalOpen.call(this, method, url, ...rest);
  };

  if (navigator.sendBeacon) {
    const originalBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => isSupabaseUrl(url) ? false : originalBeacon(url, data);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('input[type="file"]').forEach((input) => {
      input.disabled = true;
      input.title = 'File uploads are disabled in this test preview.';
    });
    document.querySelectorAll('form button[type="submit"], form input[type="submit"]').forEach((button) => {
      button.disabled = true;
    });
  }, { once: true });
})();
</script>`;

function assertNoSymlinks(target) {
  const entry = fs.lstatSync(target);
  if (entry.isSymbolicLink()) throw new Error('Preview source must not contain a symbolic link: ' + target);
  if (entry.isDirectory()) {
    for (const child of fs.readdirSync(target)) assertNoSymlinks(path.join(target, child));
  }
}

function copyPublicAssets(sourceDir, targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const source = path.join(sourceDir, entry.name);
    const target = path.join(targetDir, entry.name);
    const stat = fs.lstatSync(source);
    if (stat.isSymbolicLink()) throw new Error('Preview assets must not contain symbolic links: ' + entry.name);
    if (stat.isDirectory()) copyPublicAssets(source, target);
    else if (stat.isFile()) fs.copyFileSync(source, target);
    else throw new Error('Preview assets may contain only regular files and directories: ' + entry.name);
  }
}

function sanitizeHtml(html) {
  let output = html
    .replace(/<script\b[^>]*src=["'][^"']*(?:supabase-js|supabase-config\.js|author-auth-config\.js)[^"']*["'][^>]*>\s*<\/script>/gi, '')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '')
    .replace(/<meta\b[^>]*property=["']og:url["'][^>]*>/gi, '')
    .replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi, '')
    .replace(/https?:\/\/orvaniaglobal\.com\/?/gi, './')
    .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2/gi, 'about:blank');

  const authStub = '<script>window.ORVANIA_AUTHOR_AUTH_CONFIG=Object.freeze({enabled:false,projectRef:"",url:"",publishableKey:""});window.ORVANIA_SUPABASE_CONFIG=undefined;</script>';
  output = output.replace(/<head\b[^>]*>/i, match => match + PREVIEW_CSP + PREVIEW_STYLE + '<meta name="robots" content="noindex,nofollow">' + authStub);

  const banner = '<div id="orvania-preview-banner" role="note">ORVANIA TEST PREVIEW · NON-PRODUCTION · FOR REVIEW ONLY</div><div id="orvania-preview-feedback" role="status" aria-live="polite" hidden></div>';
  output = output.replace(/(<body\b[^>]*>)/i, '$1' + banner);
  output = output.replace(/<\/body>/i, PREVIEW_RUNTIME + '</body>');
  return output;
}

export function buildPreview({ rootDir, outputDir } = {}) {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const root = path.resolve(rootDir || path.join(scriptDir, '..'));
  const output = path.resolve(outputDir || path.join(root, 'dist-preview'));
  const expectedOutput = path.join(root, 'dist-preview');
  if (output !== expectedOutput) throw new Error('Preview output must be the repository-local dist-preview directory.');
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error('Preview root must not be a symbolic link.');
  if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error('The source directory must contain index.html.');

  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });
  let copiedPages = 0;

  for (const page of PUBLIC_PAGES) {
    const source = path.join(root, page);
    if (!fs.existsSync(source)) continue;
    assertNoSymlinks(source);
    if (!fs.statSync(source).isFile()) continue;
    fs.writeFileSync(path.join(output, page), sanitizeHtml(fs.readFileSync(source, 'utf8')));
    copiedPages += 1;
  }

  const assets = path.join(root, 'assets');
  if (fs.existsSync(assets)) {
    assertNoSymlinks(assets);
    if (fs.statSync(assets).isDirectory()) copyPublicAssets(assets, path.join(output, 'assets'));
  }
  if (!fs.existsSync(path.join(output, 'index.html'))) throw new Error('Preview build did not produce index.html.');

  process.stdout.write(`ORVANIA isolated preview built: ${copiedPages} public pages in dist-preview\n`);
  return output;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) buildPreview();
