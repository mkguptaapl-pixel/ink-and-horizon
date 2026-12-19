import http from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const assetsRootPath = path.join(root, 'assets');
const host = '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const PUBLIC_ROOT_FILES = new Set([
  'index.html',
  'publishing-services.html',
  '3d-book-studio.html',
  '404.html',
  'admin.html',
  'robots.txt',
  'sitemap.xml'
]);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf'
};

function respondNotFound(response) {
  response.writeHead(404, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  }).end('Not Found');
}

const server = http.createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method || '')) {
    response.writeHead(405, { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' }).end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url || '/', `http://${host}:${port}`).pathname);
  } catch {
    response.writeHead(400, { 'Cache-Control': 'no-store' }).end('Bad Request');
    return;
  }

  if (pathname.includes(String.fromCharCode(0)) || pathname.includes(String.fromCharCode(92))) {
    respondNotFound(response);
    return;
  }

  const withoutLeadingSlash = pathname[0] === '/' ? pathname.slice(1) : pathname;
  const relativePath = withoutLeadingSlash || 'index.html';
  const segments = relativePath.split('/');
  if (segments.some(segment => !segment || segment === '..' || segment === '.' || segment.startsWith('.'))) {
    respondNotFound(response);
    return;
  }

  const isPublicRootFile = PUBLIC_ROOT_FILES.has(relativePath);
  const isAssetFile = segments[0] === 'assets' && segments.length > 1;
  if (!isPublicRootFile && !isAssetFile) {
    respondNotFound(response);
    return;
  }

  const filePath = path.resolve(root, relativePath);
  if (filePath !== root && !filePath.startsWith(root + path.sep)) {
    respondNotFound(response);
    return;
  }
  if (!existsSync(filePath)) {
    respondNotFound(response);
    return;
  }

  let resolvedPath;
  try {
    resolvedPath = realpathSync(filePath);
    if (isAssetFile) {
      const assetsRoot = realpathSync(assetsRootPath);
      if (assetsRoot !== assetsRootPath || !assetsRoot.startsWith(root + path.sep) ||
          (resolvedPath !== assetsRoot && !resolvedPath.startsWith(assetsRoot + path.sep))) {
        respondNotFound(response);
        return;
      }
    } else if (resolvedPath !== filePath) {
      respondNotFound(response);
      return;
    }
  } catch {
    respondNotFound(response);
    return;
  }

  if (!statSync(resolvedPath).isFile()) {
    respondNotFound(response);
    return;
  }

  response.writeHead(200, {
    'Content-Type': mimeTypes[path.extname(resolvedPath).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  if (request.method === 'HEAD') response.end();
  else createReadStream(resolvedPath).pipe(response);
});

server.listen(port, host, () => {
  process.stdout.write('ORVANIA local test server listening on http://' + host + ':' + port + String.fromCharCode(10));
});
