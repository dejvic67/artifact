// Prepares the site for Cloudflare: copies what visitors may get into dist and splits builds, because
// Cloudflare takes files only up to 25 MiB. worker.js puts them together again under their old address.
import {closeSync, cpSync, mkdirSync, openSync, readSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';

const PART = 20 * 1024 * 1024;
const PRIVATE = new Set(['README.md', 'service', 'cloudflare', 'wrangler.json', 'dist', 'node_modules']);

rmSync('dist', {recursive: true, force: true});
mkdirSync('dist');
const big = {};
for (const name of readdirSync('.')) {
  if (name.startsWith('.') || PRIVATE.has(name)) continue;
  const {size} = statSync(name);
  if (size <= PART) {
    cpSync(name, 'dist/' + name, {recursive: true});
    continue;
  }
  mkdirSync('dist/parts/' + name, {recursive: true});
  const file = openSync(name), buffer = Buffer.alloc(PART);
  for (let i = 0, at = 0; at < size; i++) {
    const read = readSync(file, buffer, 0, PART, at);
    writeFileSync(`dist/parts/${name}/${i}`, buffer.subarray(0, read));
    at += read;
  }
  closeSync(file);
  big['/' + name] = size;
}
writeFileSync('cloudflare/big-files.json', JSON.stringify({part: PART, sizes: big}));
console.log('Split:', big);
