import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_FILES = ['index.html', 'publishing-services.html', '404.html', '3d-book-studio.html'];

const STYLE = `<style id="orvania-preview-style">
#orvania-preview-banner{position:relative;z-index:2147483000;background:#8b2f24;color:#fff;padding:10px 14px;text-align:center;font:700 12px/1.4 Arial,sans-serif;letter-spacing:1px}
</style>`;

const RUNTIME = `<script id="orvania-preview-runtime">
(() => {
  'use strict';
  const blocked = (value) => {
    try {
      const raw = typeof value === 'string' ? value : value && value.url;
      const host = new URL(raw, location.href).hostname.toLowerCase();
      return host === 'supabase.co' || host.endsWith('.supabase.co') ||
        host === 'supabase.in' || host.endsWith('.supabase.in');
    } catch { return false; }
  };
  document.addEventListener('submit', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => blocked(input)
    ? Promise.reject(new Error('Supabase access is disabled in this test preview.'))
    : nativeFetch(input, init);
  const nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (blocked(url)) throw new Error('Supabase access is disabled in this test preview.');
    return nativeOpen.call(this, method, url, ...rest);
  };
  if (navigator.sendBeacon) {
    const nativeBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => blocked(url) ? false : nativeBeacon(url, data);
  }
  const isLocalCoverPicker = (input) =>
    location.pathname.endsWith('/3d-book-studio.html') && input.id === 'coverImageInput';
  const disableUnsafeControls = (root) => {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if ((root.matches('input[type="file"]') && !isLocalCoverPicker(root)) ||
        root.matches('form button[type="submit"], form input[type="submit"]')) root.disabled = true;
    root.querySelectorAll('input[type="file'], form button[type="submit"], form input[type="submit"]')
      .forEach(input => {
        if ((input.matches('input[type="file"]') && !isLocalCoverPicker(input)) ||
            input.matches('form button[type="submit"], form input[type="submit"]')) input.disabled = true;
      });
  };
  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) disableUnsafeControls(node);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => disableUnsafeControls(document.documentElement), { once: true });
})();
</script>`;

function assertNoSymlinks(target) {
  const entry = fs.lstatSync(target);
  if (entry.isSymbolicLink()) {
    throw new Error('Preview source must not contain a symbolic link: ' + target);
  }
  if (entry.isDirectory()) {
    for (const child of fs.readdirSync(target)) {
      assertNoSymlinks(path.join(target, child));
    }
  }
}

function sanitize(html) {
  let result = html
    .replace(/<script\b[^>]*src=["'][^"']*(?:supabase-js|supabase-config\.js|author-auth-config\.js)[^"']*["'][^>]*>\s*<\/script>/gi, '')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '')
    .replace(/<meta\b[^>]*property=["']og:url["'][^>]*>/gi, '')
    .replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi, '')
    .replace(/<a\b(?=[^>]*\bhref=["'](?:\.\/)?admin\.html(?:[?#][^"']*)?["'])[^>]*>[\s\S]*?<\/a>/gi, '');
  result = result.replace(/<head\b[^>]*>/i, match => match + '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' data:; img-src \'self\' data: https:; style-src \'self\' \'unsafe-inline\' https://fonts.googleapis.com; font-src \'self\' data: https://fonts.gstatic.com; script-src \'self\' \'unsafe-inline\'; connect-src \'self\'; form-action \'none\'; frame-src \'none\'; object-src \'none\'; base-uri \'self\'">' + STYLE + '<meta name="robots" content="noindex,nofollow">' + RUNTIME);
  result = result.replace(/(<body\b[^>]*>)/i, '$1<div id="orvania-preview-banner" role="note">ORVANIA TEST PREVIEW · NON-PRODUCTION · FOR REVIEW ONLY</div>');
  return result;
}

export function buildPreview({ rootDir, outputDir } = {}) {
  const root = path.resolve(rootDir || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  const output = path.resolve(outputDir || path.join(root, 'dist-preview'));
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error('Preview root must not be a symbolic link.');
  if (output !== path.join(root, 'dist-preview')) throw new Error('Preview output must be the repository-local dist-preview directory.');
  if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error('Source directory must contain index.html.');

  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });
  let copied = 0;
  for (const file of PUBLIC_FILES) {
    const source = path.join(root, file);
    if (!fs.existsSync(source)) continue;
    assertNoSymlinks(source);
    if (!fs.statSync(source).isFile()) continue;
    fs.writeFileSync(path.join(output, file), sanitize(fs.readFileSync(source, 'utf8')));
    copied += 1;
  }
  if (!fs.existsSync(path.join(output, 'index.html'))) throw new Error('Preview build did not produce index.html.');
  const assets = path.join(root, 'assets');
  if (fs.existsSync(assets)) {
    assertNoSymlinks(assets);
    if (fs.statSync(assets).isDirectory()) {
      fs.cpSync(assets, path.join(output, 'assets'), { recursive: true });
    }
  }
  process.stdout.write('ORVANIA isolated mainline preview built: ' + copied + ' public pages.\n');
  return output;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildPreview();
