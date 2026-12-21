// The release ID also covers this worker template. The worker itself is fetched
// by the user agent's update protocol, never through this cache.
const release = '__RELEASE__';
const shell = /*__SHELL__*/ {};
const scope = self.registration.scope;
const prefix = 'cairn.shell.v1:' + scope + '|';
const name = prefix + release;
const urls = new Map(
  Object.entries(shell).map(([file, hash]) => [new URL(file, scope).href, hash]),
);

async function checked(url) {
  const response = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error' });
  if (!response.ok) throw new Error('Could not load ' + url);
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer()),
  );
  if (Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('') !== urls.get(url)) {
    throw new Error('Incomplete Cairn release');
  }
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const assets = await Promise.all(
        Array.from(urls.keys(), async (url) => [url, await checked(url)]),
      );
      const cache = await caches.open(name);
      try {
        await Promise.all(assets.map(([url, response]) => cache.put(url, response)));
      } catch (error) {
        await caches.delete(name);
        throw error;
      }
      // Let existing tabs finish on their original release.
    })(),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== name)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url = request.url;
  if (request.mode === 'navigate') {
    const page = new URL(url);
    page.search = '';
    page.hash = '';
    if (page.href === scope || page.href === scope + 'index.html') url = scope + 'index.html';
  }
  if (!urls.has(url)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(name);
      const response = await cache.match(url);
      if (response) return response;
      try {
        const replacement = await checked(url);
        await cache.put(url, replacement.clone());
        return replacement;
      } catch {
        return fetch(request);
      }
    })(),
  );
});

// Explicit opt-in for browsers that keep a waiting worker around. Do not
// replace the shell under a second tab that might be editing a session.
self.addEventListener('message', (event) => {
  if (event.data !== 'cairn:activate' || !event.ports[0] || !event.source?.url?.startsWith(scope))
    return;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
      const other = windows.some((win) => win.id !== event.source.id && win.url.startsWith(scope));
      if (other) {
        event.ports[0].postMessage('Close other Cairn tabs first, then try again.');
        return;
      }
      event.ports[0].postMessage('activating');
      await self.skipWaiting();
    })(),
  );
});
