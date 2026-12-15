// Prepares dist/ for Azure App Service: writes .br and .gz siblings for
// compressible files and copies in server.js (see azure/server.js).
import fs from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { promisify } from 'util';
import { fileURLToPath } from 'url';

const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(HERE, '..', 'dist');
// Source maps are left out: only devtools fetch them, and server.js gzips on the fly.
const EXTENSIONS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.wasm', '.svg', '.txt', '.xml']);
const MIN_SIZE = 1024;

async function* walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(full);
    } else {
      yield full;
    }
  }
}

async function compress(file) {
  const data = await fs.readFile(file);
  const [br, gz] = await Promise.all([
    brotli(data, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length,
      },
    }),
    gzip(data, { level: 9 }),
  ]);
  // Only keep variants that are actually smaller.
  if (br.length < data.length) {
    await fs.writeFile(file + '.br', br);
  }
  if (gz.length < data.length) {
    await fs.writeFile(file + '.gz', gz);
  }
  return [data.length, Math.min(br.length, data.length)];
}

const files = [];
for await (const file of walk(DIST)) {
  if (EXTENSIONS.has(path.extname(file).toLowerCase())) {
    const { size } = await fs.stat(file);
    if (size >= MIN_SIZE) {
      files.push(file);
    }
  }
}

let before = 0;
let after = 0;
const queue = [...files];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const [raw, br] = await compress(queue.shift());
      before += raw;
      after += br;
    }
  })
);

await fs.copyFile(path.join(HERE, 'server.js'), path.join(DIST, 'server.js'));

const mb = n => (n / 1024 / 1024).toFixed(1) + ' MB';
console.log(`Precompressed ${files.length} files: ${mb(before)} -> ${mb(after)} (brotli)`);
console.log('Copied server.js. Azure startup command: node /home/site/wwwroot/server.js');
