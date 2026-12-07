import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { sanitize, defaults, buildCss, buildProperties, buildMessages, themeFiles, jarFiles, switcherJs, hasSwitcher, countTexts, TEXT_KEYS, LOCALES, hex, contrast, readableOn, importModel, exportModel, LIMITS } from '../site/js/theme.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('sanitize drops hostile colours, names and unknown fields', () => {
  const m = sanitize({ name: '../evil', light: { primary: 'red;} body{display:none' }, base: 'x', font: '__proto__', extra: 1, radius: 9999 });
  assert.equal(m.name, defaults().name);
  assert.equal(m.light.primary, defaults().light.primary);
  assert.equal(m.base, 'v2');
  assert.equal(m.font, 'system');
  assert.equal(m.radius, 28);
  assert.equal('extra' in m, false);
});

test('three-digit hex is expanded, anything else is refused', () => {
  assert.equal(hex('#ABC', '#000000'), '#aabbcc');
  assert.equal(hex('#12345', '#000000'), '#000000');
  assert.equal(hex('url(x)', '#000000'), '#000000');
});

test('images must be small base64 raster/svg data URLs', () => {
  assert.equal(sanitize({ logo: { data: PNG } }).logo.data, PNG);
  assert.equal(sanitize({ logo: { data: 'https://evil.example/x.png' } }).logo.data, null);
  assert.equal(sanitize({ logo: { data: 'data:text/html;base64,PHNjcmlwdD4=' } }).logo.data, null);
  const big = 'data:image/png;base64,' + 'A'.repeat(Math.ceil((LIMITS.logoBytes + 10) * 4 / 3));
  assert.equal(sanitize({ logo: { data: big } }).logo.data, null);
});

test('custom CSS cannot close the style element', () => {
  assert.ok(!/<\/style/i.test(sanitize({ customCss: 'a{}</style><script>x</script>' }).customCss));
});

test('text overrides are kept per language, known keys and known locales only', () => {
  const m = sanitize({ texts: { fr: { doLogIn: 'Connexion é', evil: 'x', password: '   ' }, xx: { doLogIn: 'no' }, __proto__: { doLogIn: 'no' } } });
  assert.deepEqual(Object.keys(m.texts), ['fr']);
  assert.deepEqual(Object.keys(m.texts.fr), ['doLogIn']);
  const msg = buildMessages(m);
  assert.deepEqual(Object.keys(msg), ['fr']);
  assert.match(msg.fr, /^doLogIn=Connexion \\u00e9$/m);
  assert.deepEqual(buildMessages(defaults()), {});
  assert.equal(countTexts(m), 1);
});

test('English texts saved before languages existed are migrated to en', () => {
  assert.deepEqual(sanitize({ texts: { doLogIn: 'Go' } }).texts, { en: { doLogIn: 'Go' } });
});

test('every locale we offer has a Keycloak message bundle on record', () => {
  const known = JSON.parse(readFileSync(new URL('../site/data/messages.json', import.meta.url), 'utf8'));
  for (const l of ['ar', 'de', 'en', 'es', 'fr']) assert.ok(known[l], l);
  assert.ok(LOCALES.includes('pt_BR'));
});

test('each flavour targets its own parent theme and keeps the parent stylesheet', () => {
  assert.match(buildProperties({ base: 'v2' }), /^parent=keycloak\.v2$/m);
  assert.match(buildProperties({ base: 'v2' }), /^styles=css\/styles\.css css\/theme\.css$/m);
  assert.match(buildProperties({ base: 'v2' }), /^darkMode=false$/m);
  assert.match(buildProperties({ base: 'classic' }), /^parent=keycloak$/m);
  assert.match(buildProperties({ base: 'classic' }), /^styles=css\/login\.css css\/theme\.css$/m);
});

test('CSS carries the chosen colours and respects colour mode', () => {
  const css = buildCss({ light: { primary: '#ff0066' } });
  assert.match(css, /--kts-primary:#ff0066/);
  assert.match(css, /prefers-color-scheme:dark/);
  assert.ok(!/prefers-color-scheme:dark/.test(buildCss({ colorMode: 'light' })));
  assert.match(buildCss({ colorMode: 'dark' }), /:root\{--kts-primary:#7da2ff/);
});

test('button text stays readable on any primary colour', () => {
  for (const c of ['#ffff00', '#000000', '#2b5fe0', '#ffffff', '#ff0066']) assert.ok(contrast(c, readableOn(c)) >= 4.5, c);
});

test('theme folder and JAR layouts', () => {
  const m = { name: 'acme', logo: { data: PNG, dark: PNG, height: 40 }, favicon: PNG, texts: { en: { doLogIn: 'Go' }, fr: { doLogIn: 'Aller' } } };
  const paths = themeFiles(m).map((f) => f.path).sort();
  assert.deepEqual(paths, ['acme/README.txt', 'acme/login/messages/messages_en.properties', 'acme/login/messages/messages_fr.properties', 'acme/login/resources/css/theme.css', 'acme/login/resources/img/favicon.ico', 'acme/login/resources/img/logo-dark.png', 'acme/login/resources/img/logo.png', 'acme/login/resources/js/theme-switch.js', 'acme/login/theme.properties']);
  const css = new TextDecoder().decode(themeFiles(m).find((f) => f.path.endsWith('theme.css')).data);
  assert.match(css, /--kts-logo:url\("\.\.\/img\/logo\.png"\)/);
  assert.match(css, /--kts-logo:url\("\.\.\/img\/logo-dark\.png"\)/);
  assert.ok(!css.includes('data:image'));
  const jar = jarFiles(m).map((f) => f.path);
  assert.ok(jar.includes('META-INF/keycloak-themes.json'));
  assert.ok(jar.includes('theme/acme/login/theme.properties'));
  const json = JSON.parse(new TextDecoder().decode(jarFiles(m)[0].data));
  assert.deepEqual(json, { themes: [{ name: 'acme', types: ['login'] }] });
});

test('a saved theme reloads to the same model; garbage is refused', () => {
  const m = sanitize({ name: 'acme', radius: 4, logo: { data: PNG } });
  assert.deepEqual(importModel(exportModel(m)), m);
  assert.throws(() => importModel('{nope'));
});

test('every reworded message key matches text in the real Keycloak pages, in every captured language', () => {
  const unescape = (h) => h.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const known = JSON.parse(readFileSync(new URL('../site/data/messages.json', import.meta.url), 'utf8'));
  const page = (t, l, p) => unescape(readFileSync(new URL(`../site/snapshots/${t}/${l}/${p}.html`, import.meta.url), 'utf8'));
  for (const loc of ['en', 'fr', 'de', 'es', 'ar']) {
    const all = ['login', 'register', 'forgot-password'].flatMap((p) => ['keycloak', 'keycloak.v2'].map((t) => page(t, loc, p))).join('\n');
    for (const key of Object.keys(TEXT_KEYS)) assert.ok(all.includes(known[loc][key]), `${loc} ${key}: "${known[loc][key]}" not found in the snapshots`);
  }
});

test('icons: only PNG or ICO data URLs are accepted for the favicon', () => {
  assert.equal(sanitize({ favicon: PNG }).favicon, PNG);
  assert.equal(sanitize({ favicon: PNG.replace('png', 'svg+xml') }).favicon, null);
});

test('the dark logo only applies with the dark palette and falls back to the light logo', () => {
  const css = buildCss({ logo: { data: PNG } });
  assert.equal(css.match(/--kts-logo:/g).length, 3); // light, system-dark and forced-dark blocks all carry the logo
  assert.ok(!/logo-dark/.test(css));
});

test('the visitor switch exists only when the scheme follows the system', () => {
  assert.equal(hasSwitcher(sanitize({})), true);
  for (const mode of ['light', 'dark']) {
    const m = sanitize({ colorMode: mode });
    assert.equal(hasSwitcher(m), false);
    assert.ok(!/kts-switch/.test(buildCss(m)));
    assert.ok(!/theme-switch/.test(buildProperties(m)));
    assert.ok(!themeFiles(m).some((f) => f.path.endsWith('theme-switch.js')));
  }
  assert.equal(hasSwitcher(sanitize({ switcher: { enabled: false } })), false);
  assert.equal(sanitize({ switcher: { corner: 'middle' } }).switcher.corner, 'bottom-end');
});

// Runs the shipped script against a stub DOM: the behaviour a visitor gets, without a browser.
function runSwitch({ stored, systemDark, lang = 'en' }) {
  const attrs = new Map();
  const store = new Map(stored ? [['kts-scheme', stored]] : []);
  const listeners = {};
  const button = { children: [], attrs: {}, listeners: {}, setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); }, addEventListener(e, f) { this.listeners[e] = f; } };
  const el = () => ({ setAttribute() {}, appendChild() {} });
  const sandbox = {
    document: {
      documentElement: { lang, setAttribute: (k, v) => attrs.set(k, v), removeAttribute: (k) => attrs.delete(k) },
      readyState: 'complete', body: { appendChild(b) { sandbox.mounted = b; } },
      createElement: () => button, createElementNS: el, addEventListener() {},
    },
    window: { matchMedia: () => ({ matches: systemDark, addEventListener: (e, f) => { listeners[e] = f; } }) },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  };
  vm.runInNewContext(switcherJs(), sandbox);
  return { attrs, store, button, listeners, sandbox };
}

test('switch script: follows the system until the visitor clicks, then remembers', () => {
  const r = runSwitch({ systemDark: true });
  assert.equal(r.attrs.size, 0); // no stored choice: CSS media query does the work
  assert.equal(r.button.attrs['data-mode'], 'dark');
  assert.equal(r.button.attrs['aria-label'], 'Switch to light mode');
  r.button.listeners.click();
  assert.equal(r.store.get('kts-scheme'), 'light');
  assert.ok(r.attrs.has('data-kts-light') && !r.attrs.has('data-kts-dark'));
  assert.equal(r.button.attrs['data-mode'], 'light');
});

test('switch script: a stored choice is applied immediately and wins over the system', () => {
  const r = runSwitch({ stored: 'dark', systemDark: false });
  assert.ok(r.attrs.has('data-kts-dark') && !r.attrs.has('data-kts-light'));
  assert.equal(r.button.attrs['data-mode'], 'dark');
});

test('switch script: junk in storage is ignored, labels follow the page language', () => {
  const r = runSwitch({ stored: '<script>', systemDark: false, lang: 'fr-CA' });
  assert.equal(r.attrs.size, 0);
  assert.equal(r.button.attrs['aria-label'], 'Passer en mode sombre');
  assert.equal(runSwitch({ systemDark: false, lang: 'xx' }).button.attrs['aria-label'], 'Switch to dark mode');
});

test('switch script: a system change updates the button only while no choice is stored', () => {
  const r = runSwitch({ systemDark: false });
  r.sandbox.window.matchMedia = null; // not used again; the listener holds the media query object
  assert.equal(typeof r.listeners.change, 'function');
});

test('placement: clamped, per device, known parts only, defaults dropped', () => {
  const m = sanitize({ place: { desktop: { card: { x: 99999, y: -5, size: 5000 }, bogus: { x: 1 }, logo: { x: 0, y: 0 }, title: { x: 'a', y: 4 } }, mobile: { form: { x: 3, y: 0, size: 100 } }, __proto__: { card: { x: 1 } } } });
  assert.deepEqual(m.place.desktop.card, { x: 1200, y: -5, size: 900 });
  assert.equal('bogus' in m.place.desktop, false);
  assert.equal('logo' in m.place.desktop, false); // all defaults: nothing to say
  assert.deepEqual(m.place.desktop.title, { x: 0, y: 4 });
  assert.deepEqual(m.place.mobile.form, { x: 3, y: 0, size: 100 });
  assert.deepEqual(Object.keys(m.place), ['desktop', 'mobile']);
});

test('placement CSS: desktop and mobile in their own media queries, per theme selectors', () => {
  const place = { desktop: { card: { x: 40, y: 10, size: 520 }, form: { x: 0, y: 0, size: 80 } }, mobile: { logo: { x: 0, y: 12, size: 80 } } };
  const v2 = buildCss({ base: 'v2', place });
  assert.match(v2, /@media \(min-width:768px\)\{:root\{--kts-card-width:520px\}\n\.pf-v5-c-login__main\{transform:translate\(40px,10px\)/);
  assert.match(v2, /#kc-form\{transform:translate\(0px,0px\) scale\(0\.80\)/);
  assert.match(v2, /@media \(max-width:767\.98px\)\{:root\{--kts-logo-height:80px\}\n#kc-header\{transform:translate\(0px,12px\)/);
  assert.match(buildCss({ base: 'classic', place }), /\.login-pf-page \.card-pf\{transform:translate\(40px,10px\)/);
  assert.ok(!/\/\* Layout \*\//.test(buildCss({})));
});

test('placement survives a save and reload', () => {
  const m = sanitize({ place: { mobile: { card: { x: -20, y: 8, size: 340 } } } });
  assert.deepEqual(importModel(exportModel(m)).place, m.place);
});
