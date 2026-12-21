import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const files = git('ls-files', '-z').split('\0').filter(Boolean);
const binary = /\.(png|jpe?g|gif|ico|webp|woff2?|[ot]tf|mp3|wav|ogg|mp4|webm|wasm|zip)$/i;
function check(path) {
  if (binary.test(path)) return;
  const data = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path));
  assert(
    !data.includes('\r') && data.endsWith('\n'),
    path + ' must use LF including final newline',
  );
}
for (const row of git('ls-files', '--eol').trimEnd().split('\n')) {
  const [info, file] = row.split('\t');
  if (binary.test(file)) assert(info.includes('attr/-text'), file);
  else assert(!/(crlf|mixed|-text)/.test(info) && info.includes('eol=lf'), row);
}
for (const file of files) check(file);
for (const file of readdirSync('dist')) check('dist/' + file);
git('diff', '--check');
git('diff', '--cached', '--check');
console.log(
  'Verified Git index, ' +
    files.length +
    ' tracked paths and production files for UTF-8/LF and binary attributes.',
);
