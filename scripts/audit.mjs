import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const text = (file) => readFileSync('dist/' + file, 'utf8');
const files = readdirSync('dist').sort();
const worker = text('sw.js');
const hashes = JSON.parse(worker.match(/const shell = (\{.*\})/)[1]);
const hash = async (data) =>
  Buffer.from(await webcrypto.subtle.digest('SHA-256', data)).toString('hex');
assert.deepEqual(
  Object.keys(hashes),
  files.filter((f) => f !== 'sw.js'),
);
const expected = await hash(
  Buffer.from(readFileSync('scripts/worker.js', 'utf8') + JSON.stringify(hashes)),
);
assert(worker.includes("'" + expected + "'"));
for (const [file, checksum] of Object.entries(hashes)) {
  assert.equal(await hash(readFileSync('dist/' + file)), checksum, file);
}
for (const file of ['app.js', 'sw.js']) execFileSync(process.execPath, ['--check', 'dist/' + file]);
const manifest = JSON.parse(text('manifest.webmanifest'));
for (const k of ['start_url', 'id', 'scope']) assert.equal(manifest[k], './');
assert.equal(manifest.display, 'standalone');
assert(manifest.name && manifest.short_name);
for (const icon of manifest.icons) {
  const bytes = readFileSync('dist/' + icon.src);
  assert.equal(bytes.readUInt32BE(16) + 'x' + bytes.readUInt32BE(20), icon.sizes);
  assert.equal(icon.type, 'image/png');
}
assert.deepEqual(
  manifest.icons.map((icon) => icon.sizes),
  ['192x192', '512x512'],
);
for (const ref of [
  ...Array.from(text('index.html').matchAll(/(?:src|href)="([^"]+)"/g), (m) => m[1]),
  ...Array.from(text('app.css').matchAll(/url\(["']?([^"')]+)/g), (m) => m[1]),
  ...manifest.icons.map((i) => i.src),
]) {
  assert(
    !ref.startsWith('/') && hashes[ref.replace(/^\.\//, '')],
    'Missing or external reference ' + ref,
  );
}
console.log('Verified release, exact shell coverage, asset paths, digests, icons and manifest.');
