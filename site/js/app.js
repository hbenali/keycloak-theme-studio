// Studio UI: binds the controls to the theme model, drives the two preview frames, builds the downloads.
import {
  defaults, sanitize, buildCss, themeFiles, jarFiles, exportModel, importModel, hasSwitcher, countTexts,
  BASES, FONTS, TEXT_KEYS, LOCALES, LIMITS, PARTS, PART_SELECTORS, contrast, readableOn,
} from './theme.js';
import { zip } from './zip.js';
import { setLang, detect, remember, t, getLang } from './i18n.js';
import { shrinkImage, readFile } from './image.js';
import { listDrafts, saveDraft, deleteDraft, draftName, MAX_DRAFTS } from './drafts.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const KEY = 'kts-design';

// ---------------------------------------------------------------- state

const PRESETS = [
  { label: 'Slate', dot: '#2b5fe0', model: {} },
  { label: 'Forest', dot: '#1f7a4d', model: { light: { primary: '#1f7a4d', bg: '#e6eee9', card: '#ffffff', text: '#14241b', muted: '#506257', border: '#cbd8cf' }, dark: { primary: '#6fd69b', bg: '#0c1510', card: '#14211a', text: '#e4efe8', muted: '#9bb0a2', border: '#27382d' }, radius: 6, font: 'serif' } },
  { label: 'Plum', dot: '#7a2e8e', model: { light: { primary: '#7a2e8e', bg: '#f1e7f5', card: '#ffffff', text: '#24102b', muted: '#66526d', border: '#dccbe2' }, dark: { primary: '#d59cf0', bg: '#150b19', card: '#21122a', text: '#f1e6f6', muted: '#b9a2c3', border: '#3a2547' }, background: { type: 'gradient', angle: 160, to: '#d9c3e3' }, radius: 20, font: 'rounded' } },
  { label: 'Paper', dot: '#111111', model: { light: { primary: '#111111', bg: '#f1f1ef', card: '#ffffff', text: '#111111', muted: '#5c5c58', border: '#d4d4cf' }, dark: { primary: '#f1f1ef', bg: '#0d0d0d', card: '#171717', text: '#f1f1ef', muted: '#a3a39e', border: '#2e2e2e' }, radius: 0, font: 'mono', shadow: 'none', layout: 'split' } },
  { label: 'Night', dot: '#5eead4', model: { colorMode: 'dark', dark: { primary: '#5eead4', bg: '#0a1118', card: '#111c27', text: '#e5edf5', muted: '#8fa3b6', border: '#22334a' }, background: { type: 'gradient', angle: 200, to: '#14283d' }, radius: 14, shadow: 'strong' } },
];

let model = load() || sanitize({});
let versions = { snapshots: '', tested: [] };
let messages = {}; // Keycloak's own wording: { fr: { doLogIn: 'Connexion' } }
let target = null;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : null;
  } catch { return null; }
}
let saveTimer = 0;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 400);
}
function save() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, exportModel(model)); } catch { $('#status').textContent = t('Could not save the design in this browser: it lasts until you close the page. Use Save design (.json) to keep it.'); }
}
addEventListener('pagehide', save);
// ---------------------------------------------------------------- drafts (named snapshots kept in this browser)

function initDrafts() {
  const save = () => {
    const name = draftName(model.name, new Date(), $('#draft-name').value);
    const r = saveDraft(localStorage, exportModel(model), name);
    if (!r.ok) { status(r.error); return; }
    $('#draft-name').value = '';
    status(t('Draft saved: {n}').replace('{n}', name));
    renderDrafts();
  };
  $('#draft-save').addEventListener('click', save);
  $('#draft-dock').addEventListener('click', save);
  $('#draft-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  renderDrafts();
}

function renderDrafts() {
  const list = listDrafts(localStorage);
  $('#drafts-count').textContent = list.length ? `${list.length}/${MAX_DRAFTS}` : '';
  const ul = $('#drafts-list');
  ul.replaceChildren();
  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = t('No drafts yet.');
    ul.append(li);
    return;
  }
  for (const d of list) {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.className = 'draft-name';
    label.textContent = d.name;
    const when = document.createElement('time');
    when.textContent = new Date(d.savedAt).toLocaleString(getLang(), { dateStyle: 'short', timeStyle: 'short' });
    const load = document.createElement('button');
    load.type = 'button';
    load.className = 'btn small ghost';
    load.textContent = t('Load');
    load.setAttribute('aria-label', `${t('Load')}: ${d.name}`);
    load.addEventListener('click', () => {
      if (!confirm(t('Load this draft? The design you are editing will be replaced.'))) return;
      try { model = importModel(d.design); fitBase(); status(t('Draft loaded: {n}').replace('{n}', d.name)); changed(); } catch { status('That file is not a saved design.'); }
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn small ghost';
    del.textContent = t('Delete');
    del.setAttribute('aria-label', `${t('Delete')}: ${d.name}`);
    del.addEventListener('click', () => { deleteDraft(localStorage, d.id); renderDrafts(); });
    li.append(label, when, load, del);
    ul.append(li);
  }
}

function status(msg) { $('#status').textContent = msg ? t(msg) : ''; }

// ---------------------------------------------------------------- model <-> controls

const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
function set(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], obj)[last] = value;
}

function syncControls() {
  for (const el of $$('[data-bind]')) {
    const path = el.dataset.bind;
    if (path === 'target') continue;
    const v = get(model, path);
    if (el.type === 'checkbox') el.checked = !!v;
    else if (el.type === 'radio') el.checked = el.value === v;
    else if (el !== document.activeElement || el.type === 'range') el.value = v;
  }
  for (const out of $$('[data-out]')) out.textContent = get(model, out.dataset.out) + (out.dataset.unit || '');
  { const n = $('[data-bind="name"]'); if (n && n.value === model.name) n.setAttribute('aria-invalid', 'false'); }
  $('#bg-gradient').hidden = model.background.type !== 'gradient';
  $('#bg-image').hidden = model.background.type !== 'image';
  $('#switcher-box').hidden = model.colorMode !== 'auto';
  syncSchemeButtons();
  $('#corner-field').hidden = !model.switcher.enabled;
  for (const u of Object.values(UPLOADS)) {
    const v = u.value();
    const thumb = $(`#${u.thumb}`);
    thumb.hidden = !v;
    if (v) thumb.src = v;
    $(`#${u.clear}`).hidden = !v;
  }
  $('#logo-dark-field').hidden = !model.logo.data;
  syncTexts();
  $('#dock-name').textContent = model.name;
  $$('.name').forEach((n) => { n.textContent = model.name; });
  updateRatios();
  updateBaseAvailability();
  syncPlaceList();
}

function onInput(e) {
  const el = e.target.closest('[data-bind]');
  if (!el || el.dataset.bind === 'target') return;
  const path = el.dataset.bind;
  let value;
  if (el.type === 'checkbox') value = el.checked;
  else if (el.type === 'radio') { if (!el.checked) return; value = el.value; }
  else if (el.type === 'range') value = Number(el.value);
  else value = el.value;
  if (el.type === 'text' && el.maxLength === 7 && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return; // wait for a full colour
  if (path === 'name') { // keep what is typed out of the model until it is a valid name, instead of silently reverting to the default
    const ok = sanitize({ name: value }).name === value;
    el.setAttribute('aria-invalid', String(!ok));
    if (!ok) return;
  }
  set(model, path, value);
  model = sanitize(model);
  changed();
}

function changed() {
  syncControls();
  renderPreview();
  persist();
}

// ---------------------------------------------------------------- generated controls

const PALETTE_FIELDS = [['primary', 'Accent'], ['bg', 'Page'], ['card', 'Card'], ['text', 'Text'], ['muted', 'Quiet text'], ['border', 'Lines']];
function buildPalettes() {
  const host = $('#palettes');
  for (const [scheme, title] of [['light', 'Light palette'], ['dark', 'Dark palette']]) {
    const box = document.createElement('div');
    box.className = 'palette';
    box.dataset.scheme = scheme;
    const h = document.createElement('h3');
    h.textContent = title;
    box.append(h);
    for (const [k, label] of PALETTE_FIELDS) {
      const row = document.createElement('div');
      row.className = 'swatch-row';
      const l = document.createElement('span');
      l.textContent = label;
      const wrap = document.createElement('label');
      wrap.className = 'color';
      const c = document.createElement('input');
      c.type = 'color';
      c.dataset.bind = `${scheme}.${k}`;
      c.setAttribute('aria-label', `${title}: ${label}`);
      const tx = document.createElement('input');
      tx.type = 'text';
      tx.dataset.bind = `${scheme}.${k}`;
      tx.maxLength = 7;
      tx.spellcheck = false;
      tx.setAttribute('aria-label', `${title}: ${label} hex`);
      wrap.append(c, tx);
      row.append(l, wrap);
      if (k === 'primary' || k === 'text') {
        const r = document.createElement('span');
        r.className = 'ratio';
        r.dataset.ratio = `${scheme}.${k}`;
        r.setAttribute('data-no-i18n', '');
        row.append(r);
      }
      box.append(row);
    }
    host.append(box);
  }
}

function updateRatios() {
  for (const r of $$('[data-ratio]')) {
    const [scheme, k] = r.dataset.ratio.split('.');
    const p = model[scheme];
    const ratio = k === 'primary' ? contrast(p.primary, readableOn(p.primary)) : contrast(p.text, p.card);
    const fr = getLang() === 'fr';
    const n = ratio.toFixed(1).replace('.', fr ? ',' : '.');
    r.textContent = k === 'primary' ? (fr ? `texte du bouton ${n}:1` : `button text ${n}:1`) : (fr ? `texte sur carte ${n}:1` : `text on card ${n}:1`);
    r.classList.toggle('bad', ratio < 4.5);
    r.title = t(ratio < 4.5 ? 'Below 4.5:1, the minimum for body text (WCAG AA)' : 'Meets WCAG AA (4.5:1)');
  }
  $('#palettes [data-scheme="light"]').hidden = model.colorMode === 'dark';
  $('#palettes [data-scheme="dark"]').hidden = model.colorMode === 'light';
}

// ---- Words: one set of reworded texts per language, Keycloak's own wording as the placeholder
const textInputs = {};
let wordsLocale = 'en';
const localeName = (l) => {
  try { return new Intl.DisplayNames([getLang()], { type: 'language' }).of(l.replace('_', '-')) || l; } catch { return l; }
};

function buildWords() {
  const sel = $('#words-locale');
  sel.replaceChildren();
  for (const l of LOCALES) {
    const o = new Option(`${localeName(l)} (${l})`, l);
    o.setAttribute('data-no-i18n', '');
    sel.add(o);
  }
  sel.value = wordsLocale;
  const host = $('#texts');
  for (const key of Object.keys(TEXT_KEYS)) {
    const label = document.createElement('label');
    label.className = 'field';
    label.setAttribute('data-no-i18n', '');
    const span = document.createElement('span');
    span.className = 'label';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = LIMITS.text;
    input.autocomplete = 'off';
    input.addEventListener('input', () => {
      const v = input.value.trim();
      const cur = { ...(model.texts[wordsLocale] || {}) };
      if (v) cur[key] = v; else delete cur[key];
      model.texts = { ...model.texts, [wordsLocale]: cur };
      model = sanitize(model);
      renderPreview();
      persist();
    });
    label.append(span, input);
    host.append(label);
    textInputs[key] = { input, span };
  }
  sel.addEventListener('change', () => {
    wordsLocale = sel.value;
    if (PREVIEW_LOCALES.includes(wordsLocale)) { ui.locale = wordsLocale; $('#preview-locale').value = wordsLocale; }
    syncTexts();
    renderPreview();
  });
}

function wording(loc, key) { return (messages[loc] && messages[loc][key]) || (messages.en && messages.en[key]) || TEXT_KEYS[key]; }

function syncTexts() {
  const rtl = wordsLocale === 'ar' || wordsLocale === 'fa';
  for (const [key, { input, span }] of Object.entries(textInputs)) {
    span.textContent = wording(wordsLocale, key);
    span.lang = wordsLocale.replace('_', '-');
    input.placeholder = wording(wordsLocale, key);
    input.dir = rtl ? 'rtl' : 'ltr';
    if (document.activeElement !== input) input.value = (model.texts[wordsLocale] || {})[key] || '';
  }
  $('#words-nopreview').hidden = PREVIEW_LOCALES.includes(wordsLocale);
  $('#words-locale').value = wordsLocale;
}

function buildFonts() {
  const sel = $('#font');
  for (const [k, [name]] of Object.entries(FONTS)) sel.add(new Option(name, k));
}

function buildPresets() {
  const host = $('#presets');
  for (const p of PRESETS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset';
    const dot = document.createElement('i');
    dot.style.background = p.dot;
    b.append(dot, p.label);
    b.addEventListener('click', () => {
      const d = defaults();
      const keep = { name: model.name, base: model.base, logo: model.logo, favicon: model.favicon, texts: model.texts, place: model.place, hideLocale: model.hideLocale, showBrandText: model.showBrandText, switcher: model.switcher, customCss: model.customCss, card: model.card, banner: model.banner, tooltip: model.tooltip };
      model = sanitize({ ...d, ...p.model, light: { ...d.light, ...p.model.light }, dark: { ...d.dark, ...p.model.dark }, background: { ...d.background, ...p.model.background, image: model.background.image }, ...keep });
      changed();
    });
    host.append(b);
  }
}

// ---------------------------------------------------------------- tabs

let selectTab = () => {};
function initTabs() {
  const tabs = $$('[role="tab"]');
  const select = (tab) => {
    for (const x of tabs) {
      const on = x === tab;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      $(`#${x.getAttribute('aria-controls')}`).hidden = !on;
    }
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (n === null) return;
      e.preventDefault();
      const next = tabs[(n + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
  });
  selectTab = (id) => select($(`#${id}`));
}

// ---------------------------------------------------------------- image uploads (choose or drop; big images are shrunk)

const RASTER = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const UPLOADS = {
  logo: { thumb: 'logo-thumb', clear: 'logo-clear', input: 'logo-file', value: () => model.logo.data, store: (v) => { model.logo.data = v; if (!v) model.logo.dark = null; }, opts: { types: RASTER, max: 640, keep: 'png', bytes: LIMITS.logoBytes } },
  logoDark: { thumb: 'logo-dark-thumb', clear: 'logo-dark-clear', input: 'logo-dark-file', value: () => model.logo.dark, store: (v) => { model.logo.dark = v; }, opts: { types: RASTER, max: 640, keep: 'png', bytes: LIMITS.logoBytes } },
  favicon: { thumb: 'favicon-thumb', clear: 'favicon-clear', input: 'favicon-file', value: () => model.favicon, store: (v) => { model.favicon = v; }, opts: { types: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/x-icon', 'image/vnd.microsoft.icon'], square: 64, bytes: LIMITS.faviconBytes } },
  background: { thumb: 'bg-thumb', clear: 'bg-clear', input: 'bg-file', value: () => model.background.image, store: (v) => { model.background.image = v; model.background.type = v ? 'image' : (model.background.type === 'image' ? 'color' : model.background.type); }, opts: { types: ['image/png', 'image/jpeg', 'image/webp'], max: 1920, keep: 'jpeg', bytes: LIMITS.imageBytes } },
};

async function takeFile(name, file) {
  const u = UPLOADS[name];
  try {
    const dataUrl = await shrinkImage(file, u.opts);
    const previous = model;
    model = structuredClone(model);
    u.store(dataUrl);
    model = sanitize(model);
    if (!u.value()) { model = previous; throw new Error('That image could not be used.'); }
    status('');
    changed();
  } catch (err) { status(err.message); }
}

function initUploads() {
  for (const [name, u] of Object.entries(UPLOADS)) {
    $(`#${u.input}`).addEventListener('change', (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (f) takeFile(name, f);
    });
    $(`#${u.clear}`).addEventListener('click', () => { u.store(null); model = sanitize(model); changed(); });
  }
  for (const zone of $$('[data-drop]')) {
    const name = zone.dataset.drop;
    zone.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); zone.classList.add('over'); } });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('over');
      const f = e.dataTransfer.files[0];
      if (f) takeFile(name, f);
    });
  }
}

// ---------------------------------------------------------------- preview

const PAGES = [
  ['login', 'Sign in'], ['login-error', 'Sign-in error'], ['register', 'Register'], ['forgot-password', 'Forgot password'],
  ['update-password', 'New password'], ['configure-otp', 'One-time code'], ['update-profile', 'Update profile'], ['terms', 'Terms'],
  ['logout-confirm', 'Sign out'], ['error', 'Error'],
];
const PREVIEW_LOCALES = ['en', 'fr', 'de', 'es', 'ar'];
const ui = { page: 'login', device: 'both', scheme: 'system', locale: 'en', realm: 'Acme', edit: false, sel: null, tipDemo: false };
const frames = { desktop: $('#dev-desktop iframe'), mobile: $('#dev-mobile iframe') };
const tracked = new WeakMap();
const systemDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
const effectiveDark = () => (ui.scheme === 'system' ? systemDark() : ui.scheme === 'dark');

function snapshotSrc() { return `snapshots/${model.base === 'v2' ? 'keycloak.v2' : 'keycloak'}/${ui.locale}/${ui.page}.html`; }

function renderPreview() {
  const src = snapshotSrc();
  for (const f of Object.values(frames)) {
    if (f.dataset.src !== src) { f.dataset.src = src; f.src = src; } else applyTo(f);
  }
  const bits = [BASES[model.base].parent];
  if (countTexts(model)) bits.push(t('reworded texts'));
  if (model.logo.data) bits.push(t('logo'));
  if (Object.values(model.place).some((d) => Object.keys(d).length)) bits.push(t('layout'));
  bits.push(themeSize());
  $('#dock-meta').textContent = bits.join(' · ');
  if ($('#css-out').closest('details').open) $('#css-out').textContent = buildCss(model, { assets: 'files' });
  $('#snap-version').textContent = versions.snapshots ? `Keycloak ${versions.snapshots}` : t('a real server');
}

function themeSize() {
  const bytes = themeFiles(model).reduce((n, f) => n + f.data.length, 0);
  return bytes > 1024 * 1024 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const deviceOf = (frame) => (frame === frames.mobile ? 'mobile' : 'desktop');

function applyTo(frame) {
  const doc = frame.contentDocument;
  if (!doc || !doc.documentElement || !doc.head || !doc.body) return;
  if (doc.location.href === 'about:blank') return; // snapshot not loaded yet: it would inherit this page's CSP
  let style = doc.getElementById('kts-theme');
  if (!style) {
    style = doc.createElement('style');
    style.id = 'kts-theme';
    doc.head.append(style);
    const extra = doc.createElement('style');
    extra.id = 'kts-preview';
    extra.textContent = PREVIEW_CSS;
    doc.head.append(extra);
    markParts(doc);
    wireEditing(frame, doc);
  }
  style.textContent = buildCss(model);
  const root = doc.documentElement;
  root.toggleAttribute('data-kts-dark', ui.scheme === 'dark');
  root.toggleAttribute('data-kts-light', ui.scheme === 'light');
  root.toggleAttribute('data-kts-edit', ui.edit);
  applyTexts(doc);
  const brand = doc.getElementById('kc-header-wrapper');
  if (brand) brand.textContent = ui.realm;
  syncSwitch(doc);
  syncBanner(doc);
  syncTipDemo(doc);
  drawSelection(frame, doc);
}

// Preview-only rules: editing outlines, and nothing else (the real page never sees them).
const PREVIEW_CSS = `*{caret-color:transparent} html{scrollbar-width:none}
html[data-kts-edit] [data-kts-part]{cursor:grab;touch-action:none}
html[data-kts-edit] [data-kts-part]:hover{outline:2px dashed #0b8f8f;outline-offset:2px}
html[data-kts-edit] *{user-select:none;-webkit-user-select:none}
#kts-sel{position:absolute;z-index:2147483000;pointer-events:none;border:2px solid #0b8f8f;box-shadow:0 0 0 1px #fff;display:none}
#kts-sel b{position:absolute;left:-2px;top:-22px;background:#0b8f8f;color:#fff;font:600 12px/18px system-ui,sans-serif;padding:0 6px;border-radius:3px;white-space:nowrap}
#kts-sel i{position:absolute;right:-9px;bottom:-9px;width:16px;height:16px;background:#fff;border:2px solid #0b8f8f;border-radius:50%;pointer-events:auto;cursor:nwse-resize}`;

function markParts(doc) {
  const sel = PART_SELECTORS[model.base];
  for (const [part, s] of Object.entries(sel)) for (const el of doc.querySelectorAll(s)) el.setAttribute('data-kts-part', part);
}

// The light/dark switch the theme ships as a script: the preview frames cannot run scripts, so draw the same button.
function syncSwitch(doc) {
  let b = doc.querySelector('.kts-switch');
  if (!hasSwitcher(model)) { if (b) b.remove(); return; }
  if (!b) {
    b = doc.createElement('button');
    b.type = 'button';
    b.className = 'kts-switch';
    const NS = 'http://www.w3.org/2000/svg';
    for (const [cls, d] of [['kts-sun', 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2V1zm0 19h2v3h-2v-3zM1 11h3v2H1v-2zm19 0h3v2h-3v-2zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zm12.1 12.1 1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zM5.6 19.8l-1.4-1.4 2.1-2.1 1.4 1.4-2.1 2.1zM18.4 6.3l-1.4 1.4-2.1-2.1 1.4-1.4 2.1 2.1z'], ['kts-moon', 'M21 14.5A9 9 0 0 1 9.5 3 9 9 0 1 0 21 14.5z']]) {
      const svg = doc.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('class', cls);
      svg.setAttribute('aria-hidden', 'true');
      const p = doc.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      svg.append(p);
      b.append(svg);
    }
    b.addEventListener('click', () => {
      if (ui.edit) return;
      setPreviewScheme(effectiveDark() ? 'light' : 'dark');
    });
    doc.body.append(b);
  }
  b.dataset.mode = effectiveDark() ? 'dark' : 'light';
  b.setAttribute('aria-label', effectiveDark() ? 'Switch to light mode' : 'Switch to dark mode');
}

// The collapsible banner is a theme script too: draw its toggle in the preview.
function syncBanner(doc) {
  for (const alertEl of doc.querySelectorAll(PART_SELECTORS[model.base].banner)) {
    let b = alertEl.querySelector('.kts-banner-toggle');
    const label = () => {
      const open = !alertEl.hasAttribute('data-kts-collapsed');
      const btn = alertEl.querySelector('.kts-banner-toggle');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', t(open ? 'Collapse message' : 'Show message'));
    };
    if (!model.banner.collapsible) { if (b) b.remove(); alertEl.removeAttribute('data-kts-collapsed'); continue; }
    if (!b) {
      b = doc.createElement('button');
      b.type = 'button';
      b.className = 'kts-banner-toggle';
      const NS = 'http://www.w3.org/2000/svg';
      const svg = doc.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const p = doc.createElementNS(NS, 'path');
      p.setAttribute('d', 'M7.4 15.4 12 10.8l4.6 4.6L18 14l-6-6-6 6z');
      svg.append(p);
      b.append(svg);
      b.addEventListener('click', (e) => {
        if (ui.edit) return;
        e.stopPropagation();
        alertEl.toggleAttribute('data-kts-collapsed');
        label();
      });
      alertEl.append(b);
    }
    label();
  }
}

// Keycloak shows tooltips only on hover, which the static preview cannot do: draw one under the first field on request.
function syncTipDemo(doc) {
  let tip = doc.getElementById('kts-tipdemo');
  const field = doc.querySelector('#kc-page-title') || doc.querySelector('input');
  if (!ui.tipDemo || !field) { if (tip) tip.remove(); return; }
  const v2 = model.base === 'v2';
  const pre = v2 ? 'pf-v5-c-tooltip' : 'pf-c-tooltip';
  if (!tip) {
    tip = doc.createElement('div');
    tip.id = 'kts-tipdemo';
    tip.setAttribute('role', 'tooltip');
    const arrow = doc.createElement('div');
    const content = doc.createElement('div');
    tip.append(arrow, content);
    doc.body.append(tip);
  }
  tip.className = pre;
  tip.children[0].className = pre + '__arrow';
  tip.children[1].className = pre + '__content';
  tip.children[1].textContent = t('Sample tooltip');
  const r = field.getBoundingClientRect();
  const y = r.bottom + (doc.defaultView.scrollY || 0) + 10;
  tip.style.setProperty('position', 'absolute');
  tip.style.setProperty('z-index', '2147482000');
  tip.style.setProperty('top', y + 'px');
  tip.style.setProperty('left', Math.round(r.left + 16) + 'px');
  tip.style.setProperty('pointer-events', 'none');
}

// "Always light" / "Always dark" themes have one palette: the other preview buttons would show nothing new.
function syncSchemeButtons() {
  const only = model.colorMode === 'auto' ? null : model.colorMode;
  if (only && ui.scheme !== only) setPreviewScheme(only);
  for (const b of $$('#schemes button')) {
    const off = only !== null && b.dataset.scheme !== only;
    b.disabled = off;
    if (off) b.title = t(only === 'dark' ? 'This theme is always dark (Colour tab)' : 'This theme is always light (Colour tab)');
    else b.removeAttribute('title');
  }
}

function setPreviewScheme(s) {
  ui.scheme = s;
  $$('#schemes button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.scheme === s)));
  for (const f of Object.values(frames)) applyTo(f);
}

function applyTexts(doc) {
  const loc = ui.locale;
  let list = tracked.get(doc);
  if (!list) {
    list = [];
    const defs = new Map(Object.keys(TEXT_KEYS).map((k) => [wording(loc, k), k]));
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const key = defs.get(n.nodeValue.trim());
      if (key) list.push({ node: n, key, orig: n.nodeValue, def: n.nodeValue.trim() });
    }
    for (const input of doc.querySelectorAll('input[type="submit"]')) {
      const key = defs.get(input.value.trim());
      if (key) list.push({ node: input, key, orig: input.value, def: input.value.trim() });
    }
    tracked.set(doc, list);
  }
  const mine = model.texts[loc] || {};
  for (const { node, key, orig, def } of list) {
    const text = mine[key];
    if (node.nodeType === 3) node.nodeValue = text ? orig.replace(def, () => text) : orig;
    else node.value = text || orig;
  }
}

// ---- stage chrome

function fit() {
  const bench = $('#bench');
  const w = bench.clientWidth - 40;
  const showD = ui.device !== 'mobile';
  const showM = ui.device !== 'desktop';
  $('#dev-desktop').hidden = !showD;
  $('#dev-mobile').hidden = !showM;
  const gap = showD && showM ? 36 : 0;
  const need = (showD ? 1280 : 0) + (showM ? 390 + 36 : 0);
  let s = (w - gap) / need;
  s = Math.max(0.28, Math.min(s, ui.device === 'mobile' ? 0.9 : 0.8));
  bench.style.setProperty('--s', s.toFixed(3));
}

function initStage() {
  const pages = $('#pages');
  for (const [id, label] of PAGES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.dataset.page = id;
    b.setAttribute('aria-pressed', String(id === ui.page));
    b.addEventListener('click', () => {
      ui.page = id;
      $$('button', pages).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('#url-desktop').textContent = `sso.example.com/realms/acme/${id === 'login' ? 'protocol/openid-connect/auth' : 'login-actions/' + id}`;
      renderPreview();
    });
    pages.append(b);
  }
  for (const f of Object.values(frames)) f.addEventListener('load', () => { tracked.delete(f.contentDocument); applyTo(f); syncPlaceList(); });
  const seg = (host, attr, apply) => $$('button', $(host)).forEach((b) => b.addEventListener('click', () => {
    $$('button', $(host)).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    apply(b.dataset[attr]);
  }));
  seg('#devices', 'device', (v) => { ui.device = v; fit(); });
  seg('#schemes', 'scheme', (v) => setPreviewScheme(v));
  $('#tip-demo').addEventListener('change', (e) => { ui.tipDemo = e.target.checked; for (const f of Object.values(frames)) applyTo(f); });
  $('#realm-name').addEventListener('input', (e) => { ui.realm = e.target.value || 'Acme'; for (const f of Object.values(frames)) applyTo(f); });
  $('#preview-locale').addEventListener('change', (e) => {
    ui.locale = e.target.value;
    wordsLocale = ui.locale;
    syncTexts();
    renderPreview();
  });
  $('#edit-toggle').addEventListener('click', () => {
    ui.edit = !ui.edit;
    $('#edit-toggle').setAttribute('aria-pressed', String(ui.edit));
    if (ui.edit) selectTab('tab-place'); else ui.sel = null;
    for (const f of Object.values(frames)) applyTo(f);
    syncPlaceList();
  });
  new ResizeObserver(fit).observe($('#bench'));
  fit();
}

// ---------------------------------------------------------------- layout editor: drag and resize in the preview, numbers in the panel

let placeDevice = 'desktop';
const placeRows = {};

const entry = (dev, part) => model.place[dev][part] || { x: 0, y: 0 };
function sizeOf(dev, part, doc) {
  const e = model.place[dev][part];
  if (e && e.size !== undefined) return e.size;
  if (PARTS[part].size === 'scale') return 100;
  if (part === 'logo') return model.logo.height;
  const el = doc && doc.querySelector(`[data-kts-part="${part}"]`);
  return el ? Math.round(el.getBoundingClientRect().width) : model.cardWidth;
}

function updatePlace(dev, part, patch) {
  const next = { ...model.place[dev], [part]: { ...entry(dev, part), ...patch } };
  model.place = { ...model.place, [dev]: next };
  model = sanitize(model);
  changed();
}

function buildPlaceList() {
  const host = $('#place-list');
  for (const [part, def] of Object.entries(PARTS)) {
    const row = document.createElement('div');
    row.className = 'place-row';
    row.dataset.part = part;
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'place-name';
    name.textContent = def.label;
    name.addEventListener('click', () => { ui.sel = { device: placeDevice, part }; syncPlaceList(); drawAll(); });
    const mk = (label, key, min, max) => {
      const l = document.createElement('label');
      l.className = 'num';
      const sp = document.createElement('span');
      sp.textContent = label;
      const i = document.createElement('input');
      i.type = 'number';
      i.min = String(min);
      i.max = String(max);
      i.step = '1';
      i.addEventListener('change', () => {
        if (i.value === '') return;
        updatePlace(placeDevice, part, { [key]: Number(i.value) });
      });
      l.append(sp, i);
      return { l, i };
    };
    const x = mk('X', 'x', -1200, 1200);
    const y = mk('Y', 'y', -1200, 1200);
    const sz = mk(def.size === 'width' ? 'width' : def.size === 'height' ? 'height' : 'scale', 'size', def.min, def.max);
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'btn small ghost';
    reset.textContent = 'Reset';
    reset.addEventListener('click', () => {
      const next = { ...model.place[placeDevice] };
      delete next[part];
      model.place = { ...model.place, [placeDevice]: next };
      changed();
    });
    row.append(name, x.l, y.l, sz.l, reset);
    host.append(row);
    placeRows[part] = { row, x: x.i, y: y.i, size: sz.i, reset };
  }
  $$('#place-device button').forEach((b) => b.addEventListener('click', () => {
    placeDevice = b.dataset.device;
    $$('#place-device button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    syncPlaceList();
  }));
  $('#place-reset').addEventListener('click', () => {
    model.place = { ...model.place, [placeDevice]: {} };
    changed();
  });
}

function syncPlaceList() {
  const doc = frames[placeDevice].contentDocument;
  for (const [part, r] of Object.entries(placeRows)) {
    const e = model.place[placeDevice][part];
    if (document.activeElement !== r.x) r.x.value = e ? e.x : 0;
    if (document.activeElement !== r.y) r.y.value = e ? e.y : 0;
    if (document.activeElement !== r.size) r.size.value = e && e.size !== undefined ? e.size : '';
    r.size.placeholder = String(doc && doc.body ? sizeOf(placeDevice, part, doc) : '');
    r.reset.disabled = !e;
    r.row.classList.toggle('selected', !!ui.sel && ui.sel.part === part && ui.sel.device === placeDevice);
  }
  $('#place-reset').disabled = !Object.keys(model.place[placeDevice]).length;
}

let raf = 0;
function wireEditing(frame, doc) {
  const dev = deviceOf(frame);
  let drag = null;
  doc.addEventListener('pointerdown', (e) => {
    if (!ui.edit || e.button !== 0) return;
    const handle = e.target.closest && e.target.closest('#kts-sel i');
    const partEl = e.target.closest && e.target.closest('[data-kts-part]');
    if (!handle && !partEl) { ui.sel = null; drawAll(); syncPlaceList(); return; }
    e.preventDefault();
    const part = handle ? ui.sel.part : partEl.dataset.ktsPart;
    ui.sel = { device: dev, part };
    placeDevice = dev;
    $$('#place-device button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.device === dev)));
    const rect = doc.querySelector(`[data-kts-part="${part}"]`).getBoundingClientRect();
    const e0 = entry(dev, part);
    drag = { mode: handle ? 'resize' : 'move', part, x0: e0.x, y0: e0.y, size0: sizeOf(dev, part, doc), w0: rect.width, px: e.clientX, py: e.clientY };
    (handle || partEl).setPointerCapture?.(e.pointerId);
    syncPlaceList();
    drawAll();
  }, true);
  doc.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.px;
    const dy = e.clientY - drag.py;
    let patch;
    if (drag.mode === 'move') patch = { x: Math.round(drag.x0 + dx), y: Math.round(drag.y0 + dy) };
    else if (PARTS[drag.part].size === 'width') patch = { size: Math.round(drag.size0 + dx * 2) };
    else if (PARTS[drag.part].size === 'height') patch = { size: Math.round(drag.size0 + dy) };
    else patch = { size: Math.round(drag.size0 * Math.max(0.2, (drag.w0 + dx) / Math.max(1, drag.w0))) };
    const part = drag.part;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => updatePlace(dev, part, patch));
  }, true);
  const end = () => { drag = null; };
  doc.addEventListener('pointerup', end, true);
  doc.addEventListener('pointercancel', end, true);
  doc.addEventListener('click', (e) => { if (ui.edit) { e.preventDefault(); e.stopPropagation(); } }, true);
}

function drawAll() { for (const f of Object.values(frames)) drawSelection(f, f.contentDocument); }

function drawSelection(frame, doc) {
  if (!doc || !doc.body) return;
  let box = doc.getElementById('kts-sel');
  const show = ui.edit && ui.sel && ui.sel.device === deviceOf(frame);
  const el = show ? doc.querySelector(`[data-kts-part="${ui.sel.part}"]`) : null;
  if (!el) { if (box) box.style.display = 'none'; return; }
  if (!box) {
    box = doc.createElement('div');
    box.id = 'kts-sel';
    box.append(doc.createElement('b'), doc.createElement('i'));
    doc.body.append(box);
  }
  const r = el.getBoundingClientRect();
  const win = doc.defaultView;
  box.style.display = 'block';
  box.style.left = `${r.left + win.scrollX}px`;
  box.style.top = `${r.top + win.scrollY}px`;
  box.style.width = `${r.width}px`;
  box.style.height = `${r.height}px`;
  box.firstChild.textContent = PARTS[ui.sel.part].label;
}

// ---------------------------------------------------------------- downloads

function download(name, bytes, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function initDownloads() {
  $('#dl-zip').addEventListener('click', () => download(`${model.name}.zip`, zip(themeFiles(model)), 'application/zip'));
  $('#dl-jar').addEventListener('click', () => download(`${model.name}.jar`, zip(jarFiles(model)), 'application/java-archive'));
  $('#save').addEventListener('click', () => download(`${model.name}.theme.json`, new TextEncoder().encode(exportModel(model)), 'application/json'));
  $('#load-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { model = importModel(await readFile(f, 'text', 6 * 1024 * 1024)); fitBase(); status(''); changed(); } catch { status('That file is not a saved design.'); }
  });
  const reset = () => {
    if (!confirm(t('Start over? Your current design will be lost.'))) return;
    model = sanitize({}); fitBase(); status(''); changed();
  };
  $('#reset').addEventListener('click', reset);
  initDrafts();
  $('#reset-dock').addEventListener('click', reset);
  $('details', $('#panel-code')).addEventListener('toggle', renderPreview);
}

// ---------------------------------------------------------------- Keycloak versions and documents

function initTarget() {
  const sel = $('#target');
  for (const v of versions.tested) {
    const o = new Option(`${v.version}${v.v2 ? '' : ' (classic only)'}`, v.version);
    o.setAttribute('data-no-i18n', '');
    sel.add(o);
  }
  sel.value = versions.tested.at(-1)?.version || '';
  target = sel.value;
  sel.addEventListener('change', () => {
    target = sel.value;
    fitBase();
    changed();
  });
}

// A Keycloak version without keycloak.v2 forces the classic base: used when the target changes and after reset or import.
function fitBase() {
  const v = versions.tested.find((x) => x.version === target);
  if (v && !v.v2 && model.base === 'v2') {
    model.base = 'classic';
    $('#status').textContent = t('Keycloak {v} has no keycloak.v2 theme: switched to the classic base.').replace('{v}', target);
  }
}

function updateBaseAvailability() {
  const v = versions.tested.find((x) => x.version === target);
  $('input[name="base"][value="v2"]').disabled = !!v && !v.v2;
}

async function loadDocs() {
  for (const name of ['install', 'versions']) {
    const host = $(`#doc-${name}`);
    let res = await fetch(`docs/${name}.${getLang()}.html`).catch(() => null);
    if (!res || !res.ok) res = await fetch(`docs/${name}.en.html`).catch(() => null);
    if (!res || !res.ok) continue;
    const parsed = new DOMParser().parseFromString(await res.text(), 'text/html');
    host.replaceChildren(...[...parsed.body.childNodes].map((n) => document.importNode(n, true)));
  }
  $$('.name').forEach((n) => { n.textContent = model.name; });
  const tbody = $('#versions-table tbody');
  if (tbody) {
    tbody.replaceChildren();
    for (const v of versions.tested) {
      const tr = document.createElement('tr');
      for (const [text, cls] of [[v.version, 'ver'], [v.classic ? '✓' : '–', v.classic ? 'yes' : 'no'], [v.v2 ? '✓' : '–', v.v2 ? 'yes' : 'no']]) {
        const td = document.createElement('td');
        td.textContent = text;
        td.className = cls;
        tr.append(td);
      }
      tbody.append(tr);
    }
    const meta = $('#versions-meta');
    if (meta) meta.textContent = t('Pages in the preview were captured from Keycloak {v}.').replace('{v}', versions.snapshots);
  }
}

// ---------------------------------------------------------------- views, scheme, language

function initViews() {
  const show = () => {
    const v = ['studio', 'install', 'versions'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'studio';
    for (const s of $$('.view')) s.hidden = s.id !== `view-${v}`;
    for (const a of $$('nav [data-view]')) {
      if (a.dataset.view === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    if (v === 'studio') requestAnimationFrame(fit);
    else scrollTo(0, 0);
  };
  addEventListener('hashchange', show);
  show();

  const btn = $('#scheme');
  const dark = () => ({ dark: true, light: false }[document.documentElement.dataset.scheme] ?? systemDark());
  const label = () => { btn.textContent = dark() ? '☾' : '☀'; };
  label();
  btn.addEventListener('click', () => {
    const next = dark() ? 'light' : 'dark';
    document.documentElement.dataset.scheme = next;
    try { localStorage.setItem('kts-scheme', next); } catch { /* ignore */ }
    label();
  });

  const lang = $('#lang');
  lang.value = detect();
  lang.addEventListener('change', async () => { remember(lang.value); await applyLang(); });
}

async function applyLang() {
  setLang($('#lang').value);
  for (const o of $('#words-locale').options) o.text = `${localeName(o.value)} (${o.value})`;
  updateRatios();
  renderPreview();
  await loadDocs();
}

// ---------------------------------------------------------------- start

async function start() {
  try {
    const [v, m] = await Promise.all([fetch('data/versions.json'), fetch('data/messages.json')]);
    if (v.ok) versions = await v.json();
    if (m.ok) messages = await m.json();
  } catch { /* the studio still works without the table or the placeholders */ }
  buildPalettes();
  buildWords();
  buildFonts();
  buildPresets();
  buildPlaceList();
  initTabs();
  initUploads();
  initStage();
  initDownloads();
  initTarget();
  initViews();
  document.addEventListener('input', onInput);
  document.addEventListener('change', onInput);
  changed();
  await applyLang();
}
start();
