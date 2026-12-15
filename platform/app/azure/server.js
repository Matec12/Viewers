// Static server for Azure App Service, replacing `pm2 serve --spa`.
// Copied into dist/ by azure/postbuild.mjs. Startup command:
//   node /home/site/wwwroot/server.js
//
// - Serves precompressed .br/.gz siblings (created at build time), falling
//   back to on-the-fly gzip for compressible files without one.
// - Caches content-hashed files for a year; everything else revalidates.
// - Falls back to index.html for client-side routes.
// No dependencies: only the dist folder is deployed, without node_modules.

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const PORT = process.env.PORT || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};
const COMPRESSIBLE = new Set([
  '.html', '.js', '.mjs', '.css', '.json', '.map', '.webmanifest', '.wasm', '.svg', '.txt', '.xml',
]);
// Must always revalidate so new deploys and config changes are picked up.
const NO_CACHE = new Set(['index.html', 'app-config.js', 'sw.js', 'init-service-worker.js', 'manifest.json']);
// Webpack output such as app.bundle.<hash>.js or <hash>.wasm.
const HASHED = /(^|[.-])[0-9a-f]{16,}\./;
const HIDDEN = new Set(['server.js']);

function statFile(file) {
  try {
    const stat = fs.statSync(file);
    return stat.isFile() ? stat : null;
  } catch (e) {
    return null;
  }
}

function resolve(urlPath) {
  const rel = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  const file = path.join(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    return null;
  }
  if (HIDDEN.has(rel) || rel.split(path.sep).some(part => part.startsWith('.'))) {
    return null;
  }
  for (const candidate of [file, path.join(file, 'index.html')]) {
    const stat = statFile(candidate);
    if (stat) {
      return { file: candidate, stat };
    }
  }
  return null;
}

function cacheControl(file) {
  const name = path.basename(file);
  if (NO_CACHE.has(name) || name.endsWith('.html')) {
    return 'no-cache';
  }
  if (HASHED.test(name)) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=0, must-revalidate';
}

function serve(req, res, file, stat) {
  const ext = path.extname(file).toLowerCase();
  const headers = {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl(file),
    'Last-Modified': stat.mtime.toUTCString(),
  };

  let encoding = null;
  let source = file;
  let size = stat.size;
  if (COMPRESSIBLE.has(ext)) {
    headers['Vary'] = 'Accept-Encoding';
    const accept = req.headers['accept-encoding'] || '';
    const brStat = /\bbr\b/.test(accept) && statFile(file + '.br');
    const gzStat = !brStat && /\bgzip\b/.test(accept) && statFile(file + '.gz');
    if (brStat) {
      [encoding, source, size] = ['br', file + '.br', brStat.size];
    } else if (gzStat) {
      [encoding, source, size] = ['gzip', file + '.gz', gzStat.size];
    } else if (/\bgzip\b/.test(accept) && stat.size > 1024) {
      encoding = 'gzip';
      size = null;
    }
  }

  const etag = `W/"${stat.size.toString(16)}-${stat.mtimeMs.toString(16)}-${encoding || 'id'}"`;
  headers['ETag'] = etag;
  if (encoding) {
    headers['Content-Encoding'] = encoding;
  }
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    return res.end();
  }
  if (size !== null) {
    headers['Content-Length'] = size;
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    return res.end();
  }

  const stream = fs.createReadStream(source);
  stream.on('error', () => res.destroy());
  if (encoding === 'gzip' && source === file) {
    stream.pipe(zlib.createGzip({ level: 6 })).pipe(res);
  } else {
    stream.pipe(res);
  }
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }

  let target;
  try {
    target = resolve(new URL(req.url, 'http://localhost').pathname);
  } catch (e) {
    res.writeHead(400);
    return res.end();
  }

  if (!target) {
    // Missing assets get a real 404 so the browser doesn't parse index.html
    // as JS; anything else is a client-side route.
    const ext = path.extname(req.url.split('?')[0]).toLowerCase();
    if (TYPES[ext] && ext !== '.html') {
      res.writeHead(404, { 'Cache-Control': 'no-cache' });
      return res.end();
    }
    const index = path.join(ROOT, 'index.html');
    target = { file: index, stat: statFile(index) };
  }

  serve(req, res, target.file, target.stat);
});

server.listen(PORT, () => console.log(`Serving ${ROOT} on port ${PORT}`));
