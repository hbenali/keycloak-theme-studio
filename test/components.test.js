// Card, alert banner and tooltip options.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { sanitize, defaults, buildCss, buildProperties, themeFiles, placeCss, bannerJs, PARTS } from '../site/js/theme.js';

const css = (m, o) => buildCss({ ...defaults(), ...m }, o);

test('card, banner and tooltip options are bounded and unknown values fall back', () => {
  const m = sanitize({ card: { border: 99, padding: -5 }, banner: { style: 'neon', collapsible: 'yes' }, tooltip: { style: '__proto__' } });
  assert.deepEqual(m.card, { border: 4, padding: 16 });
  assert.deepEqual(m.banner, { style: 'soft', collapsible: false });
  assert.equal(m.tooltip.style, 'inverse');
  assert.deepEqual(sanitize({}).card, { border: 0, padding: 32 });
});

test('default design leaves the card spacing alone (no card border/padding rules)', () => {
  assert.doesNotMatch(css({}), /--kts-card-pad|--kts-card-border/);
});

test('card border and padding reach both bases', () => {
  for (const base of ['v2', 'classic']) {
    const c = css({ base, card: { border: 2, padding: 48 } });
    assert.match(c, /--kts-card-border:2px/);
    assert.match(c, /--kts-card-pad:48px/);
  }
  assert.match(css({ base: 'v2', card: { border: 2, padding: 48 } }), /\.pf-v5-c-login__main-body[^{]*\{[^}]*var\(--kts-card-pad\)/);
  assert.match(css({ base: 'classic', card: { border: 0, padding: 48 } }), /\.card-pf\{[^}]*var\(--kts-card-pad\)/);
});

test('banner styling covers every status in both bases, in both schemes', () => {
  for (const base of ['v2', 'classic']) {
    const c = css({ base, banner: { style: 'solid', collapsible: false } });
    for (const s of ['pf-m-danger', 'pf-m-warning', 'pf-m-success', 'pf-m-info', 'alert-error', 'alert-warning']) assert.ok(c.includes(s), `${base}: ${s}`);
    assert.match(c, /--kts-err:#[0-9a-f]{6}/);
    assert.match(c, /@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-kts-light\]\)\{[^}]*--kts-err:#[0-9a-f]{6}/);
  }
  const soft = css({ banner: { style: 'soft' } }), outline = css({ banner: { style: 'outline' } });
  assert.notEqual(soft, outline);
});

test('banner text keeps readable contrast on every solid status colour', async () => {
  const { contrast } = await import('../site/js/theme.js');
  const c = css({ banner: { style: 'solid' } });
  for (const s of ['ok', 'warn', 'err']) {
    const bg = new RegExp(`--kts-${s}:(#[0-9a-f]{6})`).exec(c)[1];
    const on = new RegExp(`--kts-on-${s}:(#[0-9a-f]{6})`).exec(c)[1];
    assert.ok(contrast(bg, on) >= 4.5, `${s} ${bg} on ${on}`);
  }
});

test('tooltip styling targets PatternFly tooltips and popovers of both bases', () => {
  const c = css({ tooltip: { style: 'accent' } });
  for (const sel of ['.pf-v5-c-tooltip__content', '.pf-c-tooltip__content', '.tooltip-inner', '.pf-v5-c-tooltip__arrow']) assert.ok(c.includes(sel), sel);
  assert.notEqual(css({ tooltip: { style: 'card' } }), css({ tooltip: { style: 'inverse' } }));
});

test('the banner is a movable part with its own selector per base', () => {
  assert.equal(PARTS.banner.size, 'scale');
  const p = { desktop: { banner: { x: 10, y: 20, size: 120 } } };
  assert.match(placeCss({ ...defaults(), base: 'v2', place: p }), /\.pf-v5-c-alert\{transform:translate\(10px,20px\) scale\(1\.20\)/);
  // classic Keycloak markup is class="alert-warning pf-c-alert ..." (no plain .alert): the selector must still match it
  assert.match(placeCss({ ...defaults(), base: 'classic', place: p }), /\.login-pf-page \.pf-c-alert,/);
});

test('collapsible banner: script is shipped and loaded only when asked for', () => {
  const off = defaults();
  const on = { ...defaults(), banner: { style: 'soft', collapsible: true } };
  assert.doesNotMatch(buildProperties(off), /theme-banner/);
  assert.match(buildProperties(on), /scripts=.*js\/theme-banner\.js/);
  assert.ok(themeFiles(on).some((f) => f.path.endsWith('resources/js/theme-banner.js')));
  assert.ok(!themeFiles(off).some((f) => f.path.endsWith('theme-banner.js')));
  assert.match(css(on), /data-kts-collapsed/);
  assert.doesNotMatch(css(off), /data-kts-collapsed/);
});

test('collapsible banner script: adds one toggle per alert, collapses and expands, labels follow the language', () => {
  const made = [];
  const mk = (tag) => {
    const el = { tag, attrs: {}, children: [], listeners: {}, className: '', parentNode: null,
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
      removeAttribute(k) { delete this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; },
      appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
      addEventListener(t, f) { this.listeners[t] = f; }, querySelector(sel) { return this.children.find((c) => sel.includes(c.className)) || null; } };
    made.push(el); return el;
  };
  const alert1 = mk('div'), alert2 = mk('div');
  const doc = { readyState: 'complete', documentElement: { lang: 'fr' }, createElement: mk, addEventListener() {},
    querySelectorAll: (sel) => { assert.match(sel, /pf-v5-c-alert/); assert.match(sel, /\.alert/); return [alert1, alert2]; } };
  vm.runInNewContext(bannerJs(), { document: doc, window: {} });
  for (const a of [alert1, alert2]) {
    const b = a.children.find((c) => c.className === 'kts-banner-toggle');
    assert.ok(b, 'toggle added');
    assert.equal(b.attrs['aria-expanded'], 'true');
    assert.match(b.attrs['aria-label'], /Réduire/);
    b.listeners.click();
    assert.ok(a.hasAttribute('data-kts-collapsed'));
    assert.equal(b.attrs['aria-expanded'], 'false');
    assert.match(b.attrs['aria-label'], /Afficher/);
    b.listeners.click();
    assert.ok(!a.hasAttribute('data-kts-collapsed'));
  }
});

test('a top-corner switch moves to the bottom on phones, where the language selector uses the top corner', () => {
  for (const corner of ['top-end', 'top-start']) {
    const c = css({ switcher: { enabled: true, corner } });
    assert.match(c, /@media \(max-width:767\.98px\)\{\.kts-switch\{top:auto;bottom:14px\}\}/, corner);
  }
  for (const corner of ['bottom-end', 'bottom-start']) assert.doesNotMatch(css({ switcher: { enabled: true, corner } }), /\.kts-switch\{top:auto/, corner);
});

// Keycloak's header grid has a 16px column gap that its column widths do not account for, so the language dropdown
// overhangs the card's content edge by 16px (measured in the preview, with and without our theme).
test('v2: the language dropdown stays inside the card content edge', () => {
  const c = css({ base: 'v2' });
  assert.match(c, /\.pf-v5-c-login__main-header\{[^}]*column-gap:0/);
  assert.match(c, /\.pf-v5-c-login__main-header-utilities\{[^}]*margin-inline-start:16px/);
});

test('v2 footer band keeps bottom padding so its text is not flush with the band edge', () => {
  assert.match(css({ base: 'v2' }), /\.pf-v5-c-login__main-footer-band:last-child\{[^}]*padding-bottom:24px/);
});

test('the info-wrapper background is scoped to the classic theme (on v2 it paints a clipped box inside the band)', () => {
  assert.doesNotMatch(css({ base: 'v2' }), /(^|[},\s])#kc-info-wrapper\{/);
  assert.match(css({ base: 'classic' }), /\.login-pf-page #kc-info-wrapper\{/);
});
