// Guards the page's security posture: strict CSP, no inline code or styles, no HTML-string sinks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../site/', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const html = ['index.html', '404.html', ...readdirSync(join(root, 'docs')).filter((f) => f.endsWith('.html')).map((f) => 'docs/' + f)];

test('index.html carries a strict Content-Security-Policy', () => {
  const m = read('index.html').match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, 'CSP meta tag missing');
  const csp = m[1];
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, /style-src 'self'(;|$)/);
  assert.match(csp, /object-src 'none'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|https?:|\*/);
});

for (const f of html) {
  test(`${f}: no inline script, style attribute, style element or event handler`, () => {
    const s = read(f);
    for (const m of s.matchAll(/<script\b([^>]*)>/gi)) assert.match(m[1], /\bsrc=/, 'inline <script> in ' + f);
    assert.doesNotMatch(s, /<style\b/i);
    assert.doesNotMatch(s, /\sstyle\s*=/i);
    assert.doesNotMatch(s, /\son[a-z]+\s*=/i);
    assert.doesNotMatch(s, /javascript:/i);
  });
}

test('site scripts use no HTML-string or code-evaluating sinks', () => {
  for (const f of readdirSync(join(root, 'js')).filter((n) => n.endsWith('.js'))) {
    const s = read('js/' + f);
    assert.doesNotMatch(s, /\.innerHTML|\.outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function\b/, f);
  }
});

test('external links open with noopener', () => {
  for (const f of html) {
    for (const m of read(f).matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)) assert.match(m[0], /rel="[^"]*noopener/, f);
  }
});

test('every captured preview page carries a CSP that blocks other hosts and scripts', () => {
  let n = 0;
  for (const theme of readdirSync(join(root, 'snapshots'))) {
    for (const loc of readdirSync(join(root, 'snapshots', theme))) {
      if (loc === 'res') continue;
      for (const f of readdirSync(join(root, 'snapshots', theme, loc)).filter((x) => x.endsWith('.html'))) {
        const s = read(`snapshots/${theme}/${loc}/${f}`);
        const m = s.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
        assert.ok(m, `${theme}/${loc}/${f}: no CSP`);
        assert.match(m[1], /default-src 'none'/);
        assert.doesNotMatch(m[1], /script-src|https?:|\*/);
        assert.doesNotMatch(s, /<script\b/i, `${theme}/${loc}/${f}: script left in snapshot`);
        n++;
      }
    }
  }
  assert.ok(n >= 100, `only ${n} snapshots found`);
});
