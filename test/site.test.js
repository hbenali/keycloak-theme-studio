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
        assert.doesNotMatch(s, /\son[a-z]+\s*=/i, `${theme}/${loc}/${f}: inline handler left in snapshot (blocked, logs console errors)`);
        assert.doesNotMatch(s, /\sautofocus\b/i, `${theme}/${loc}/${f}: autofocus left in snapshot (blocked in sandbox)`);
        n++;
      }
    }
  }
  assert.ok(n >= 100, `only ${n} snapshots found`);
});

// A "vendor/" line in .gitignore once dropped Keycloak's PatternFly CSS and fonts from the captured previews: the studio worked
// locally and looked broken online. Nothing under site/ may be ignored by git.
test('no file under site/ is ignored by git', async () => {
  const { execFileSync } = await import('node:child_process');
  const repo = new URL('../', import.meta.url).pathname;
  let out;
  try { out = execFileSync('git', ['ls-files', '--others', '--ignored', '--exclude-standard', 'site'], { cwd: repo }).toString().trim(); } catch { return; } // not a git checkout (e.g. a source zip)
  assert.equal(out, '', `ignored files under site/:\n${out.split('\n').slice(0, 5).join('\n')}`);
});

test('snapshot clean-up never touches text: words starting with "on" survive', () => {
  const s = read('snapshots/keycloak/en/configure-otp.html');
  assert.match(s, /Install one of the following applications/);
});

test('sponsor link and FUNDING.yml point to the same GitHub Sponsors profile', () => {
  assert.match(read('index.html'), /href="https:\/\/github\.com\/sponsors\/hbenali"[^>]*rel="noopener noreferrer"/);
  assert.match(readFileSync(new URL('../.github/FUNDING.yml', import.meta.url), 'utf8'), /^github: hbenali$/m);
});
