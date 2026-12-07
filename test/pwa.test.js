// PWA: installable manifest, real icons, and a service worker whose precache list matches the files that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../site/', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const manifest = JSON.parse(read('manifest.json'));

function pngSize(p) {
  const b = readFileSync(join(root, p));
  assert.equal(b.subarray(1, 4).toString(), 'PNG', `${p} is not a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('manifest is installable', () => {
  for (const k of ['name', 'short_name', 'start_url', 'scope', 'display', 'background_color', 'theme_color', 'id']) assert.ok(manifest[k], `manifest.${k}`);
  assert.equal(manifest.display, 'standalone');
  const sizes = (purpose) => manifest.icons.filter((i) => i.type === 'image/png' && i.purpose === purpose).map((i) => i.sizes);
  assert.ok(sizes('any').includes('192x192') && sizes('any').includes('512x512'), 'need 192 and 512 "any" PNG icons');
  assert.ok(sizes('maskable').includes('512x512'), 'need a 512 maskable PNG icon');
});

test('every manifest icon exists and has the size it declares', () => {
  for (const i of manifest.icons) {
    assert.ok(existsSync(join(root, i.src)), `${i.src} missing`);
    if (i.type === 'image/png') assert.deepEqual(pngSize(i.src), i.sizes.split('x').map(Number), i.src);
  }
  assert.deepEqual(pngSize('icons/apple-touch-icon.png'), [180, 180]);
});

test('index.html links the manifest, theme colour, touch icon and registers the worker', () => {
  const h = read('index.html');
  assert.match(h, /<link rel="manifest" href="manifest\.json">/);
  assert.match(h, /<meta name="theme-color" content="#[0-9a-f]{6}">/i);
  assert.match(h, /rel="apple-touch-icon" href="icons\/apple-touch-icon\.png"/);
  assert.match(h, /<script src="js\/pwa\.js"/);
  assert.match(read('js/pwa.js'), /serviceWorker\.register\('sw\.js'\)/);
});

test('service worker precaches only files that exist, and every app module', () => {
  const sw = read('sw.js');
  const list = [...sw.match(/const SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const f of list) assert.ok(f === './' || existsSync(join(root, f)), `precache entry missing on disk: ${f}`);
  for (const f of readdirSync(join(root, 'js'))) assert.ok(list.includes(`js/${f}`), `js/${f} is not precached`);
  assert.match(sw, /url\.origin !== self\.location\.origin/, 'must ignore cross-origin requests');
  assert.match(sw, /cache: 'reload'/, 'precache must bypass the HTTP cache or it stores stale files');
  assert.match(sw, /cache: 'no-cache'/, 'background refresh must revalidate');
  assert.match(sw, /req\.method !== 'GET'/, 'must ignore non-GET requests');
});
