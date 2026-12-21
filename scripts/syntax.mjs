import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
for (const dir of ['scripts', 'tests']) {
  for (const file of readdirSync(dir).filter((f) => /\.m?js$/.test(f))) {
    execFileSync(process.execPath, ['--check', dir + '/' + file]);
  }
}
