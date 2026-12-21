import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const base = '/hunter-leveler-v2.0/';
const types = {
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
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/' || path === base.slice(0, -1)) {
    res.writeHead(302, { Location: base });
    res.end();
    return;
  }
  const file = path.slice(base.length) || 'index.html';
  const type = types[file.split('.').at(-1)];
  try {
    if (!path.startsWith(base) || !/^[\w.-]+$/.test(file) || !type) throw new Error();
    const data = await readFile('dist/' + file);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});
const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + base));
