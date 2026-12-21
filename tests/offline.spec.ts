import { chromium, test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { Page } from '@playwright/test';
import { click, first, guard, launch, monitor, nav, ready, stored, url, field } from './helpers.ts';

const types: Record<string, string> = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  webmanifest: 'application/manifest+json',
  woff2: 'font/woff2',
  png: 'image/png',
  webp: 'image/webp',
  txt: 'text/plain',
};
const digest = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
// Isolated snapshots. Never rewrite the dist files that other tests exercise.
function variant(baseline: Map<string, Buffer>, version: string) {
  const next = new Map(baseline);
  next.set(
    'index.html',
    Buffer.from(
      baseline
        .get('index.html')!
        .toString()
        .replace('<html lang="en">', '<html lang="en" data-build="' + version + '">'),
    ),
  );
  next.set('app.css', Buffer.from(baseline.get('app.css') + '\n:root{--build:' + version + '}\n'));
  const hashes = Object.fromEntries(
    [...next].filter(([key]) => key !== 'sw.js').map(([key, data]) => [key, digest(data)]),
  );
  const template = readFileSync('scripts/worker.js', 'utf8');
  const rev = digest(template + JSON.stringify(hashes));
  next.set(
    'sw.js',
    Buffer.from(
      template
        .replace('__RELEASE__', rev)
        .replace(/\/\*__SHELL__\*\/\s*\{\}/, JSON.stringify(hashes)),
    ),
  );
  return next;
}
async function cacheNames(p: Page) {
  return p.evaluate(async () =>
    (await caches.keys()).filter((k) =>
      k.startsWith('cairn.shell.v1:' + location.origin + location.pathname + '|'),
    ),
  );
}
async function upgrade(p: Page) {
  return p.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const done = new Promise<string>((resolve) => {
      reg.addEventListener(
        'updatefound',
        () => {
          const w = reg.installing!;
          w.addEventListener('statechange', () => {
            if (w.state === 'redundant' || w.state === 'installed') resolve(w.state);
          });
        },
        { once: true },
      );
    });
    await reg.update();
    return done;
  });
}

test('persistent profile, offline cold launch and edit, failed release and safe upgrade', async ({}, info) => {
  test.setTimeout(100000);
  const production = new Map(
    readdirSync('dist')
      .sort()
      .map((f) => [f, readFileSync('dist/' + f)]),
  );
  let files: Map<string, Buffer> = production;
  const errors: string[] = [];
  let disconnected = false;
  const server = createServer((req, res) => {
    if (disconnected) {
      res.destroy();
      return;
    }
    const path = new URL(req.url!, 'http://127.0.0.1').pathname;
    const name = path.slice(url.length) || 'index.html';
    const data = files.get(name);
    if (!path.startsWith(url) || !data) {
      res.writeHead(404);
      res.end();
      errors.push('Unexpected path ' + path);
      return;
    }
    res.writeHead(200, {
      'Content-Type': types[name.split('.').at(-1)!],
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + url;
  const profile = info.outputPath('isolated-profile');
  async function start(offline = false) {
    const context = await chromium.launchPersistentContext(profile, {
      ...info.project.use.launchOptions,
      baseURL: origin,
      offline,
      timezoneId: 'Asia/Kolkata',
      reducedMotion: 'reduce',
    });
    guard(context, errors, origin);
    const page = context.pages()[0] ?? (await context.newPage());
    monitor(page, errors);
    return { context, page };
  }
  let { context, page } = await start();
  try {
    await launch(page);
    await first(page);
    const before = await stored(page);
    const old = await cacheNames(page);
    expect(old).toHaveLength(1);
    const cached = await page.evaluate(async (name) => {
      const cache = await caches.open(name);
      const reqs = await cache.keys();
      return Promise.all(
        reqs.map(async (r) => {
          const body = await (await cache.match(r))!.arrayBuffer();
          return [r.url, body.byteLength];
        }),
      );
    }, old[0]);
    expect(cached.sort()).toEqual(
      [...production]
        .filter(([key]) => key !== 'sw.js')
        .map(([k, b]) => [origin + k, b.length])
        .sort(),
    );
    await page.evaluate(async () => {
      await caches.open('other-project-cache');
      await caches.open('cairn.shell.v1:' + location.origin + '/neighbour/|other');
    });
    await context.setOffline(true);
    disconnected = true;
    await page.reload();
    await expect(page.locator('.level-header')).toContainText('30m total');
    await context.close();
    const reopened = await start(true);
    page = reopened.page;
    context = reopened.context;
    await launch(page);
    expect(await page.evaluate(() => navigator.onLine)).toBe(false);
    expect(await stored(page)).toBe(before);
    await click(page, 'Log Programming');
    await field(page, /Practice note/).fill('Offline practice');
    await click(page, '15m');
    await click(page, 'Log 15m');
    await expect(page.locator('.level-header')).toContainText('45m total');
    const during = await stored(page);
    await nav(page, 'Journal');
    await page.reload();
    await expect(page.locator('.entry')).toHaveCount(2);
    await expect(page.locator('.entry').first()).toContainText('Offline practice');
    disconnected = false;
    await context.setOffline(false);
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    files = variant(production, 'interrupted');
    files.set('app.css', production.get('app.css')!);
    expect(await upgrade(page)).toBe('redundant');
    expect(await cacheNames(page)).toEqual(old);
    await page.reload();
    expect(await stored(page)).toBe(during);
    await expect(page.locator('html')).not.toHaveAttribute('data-build');
    // Stage without interrupting either tab. Explicit activation refuses to
    // replace a shell while the second tab might have unsaved work.
    const peer = await context.newPage();
    monitor(peer, errors);
    await peer.goto(origin);
    await ready(peer);
    files = variant(production, 'next');
    expect(await upgrade(page)).toBe('installed');
    await expect(page.locator('html')).not.toHaveAttribute('data-build');
    expect(await cacheNames(page)).toHaveLength(2);
    await click(page, 'Settings');
    await click(page, 'Apply update and reload');
    await expect(page.getByRole('alert')).toContainText('Close other Cairn tabs');
    await expect(peer.locator('html')).not.toHaveAttribute('data-build');
    await peer.close();
    // Chromium may also restore older tabs in a persistent profile.
    // Close every other tab in this isolated test profile before applying.
    for (const other of context.pages()) if (other !== page) await other.close();
    expect(context.pages()).toHaveLength(1);
    await click(page, 'Apply update and reload');
    await expect(page.locator('html')).toHaveAttribute('data-build', 'next');
    await ready(page);
    expect(
      await page.evaluate(async () => (await navigator.serviceWorker.ready).waiting),
    ).toBeNull();
    await page.close();
    page = await context.newPage();
    monitor(page, errors);
    await page.goto(origin);
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('data-build', 'next');
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--build'),
      ),
    ).toBe('next');
    expect(await stored(page)).toBe(during);
    expect(await cacheNames(page)).toHaveLength(1);
    expect(await cacheNames(page)).not.toEqual(old);
    expect(
      await page.evaluate(
        async () =>
          (await caches.has('other-project-cache')) &&
          (await caches.has('cairn.shell.v1:' + location.origin + '/neighbour/|other')),
      ),
    ).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-build', 'next');
    await expect(page.locator('.level-header')).toContainText('45m total');
    // Also verify normal activation on closing the last client, with no
    // explicit reload command. Observe the worker from outside the page.
    await context.setOffline(false);
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    const created = context.waitForEvent('serviceworker', { timeout: 12000 });
    files = variant(production, 'automatic');
    expect(await upgrade(page)).toBe('installed');
    const pending = await created;
    await expect(page.locator('html')).toHaveAttribute('data-build', 'next');
    await expect
      .poll(() =>
        pending.evaluate(
          () =>
            (globalThis as unknown as { registration: ServiceWorkerRegistration }).registration
              .waiting?.state,
        ),
      )
      .toBe('installed');
    for (const tab of context.pages()) await tab.close();
    expect(context.pages()).toHaveLength(0);
    await expect
      .poll(
        () =>
          pending.evaluate(() => {
            const { registration } = globalThis as unknown as {
              registration: ServiceWorkerRegistration;
            };
            return [registration.waiting === null, registration.active?.state];
          }),
        { timeout: 15000 },
      )
      .toEqual([true, 'activated']);
    page = await context.newPage();
    monitor(page, errors);
    await page.goto(origin);
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('data-build', 'automatic');
    expect(await stored(page)).toBe(during);
    expect(await cacheNames(page)).toHaveLength(1);
    // Reopen the fully updated profile with no server and no live tabs.
    disconnected = true;
    await context.close();
    const restarted = await start(true);
    page = restarted.page;
    context = restarted.context;
    await launch(page);
    await expect(page.locator('html')).toHaveAttribute('data-build', 'automatic');
    expect(await stored(page)).toBe(during);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
    server.close();
  }
});
