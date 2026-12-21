import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  unlinkSync,
} from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
mkdirSync(dist, { recursive: true });
// Only touch generated release files in the designated output directory.
for (const file of readdirSync(dist)) {
  if (
    /^(app\.(js|css)|sw\.js|index\.html|cairn\.svg|ridge\.webp|manifest\.webmanifest|icon-\d+\.png|[\w-]+\.woff2|licenses\.txt)$/.test(
      file,
    )
  )
    unlinkSync(join(dist, file));
  else throw new Error('Unexpected file in dist: ' + file);
}
cpSync('public', dist, { recursive: true });
for (const font of ['lora', 'dm-sans']) {
  cpSync(
    'node_modules/@fontsource-variable/' + font + '/files/' + font + '-latin-wght-normal.woff2',
    join(dist, font + '.woff2'),
  );
}
const notices = [
  'react',
  'scheduler',
  'react-dom',
  'lucide-react',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/lora',
].map((pkg) => {
  const license = 'node_modules/' + pkg + '/LICENSE';
  if (!existsSync(license)) throw new Error('Missing license for ' + pkg);
  return pkg + '\n' + readFileSync(license, 'utf8').replace(/\r\n?/g, '\n').trim();
});
writeFileSync(join(dist, 'licenses.txt'), notices.join('\n\n') + '\n');
await build({
  entryPoints: ['src/app.tsx'],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  outdir: dist,
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
  define: { 'process.env.NODE_ENV': '"production"' },
  external: ['./dm-sans.woff2', './lora.woff2', './ridge.webp'],
});
const shell = Object.fromEntries(
  readdirSync(dist)
    .sort()
    .map((file) => [file, digest(readFileSync(join(dist, file)))]),
);
const template = readFileSync('scripts/worker.js', 'utf8');
const release = digest(template + JSON.stringify(shell));
const worker = template
  .replace('__RELEASE__', release)
  .replace(/\/\*__SHELL__\*\/\s*\{\}/, JSON.stringify(shell));
writeFileSync(join(dist, 'sw.js'), worker);
console.log('Cairn ' + release.slice(0, 16) + ' · ' + Object.keys(shell).length + ' offline files');
