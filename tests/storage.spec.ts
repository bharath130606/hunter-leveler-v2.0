import { readFile } from 'node:fs/promises';
import {
  test,
  expect,
  launch,
  button,
  dialog,
  click,
  field,
  first,
  nav,
  stored,
  restore,
  sample,
  file,
  guard,
  monitor,
  capture,
  ready,
} from './helpers.ts';
import type { Page } from '@playwright/test';
import { empty } from '../src/model.ts';

test('Unicode JSON download and restore in clean timezone-shifted browser, escaped content and rollback', async ({
  page: p,
  browser,
  baseURL,
}) => {
  await launch(p);
  const seed = sample();
  seed.name = 'தமிழ் Δ 🌿';
  seed.skills[0].name = '<img src="evil" onerror="window.pwned=1">';
  seed.entries.at(-1)!.note = '<script>window.pwned=2</script>\n人生';
  await restore(p, seed);
  const original = await stored(p);
  await click(p, 'Settings');
  const download = p.waitForEvent('download');
  await click(p, 'Export backup');
  const raw = await readFile(await (await download).path(), 'utf8');
  expect(raw).toEqual(original);
  const clean = await browser.newContext({ timezoneId: 'America/New_York', baseURL });
  const errors: string[] = [];
  guard(clean, errors, baseURL!);
  const other = await clean.newPage();
  monitor(other, errors);
  await launch(other);
  await expect(other.locator('.choices')).toBeVisible();
  await restore(other, raw);
  expect(await stored(other)).toEqual(original);
  await nav(other, 'Journal');
  await expect(other.locator('.entry').first()).toContainText('window.pwned=2');
  expect(await other.evaluate(() => Object.hasOwn(window, 'pwned'))).toBe(false);
  await expect(other.locator('main img, main script')).toHaveCount(0);
  await click(other, 'Settings');
  await click(other, 'Review pre-import copy');
  await click(other, 'Replace journal');
  await expect(other.locator('.choices')).toBeVisible();
  expect(JSON.parse(await stored(other))).toEqual(empty());
  await clean.close();
  expect(errors).toEqual([]);
});

test('malformed, duplicate, unsupported and canceled imports leave the live bytes unchanged', async ({
  page: p,
}) => {
  await launch(p);
  await first(p);
  const raw = await stored(p);
  const book = JSON.parse(raw);
  await click(p, 'Settings');
  for (const bad of [
    '{',
    'null',
    { ...book, version: 42 },
    { ...book, entries: [...book.entries, ...book.entries] },
    { ...book, skills: [] },
    { ...book, name: 55 },
  ]) {
    await file(p, bad);
    await expect(p.getByRole('alert')).toBeVisible();
    expect(await stored(p)).toBe(raw);
    await expect(button(p, 'Replace journal')).toHaveCount(0);
  }
  await file(p, sample());
  await expect(dialog(p)).toContainText('Current journal');
  await expect(dialog(p)).toContainText('Backup file');
  await click(p, 'Cancel');
  expect(await stored(p)).toBe(raw);
});

test('restore checkpoint survives a later save, recovers on request and keeps independent browser data', async ({
  page: p,
}) => {
  await launch(p);
  await first(p);
  const old = await stored(p);
  await p.evaluate(async () => {
    localStorage.setItem('sibling', 'keep');
    await caches.open('neighbour-cache');
    const req = indexedDB.open('neighbour');
    await new Promise<void>((resolve) => {
      req.onsuccess = () => {
        req.result.close();
        resolve();
      };
    });
  });
  await restore(p, sample());
  await click(p, 'Settings');
  await field(p, 'Your name').fill('New');
  await click(p, 'Save settings');
  await click(p, 'Settings');
  await click(p, 'Review pre-import copy');
  await click(p, 'Replace journal');
  await expect(p.locator('.level-header')).toContainText('30m total');
  expect(await stored(p)).toBe(old);
  expect(
    await p.evaluate(async () => [
      localStorage.getItem('sibling'),
      await caches.has('neighbour-cache'),
      (await indexedDB.databases()).some((d) => d.name === 'neighbour'),
    ]),
  ).toEqual(['keep', true, true]);
});

async function inject(p: Page, reason: 'abort' | 'quota') {
  await p.evaluate((reason) => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'saves' && key === 'revision') {
        IDBObjectStore.prototype.put = original;
        if (reason === 'quota') throw new DOMException('Simulated full disk', 'QuotaExceededError');
        const req = original.call(this, value, key);
        this.transaction.abort();
        return req;
      }
      return original.call(this, value, key);
    };
  }, reason);
}
test('failure during the last write aborts the entire replacement and keeps retry possible', async ({
  page: p,
}) => {
  await launch(p);
  await first(p);
  const old = await stored(p);
  await click(p, 'Settings');
  await file(p, sample());
  await inject(p, 'abort');
  await click(p, 'Replace journal');
  await expect(p.getByRole('alert')).toContainText('interrupted');
  expect(await stored(p)).toEqual(old);
  await expect(p.getByRole('status')).toHaveCount(0);
  await click(p, 'Cancel');
  await click(p, 'Settings');
  await expect(button(p, 'Review pre-import copy')).toHaveCount(0);
  await file(p, sample());
  await click(p, 'Replace journal');
  await expect(p.getByRole('status')).toHaveText(/Journal restored/);
});

test('quota exhaustion after a queued write never reports success or loses a draft', async ({
  page: p,
}) => {
  await launch(p);
  await first(p);
  const old = await stored(p);
  await inject(p, 'quota');
  await click(p, 'Log Programming');
  await field(p, /Practice note/).fill('Preserve me');
  await click(p, 'Log 30m');
  await expect(p.getByRole('alert')).toContainText('Storage is full');
  await expect(field(p, /Practice note/)).toHaveValue('Preserve me');
  expect(await stored(p)).toEqual(old);
  await expect(p.getByRole('status')).toHaveCount(0);
  await capture(p, 'quota-error');
  await click(p, 'Log 30m');
  await expect(p.getByRole('status')).toContainText('30m logged');
  expect(JSON.parse(await stored(p)).entries).toHaveLength(2);
});

test('corrupt local bytes cannot silently create a fresh profile and recover from previous save', async ({
  page: p,
}) => {
  await launch(p);
  await first(p);
  const old = await stored(p);
  await click(p, 'Settings');
  await field(p, 'Your name').fill('Renamed');
  await click(p, 'Save settings');
  await expect(p.getByRole('status')).toContainText('Settings saved');
  await p.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('cairn.practice.v1:' + location.pathname);
      req.onsuccess = () => {
        const tx = req.result.transaction('saves', 'readwrite');
        tx.objectStore('saves').put('{broken', 'current');
        tx.oncomplete = () => {
          req.result.close();
          resolve();
        };
        tx.onabort = () => reject(tx.error);
      };
    });
  });
  await p.reload();
  await expect(p.getByText('Journal needs recovery')).toBeVisible();
  expect(await stored(p)).toBe('{broken');
  await click(p, 'Review previous save');
  await expect(p.locator('.summary-copy')).toContainText('30m');
  await click(p, 'Replace damaged journal');
  await expect(p.locator('.level-header')).toContainText('30m total');
  expect(await stored(p)).toBe(old);
});

test('an already-open editor cannot overwrite a newer save, even without BroadcastChannel', async ({
  page: p,
  context,
}) => {
  await context.addInitScript(() => Reflect.deleteProperty(window, 'BroadcastChannel'));
  await launch(p);
  const q = await context.newPage();
  await launch(q);
  await click(q, 'Guitar');
  await first(p);
  const old = await stored(p);
  await click(q, 'Log 30m');
  await expect(dialog(q).getByRole('alert')).toContainText('Another tab');
  expect(await stored(q)).toEqual(old);
  await click(q, 'Close');
  await click(q, 'Reload');
  await ready(q);
  await expect(q.locator('.skill-title')).toHaveText('Programming');
});

test('30 years of high-volume history remain navigable with bounded list rendering', async ({
  page: p,
}) => {
  test.setTimeout(90000);
  const fixture = sample(10957, true);
  await launch(p);
  const t = performance.now();
  await restore(p, fixture);
  const imported = performance.now();
  await p.reload();
  await expect(p.locator('.skill-card')).toHaveCount(5);
  const loaded = performance.now();
  await nav(p, 'Journal');
  await expect(p.locator('.entry')).toHaveCount(25);
  await click(p, /Show more/);
  await expect(p.locator('.entry')).toHaveCount(50);
  await field(p, 'Search journal').fill('adjacency');
  await expect(p.locator('.entry')).toHaveCount(2);
  await nav(p, 'Journey');
  await expect(p.locator('.summary')).toContainText('10,958');
  const explored = performance.now();
  await nav(p, 'Today');
  await click(p, 'Log Guitar');
  await click(p, '10m');
  await click(p, 'Log 10m');
  await expect(dialog(p)).toHaveCount(0);
  const saved = performance.now();
  expect(JSON.parse(await stored(p)).entries.length).toBe(fixture.entries.length + 1);
  console.log(
    'Browser long history',
    fixture.entries.length,
    'sessions, wall ms including Playwright',
    {
      import: Math.round(imported - t),
      reload: Math.round(loaded - imported),
      journalAndJourney: Math.round(explored - loaded),
      returnAndLog: Math.round(saved - explored),
    },
  );
});
test('a stale settings tab warns before exporting an obsolete transfer file', async ({
  page: p,
  context,
}) => {
  await launch(p);
  const other = await context.newPage();
  await launch(other);
  await click(other, 'Settings');
  let downloads = 0;
  other.on('download', () => downloads++);
  await first(p);
  await click(other, 'Export backup');
  await expect(dialog(other).getByRole('alert')).toContainText('Backup could not be exported');
  expect(downloads).toBe(0);
  await click(other, 'Close');
  await click(other, 'Reload');
  await expect(other.locator('.skill-title')).toHaveText('Programming');
});
