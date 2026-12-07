// Theme model, validation and generation. Pure functions: no DOM, no network, so Node can test them.
//
// A theme is CSS-only on top of one of Keycloak's own login themes ("parent"):
//   v2      -> keycloak.v2 (PatternFly 5, Keycloak 24+)
//   classic -> keycloak    (PatternFly 3/4, every version)
// No FreeMarker template is overridden, which is what keeps one theme working across Keycloak versions.

export const BASES = {
  v2: { parent: 'keycloak.v2', styles: 'css/styles.css', title: 'keycloak.v2 (PatternFly 5)' },
  classic: { parent: 'keycloak', styles: 'css/login.css', title: 'keycloak (classic)' },
};

export const FONTS = {
  system: ['System UI', 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif'],
  humanist: ['Humanist', 'Seravek,"Gill Sans Nova",Ubuntu,Calibri,"DejaVu Sans",source-sans-pro,sans-serif'],
  serif: ['Serif', 'Charter,"Bitstream Charter","Sitka Text",Cambria,serif'],
  rounded: ['Rounded', 'ui-rounded,"Hiragino Maru Gothic ProN",Quicksand,Comfortaa,Manjari,"Arial Rounded MT",Calibri,sans-serif'],
  mono: ['Monospace', 'ui-monospace,"Cascadia Code","Source Code Pro",Menlo,Consolas,"DejaVu Sans Mono",monospace'],
};

export const SHADOWS = {
  none: 'none',
  soft: '0 8px 30px rgba(15,23,42,.12)',
  strong: '0 18px 60px rgba(15,23,42,.35)',
};

// Message keys a theme can reword, with Keycloak's English text (checked against the snapshots by the tests).
export const TEXT_KEYS = {
  loginAccountTitle: 'Sign in to your account',
  usernameOrEmail: 'Username or email',
  password: 'Password',
  doLogIn: 'Sign In',
  doForgotPassword: 'Forgot Password?',
  noAccount: 'New user?',
  doRegister: 'Register',
  rememberMe: 'Remember me',
};

// Locales Keycloak ships message bundles for (messages_<locale>.properties); zh_CN and zh_TW are the older names.
export const LOCALES = ['ar', 'az', 'ca', 'cs', 'da', 'de', 'el', 'en', 'es', 'eu', 'fa', 'fi', 'fr', 'hr', 'hu', 'hy', 'id', 'it', 'ja', 'ka', 'kk', 'ko', 'ky', 'lt', 'lv', 'nl', 'no', 'pl', 'pt', 'pt_BR', 'ro', 'ru', 'sk', 'sl', 'sv', 'th', 'tr', 'uk', 'vi', 'zh_CN', 'zh_Hans', 'zh_Hant', 'zh_TW'];

// Parts of a sign-in page the user can move and resize. `size` means: width in px (card), height in px (logo),
// scale in percent (everything else). Placement is stored per device because a layout that works on a wide screen
// rarely works on a phone: desktop applies from 768px up, mobile below.
export const PARTS = {
  logo: { label: 'Logo', size: 'height', min: 24, max: 240 },
  card: { label: 'Card', size: 'width', min: 280, max: 900 },
  title: { label: 'Page title', size: 'scale', min: 40, max: 250 },
  form: { label: 'Form', size: 'scale', min: 40, max: 250 },
  social: { label: 'Social sign-in', size: 'scale', min: 40, max: 250 },
  info: { label: 'Register link', size: 'scale', min: 40, max: 250 },
  locale: { label: 'Language selector', size: 'scale', min: 40, max: 250 },
  banner: { label: 'Message banner', size: 'scale', min: 40, max: 250 },
};
export const DEVICES = ['desktop', 'mobile'];
export const MOVE_LIMIT = 1200;
export const PART_SELECTORS = {
  v2: { logo: '#kc-header', card: '.pf-v5-c-login__main', title: '#kc-page-title', form: '#kc-form', social: '#kc-social-providers', info: '#kc-info', locale: '.pf-v5-c-login__main-header-utilities', banner: '.pf-v5-c-alert' },
  classic: { logo: '#kc-header', card: '.login-pf-page .card-pf', title: '#kc-page-title', form: '#kc-form', social: '#kc-social-providers', info: '#kc-info', locale: '#kc-locale', banner: '.login-pf-page .pf-c-alert,.login-pf-page .alert' },
};

export const BANNER_STYLES = { soft: 'Soft', solid: 'Solid', outline: 'Outline' };
export const TOOLTIP_STYLES = { inverse: 'Inverse', card: 'Card', accent: 'Accent' };
// Built-in Keycloak themes: a theme with one of these names would shadow or break them.
export const RESERVED_NAMES = ['keycloak', 'keycloak-v2', 'base', 'admin', 'account', 'email', 'common', 'admin-v2'];
export const CORNERS = ['top-end', 'top-start', 'bottom-end', 'bottom-start'];

export const LIMITS = { logoBytes: 512 * 1024, imageBytes: 1536 * 1024, faviconBytes: 128 * 1024, customCss: 20000, text: 120 };

export function defaults() {
  return {
    name: 'my-theme',
    base: 'v2',
    colorMode: 'auto', // auto: follow the system; light; dark
    light: { primary: '#2b5fe0', bg: '#eef1f7', card: '#ffffff', text: '#1a1d29', muted: '#5b6472', border: '#d3d8e2' },
    dark: { primary: '#7da2ff', bg: '#0f1119', card: '#1a1d2e', text: '#e6e8ee', muted: '#9aa3b2', border: '#2f3650' },
    background: { type: 'color', angle: 135, to: '#dfe6f7', image: null, overlay: 35 },
    logo: { data: null, dark: null, height: 56 }, // dark: optional variant shown with the dark palette
    favicon: null,
    showBrandText: true,
    radius: 12,
    shadow: 'soft',
    cardWidth: 460,
    font: 'system',
    layout: 'center', // center | split
    hideLocale: false,
    card: { border: 0, padding: 32 }, // border width and inner spacing of the sign-in card, px (32 = Keycloak's own)
    banner: { style: 'soft', collapsible: false }, // alert messages (errors, warnings, success); collapsible: visitors can fold them
    tooltip: { style: 'inverse' },
    texts: {}, // { fr: { doLogIn: 'Connexion' } }: only the words you changed, per language
    place: { desktop: {}, mobile: {} }, // { desktop: { card: { x: 40, y: -20, size: 520 } } }
    switcher: { enabled: true, corner: 'bottom-end' }, // light/dark switch on the sign-in pages (auto mode only)
    customCss: '',
  };
}

// ---------------------------------------------------------------- validation

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
// No SVG: a theme image is served from the Keycloak origin, where opening an SVG directly would run its script.
// The payload must be well-formed base64 (length a multiple of four) so that decoding it later cannot throw.
const B64 = '(?:[A-Za-z0-9+/]{4})+(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?';
const DATA_IMAGE = new RegExp(`^data:image/(png|jpeg|webp|gif);base64,(${B64})$`);
const DATA_ICON = new RegExp(`^data:image/(png|x-icon|vnd\\.microsoft\\.icon);base64,(${B64})$`);

export function hex(v, fallback) {
  if (typeof v !== 'string' || !HEX.test(v.trim())) return fallback;
  let h = v.trim().toLowerCase();
  if (h.length === 4) h = '#' + [...h.slice(1)].map((c) => c + c).join('');
  return h;
}
const num = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};
const pick = (v, allowed, fallback) => (typeof v === 'string' && Object.hasOwn(allowed, v) ? v : fallback);

export function decodedSize(dataUrl) {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
}

function image(v, maxBytes, re = DATA_IMAGE) {
  if (typeof v !== 'string') return null;
  const m = re.exec(v);
  return m && decodedSize(v) <= maxBytes ? v : null;
}

// Custom CSS comes from the user, but a saved design file may come from anyone: it must not be able to make the sign-in
// page (or the preview) call another host. Only data:image URLs survive; @import, image-set() and src() go; backslash
// escapes (which can spell "url(") are dropped.
export function safeCss(css) {
  // '<' is never needed in CSS and is what could close the <style> element; backslashes can spell "url(".
  let out = css.replace(/[<\\\u0000]/g, '').replace(/@@KTS\d+@@/g, '');
  // Removing one token can splice its neighbours into a new one, so repeat until nothing changes.
  for (let i = 0; i < 20; i++) {
    const before = out;
    out = out.replace(/@import\b[^;{}]*;?/gi, '').replace(/[<\\]/g, '');
    out = out.replace(/(?<![\w-])(?:-webkit-)?(image-set|image|src|cross-fade|attr)\s*\(/gi, 'removed(');
    if (out === before) break;
  }
  // Keep only complete url("data:image/...") tokens; every other "url(" (even an unterminated one at the end) goes.
  out = out.replace(/@@KTS\d+@@/g, ''); // the loop can splice a fake placeholder together: strip again before using real ones
  const kept = [];
  out = out.replace(/url\(\s*(["']?)\s*(data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)\1\s*\)/gi, (all) => `@@KTS${kept.push(all) - 1}@@`);
  out = out.replace(/url\s*\(/gi, 'removed(');
  return out.replace(/@@KTS(\d+)@@/g, (_, n) => kept[Number(n)]);
}

// Returns a clean copy of whatever the UI (or a loaded file) holds: unknown fields dropped, values clamped.
export function sanitize(input) {
  const d = defaults();
  const m = input && typeof input === 'object' ? input : {};
  const palette = (src, base) => {
    const s = src && typeof src === 'object' ? src : {};
    return Object.fromEntries(Object.keys(base).map((k) => [k, hex(s[k], base[k])]));
  };
  const bg = m.background && typeof m.background === 'object' ? m.background : {};
  const logo = m.logo && typeof m.logo === 'object' ? m.logo : {};
  const texts = {};
  const src = m.texts && typeof m.texts === 'object' ? m.texts : {};
  // Designs saved before several languages existed hold the English texts directly.
  const byLocale = Object.keys(TEXT_KEYS).some((k) => Object.hasOwn(src, k) && typeof src[k] === 'string') ? { en: src } : src;
  for (const loc of Object.keys(byLocale)) {
    const entries = byLocale[loc];
    if (!LOCALES.includes(loc) || !entries || typeof entries !== 'object') continue;
    const clean = {};
    for (const k of Object.keys(TEXT_KEYS)) {
      const t = Object.hasOwn(entries, k) ? entries[k] : undefined;
      if (typeof t === 'string' && t.trim() && t.length <= LIMITS.text) clean[k] = t.replace(/[\r\n]+/g, ' ').trim();
    }
    if (Object.keys(clean).length) texts[loc] = clean;
  }
  const place = { desktop: {}, mobile: {} };
  const srcPlace = m.place && typeof m.place === 'object' ? m.place : {};
  for (const dev of DEVICES) {
    const devSrc = Object.hasOwn(srcPlace, dev) && srcPlace[dev] && typeof srcPlace[dev] === 'object' ? srcPlace[dev] : {};
    for (const part of Object.keys(PARTS)) {
      if (!Object.hasOwn(devSrc, part) || !devSrc[part] || typeof devSrc[part] !== 'object') continue;
      const p = devSrc[part];
      const x = num(p.x, -MOVE_LIMIT, MOVE_LIMIT, 0);
      const y = num(p.y, -MOVE_LIMIT, MOVE_LIMIT, 0);
      const entry = { x, y };
      if (p.size !== undefined && p.size !== null) entry.size = num(p.size, PARTS[part].min, PARTS[part].max, PARTS[part].min);
      if (x || y || entry.size !== undefined) place[dev][part] = entry;
    }
  }
  const sw = m.switcher && typeof m.switcher === 'object' ? m.switcher : {};
  const obj = (v) => (v && typeof v === 'object' ? v : {});
  const card = obj(m.card), banner = obj(m.banner), tip = obj(m.tooltip);
  return {
    name: typeof m.name === 'string' && /^[a-z][a-z0-9-]{1,39}$/.test(m.name) && !RESERVED_NAMES.includes(m.name) ? m.name : d.name,
    base: pick(m.base, BASES, d.base),
    colorMode: ['auto', 'light', 'dark'].includes(m.colorMode) ? m.colorMode : d.colorMode,
    light: palette(m.light, d.light),
    dark: palette(m.dark, d.dark),
    background: {
      type: ['color', 'gradient', 'image'].includes(bg.type) ? bg.type : d.background.type,
      angle: num(bg.angle, 0, 360, d.background.angle),
      to: hex(bg.to, d.background.to),
      image: image(bg.image, LIMITS.imageBytes),
      overlay: num(bg.overlay, 0, 90, d.background.overlay),
    },
    logo: { data: image(logo.data, LIMITS.logoBytes), dark: image(logo.data, LIMITS.logoBytes) ? image(logo.dark, LIMITS.logoBytes) : null, height: num(logo.height, 24, 160, d.logo.height) },
    favicon: image(m.favicon, LIMITS.faviconBytes, DATA_ICON),
    showBrandText: m.showBrandText !== false,
    radius: num(m.radius, 0, 28, d.radius),
    shadow: pick(m.shadow, SHADOWS, d.shadow),
    cardWidth: num(m.cardWidth, 360, 640, d.cardWidth),
    font: pick(m.font, FONTS, d.font),
    layout: m.layout === 'split' ? 'split' : 'center',
    hideLocale: m.hideLocale === true,
    card: { border: num(card.border, 0, 4, d.card.border), padding: num(card.padding, 16, 64, d.card.padding) },
    banner: { style: pick(banner.style, BANNER_STYLES, d.banner.style), collapsible: banner.collapsible === true },
    tooltip: { style: pick(tip.style, TOOLTIP_STYLES, d.tooltip.style) },
    texts,
    place,
    switcher: { enabled: sw.enabled !== false, corner: CORNERS.includes(sw.corner) ? sw.corner : d.switcher.corner },
    customCss: typeof m.customCss === 'string' ? safeCss(m.customCss.slice(0, LIMITS.customCss)) : '',
  };
}

// ---------------------------------------------------------------- colour helpers

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export function luminance(h) {
  const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const readableOn = (bg) => (contrast(bg, '#ffffff') >= contrast(bg, '#111111') ? '#ffffff' : '#111111');

// ---------------------------------------------------------------- CSS

// Success / warning / error colours for alert banners, chosen for the scheme (dark cards get lighter hues).
function statusVars(p) {
  const dark = luminance(p.card) < 0.4;
  const c = dark ? { ok: '#6fcf97', warn: '#f5b942', err: '#ff8a80' } : { ok: '#1e7a3c', warn: '#9a5b00', err: '#b3261e' };
  const out = [];
  for (const [k, v] of Object.entries(c)) out.push(`--kts-${k}:${v}`, `--kts-on-${k}:${readableOn(v)}`, `--kts-${k}-bg:${mix(p.card, v, 0.14)}`);
  out.push(`--kts-info-bg:${mix(p.card, p.primary, 0.12)}`);
  return out;
}

function paletteVars(p, m, logo) {
  const hover = mix(p.primary, luminance(p.primary) > 0.4 ? '#000000' : '#ffffff', 0.18);
  const pageBg = m.background.type === 'image' && m.background.image ? '#000000' : p.bg;
  return [
    `--kts-primary:${p.primary}`,
    `--kts-primary-hover:${hover}`,
    `--kts-on-primary:${readableOn(p.primary)}`,
    `--kts-bg:${p.bg}`,
    `--kts-card:${p.card}`,
    `--kts-text:${p.text}`,
    `--kts-muted:${p.muted}`,
    `--kts-border:${p.border}`,
    `--kts-input:${mix(p.card, p.text, 0.04)}`,
    `--kts-subtle:${mix(p.card, p.text, 0.06)}`,
    `--kts-on-bg:${readableOn(m.background.type === 'gradient' ? mix(pageBg, m.background.to, 0.5) : pageBg)}`,
    `--kts-ring:${mix(p.primary, p.card, 0.55)}`,
    ...statusVars(p),
    ...(logo ? [`--kts-logo:url("${logo}")`] : []),
  ].join(';');
}

function backgroundCss(m, assets) {
  const b = m.background;
  if (b.type === 'image' && b.image) {
    const o = b.overlay / 100;
    return `linear-gradient(rgba(0,0,0,${o}),rgba(0,0,0,${o})),url("${assets.background}") center/cover no-repeat fixed`;
  }
  if (b.type === 'gradient') return `linear-gradient(${b.angle}deg,var(--kts-bg),${b.to}) fixed`;
  return 'var(--kts-bg)';
}

export const hasSwitcher = (m) => m.colorMode === 'auto' && m.switcher.enabled;
export const themeScripts = (m) => [...(hasSwitcher(m) ? ['js/theme-switch.js'] : []), ...(m.banner.collapsible ? ['js/theme-banner.js'] : [])];

const CORNER_CSS = {
  'top-end': 'top:14px;inset-inline-end:14px',
  'top-start': 'top:14px;inset-inline-start:14px',
  'bottom-end': 'bottom:14px;inset-inline-end:14px',
  'bottom-start': 'bottom:14px;inset-inline-start:14px',
};

function switcherCss(m) {
  return `.kts-switch{position:fixed;z-index:1000;${CORNER_CSS[m.switcher.corner]};width:40px;height:40px;padding:0;border-radius:50%;border:1px solid var(--kts-border);background:var(--kts-card);color:var(--kts-text);cursor:pointer;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.18)}
.kts-switch:hover{border-color:var(--kts-primary)}
.kts-switch:focus-visible{outline:2px solid var(--kts-primary);outline-offset:2px}
.kts-switch svg{width:20px;height:20px;fill:currentColor;pointer-events:none}
.kts-switch .kts-moon{display:none}
.kts-switch[data-mode="light"] .kts-moon{display:block}
.kts-switch[data-mode="light"] .kts-sun{display:none}${m.switcher.corner.startsWith('top') ? '\n@media (max-width:767.98px){.kts-switch{top:auto;bottom:14px}}' : ''}`;
}

// The light/dark switch shipped with the theme (resources/js/theme-switch.js). Plain ES5, no dependencies.
// It follows the system until the visitor clicks, then remembers the choice in localStorage ("kts-scheme").
// It runs in <head> (Keycloak's `scripts` property), so the stored choice is applied before first paint.
export const SWITCH_LABELS = {
  en: ['Switch to dark mode', 'Switch to light mode'], fr: ['Passer en mode sombre', 'Passer en mode clair'], de: ['Dunkelmodus einschalten', 'Hellmodus einschalten'],
  es: ['Cambiar a modo oscuro', 'Cambiar a modo claro'], it: ['Passa alla modalità scura', 'Passa alla modalità chiara'], pt: ['Mudar para o modo escuro', 'Mudar para o modo claro'],
  nl: ['Schakel naar donkere modus', 'Schakel naar lichte modus'], ar: ['التبديل إلى الوضع الداكن', 'التبديل إلى الوضع الفاتح'],
};

export function switcherJs() {
  return `/* Generated by Keycloak Theme Studio. Light/dark switch: follows the system until the visitor chooses. */
(function () {
  'use strict';
  var KEY = 'kts-scheme';
  var root = document.documentElement;
  var LABELS = ${JSON.stringify(SWITCH_LABELS)};
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function stored() {
    try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; }
  }
  function current() { return stored() || (mq && mq.matches ? 'dark' : 'light'); }
  function apply(v) {
    if (v === 'dark') { root.setAttribute('data-kts-dark', ''); root.removeAttribute('data-kts-light'); }
    else if (v === 'light') { root.setAttribute('data-kts-light', ''); root.removeAttribute('data-kts-dark'); }
    else { root.removeAttribute('data-kts-dark'); root.removeAttribute('data-kts-light'); }
  }
  apply(stored());

  function build() {
    var NS = 'http://www.w3.org/2000/svg';
    var lang = (root.lang || 'en').slice(0, 2).toLowerCase();
    var labels = LABELS[lang] || LABELS.en;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'kts-switch';
    function icon(cls, d) {
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('class', cls);
      svg.setAttribute('aria-hidden', 'true');
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
      b.appendChild(svg);
    }
    icon('kts-sun', 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2V1zm0 19h2v3h-2v-3zM1 11h3v2H1v-2zm19 0h3v2h-3v-2zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zm12.1 12.1 1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zM5.6 19.8l-1.4-1.4 2.1-2.1 1.4 1.4-2.1 2.1zM18.4 6.3l-1.4 1.4-2.1-2.1 1.4-1.4 2.1 2.1z');
    icon('kts-moon', 'M21 14.5A9 9 0 0 1 9.5 3 9 9 0 1 0 21 14.5z');
    function refresh() {
      var c = current();
      b.setAttribute('data-mode', c);
      b.setAttribute('aria-label', c === 'dark' ? labels[1] : labels[0]);
    }
    b.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch (e) { /* the choice lasts for this page only */ }
      apply(next);
      refresh();
    });
    if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (!stored()) refresh(); });
    refresh();
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
`;
}

export const BANNER_LABELS = {
  en: ['Collapse message', 'Show message'], fr: ['Réduire le message', 'Afficher le message'], de: ['Meldung einklappen', 'Meldung anzeigen'],
  es: ['Contraer el mensaje', 'Mostrar el mensaje'], it: ['Comprimi il messaggio', 'Mostra il messaggio'], pt: ['Recolher a mensagem', 'Mostrar a mensagem'],
  nl: ['Bericht inklappen', 'Bericht tonen'], ar: ['طيّ الرسالة', 'إظهار الرسالة'],
};

// resources/js/theme-banner.js: a button on each alert banner that folds it down to its icon. Plain ES5, no dependencies.
export function bannerJs() {
  return `/* Generated by Keycloak Theme Studio. Lets visitors collapse alert banners. */
(function () {
  'use strict';
  var LABELS = ${JSON.stringify(BANNER_LABELS)};
  function build() {
    var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    var labels = LABELS[lang] || LABELS.en;
    var alerts = document.querySelectorAll('.pf-v5-c-alert, .pf-c-alert, .login-pf-page .alert');
    for (var i = 0; i < alerts.length; i++) (function (alertEl) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'kts-banner-toggle';
      var NS = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS ? document.createElementNS(NS, 'svg') : document.createElement('svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      var p = document.createElementNS ? document.createElementNS(NS, 'path') : document.createElement('path');
      p.setAttribute('d', 'M7.4 15.4 12 10.8l4.6 4.6L18 14l-6-6-6 6z');
      svg.appendChild(p);
      b.appendChild(svg);
      function refresh() {
        var collapsed = alertEl.hasAttribute('data-kts-collapsed');
        b.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        b.setAttribute('aria-label', collapsed ? labels[1] : labels[0]);
      }
      b.addEventListener('click', function () {
        if (alertEl.hasAttribute('data-kts-collapsed')) alertEl.removeAttribute('data-kts-collapsed');
        else alertEl.setAttribute('data-kts-collapsed', '');
        refresh();
      });
      refresh();
      alertEl.appendChild(b);
    })(alerts[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
`;
}

export function imageExt(dataUrl) {
  const t = /^data:image\/([a-z+]+);/.exec(dataUrl)[1];
  return t === 'jpeg' ? 'jpg' : t;
}

// assets: 'inline' keeps images as data URLs (preview); 'files' points at resources/img/ (the downloaded theme).
export function buildCss(model, { assets = 'inline' } = {}) {
  const m = sanitize(model);
  const a = {
    logo: m.logo.data ? (assets === 'inline' ? m.logo.data : `../img/logo.${imageExt(m.logo.data)}`) : null,
    background: m.background.image ? (assets === 'inline' ? m.background.image : `../img/background.${imageExt(m.background.image)}`) : null,
    logoDark: m.logo.dark ? (assets === 'inline' ? m.logo.dark : `../img/logo-dark.${imageExt(m.logo.dark)}`) : null,
  };
  const light = paletteVars(m.light, m, a.logo);
  const dark = paletteVars(m.dark, m, a.logoDark || a.logo);
  const darkDark = m.colorMode === 'dark';
  const out = [];
  out.push(`/* Generated by Keycloak Theme Studio. Theme "${m.name}", parent ${BASES[m.base].parent}. */`);
  out.push(`:root{${darkDark ? dark : light};--kts-radius:${m.radius}px;--kts-shadow:${SHADOWS[m.shadow]};--kts-card-width:${m.cardWidth}px;--kts-font:${FONTS[m.font][1]};--kts-logo-height:${m.logo.height}px;color-scheme:${darkDark ? 'dark' : m.colorMode === 'light' ? 'light' : 'light dark'}}`);
  if (m.colorMode === 'auto') {
    // data-kts-dark / data-kts-light force a scheme: the studio preview sets them, and so does the visitor switch.
    out.push(`@media (prefers-color-scheme:dark){:root:not([data-kts-light]){${dark}}}`);
    out.push(`:root[data-kts-dark]{${dark}}`);
    out.push(':root[data-kts-dark]{color-scheme:dark}:root[data-kts-light]{color-scheme:light}');
    if (m.base === 'v2') {
      // keycloak.v2 swaps social icons with a media query on the system scheme: when the visitor overrides it, flip them back
      out.push('@media (prefers-color-scheme:light){:root[data-kts-dark] picture img{filter:invert(1)}}@media (prefers-color-scheme:dark){:root[data-kts-light] picture img{filter:invert(1)}}');
    }
    if (hasSwitcher(m)) out.push(switcherCss(m));
  }
  out.push(m.base === 'v2' ? v2Rules() : classicRules());
  out.push(sharedRules(m, a));
  out.push(componentRules(m));
  if (m.layout === 'split') out.push(m.base === 'v2' ? v2Split() : classicSplit());
  const placed = placeCss(m);
  if (placed) out.push(placed);
  if (m.hideLocale) out.push('#kc-locale,#kc-locale-wrapper,.pf-v5-c-login__main-header-utilities{display:none!important}');
  if (m.customCss.trim()) out.push(`/* Custom CSS */\n${m.customCss.trim()}`);
  return out.join('\n') + '\n';
}

const ALERT = '.pf-v5-c-alert,.pf-c-alert,.alert';
const ALERT_STATUS = [
  ['err', '.pf-m-danger,.alert-error'], ['warn', '.pf-m-warning,.alert-warning'], ['ok', '.pf-m-success,.alert-success'], ['info', '.pf-m-info,.alert-info'],
];

// Card spacing, alert banners and tooltips. Everything keys off the --kts-* variables so light and dark follow the palette.
function componentRules(m) {
  const r = [];
  if (m.card.border || m.card.padding !== 32) {
    r.push(`:root{--kts-card-border:${m.card.border}px;--kts-card-pad:${m.card.padding}px}`);
    if (m.base === 'v2') {
      if (m.card.border) r.push('.pf-v5-c-login__main{border:var(--kts-card-border) solid var(--kts-border)}');
      if (m.card.padding !== 32) r.push('.pf-v5-c-login__main-header,.pf-v5-c-login__main-body,.pf-v5-c-login__main-footer{padding-left:var(--kts-card-pad);padding-right:var(--kts-card-pad)}');
    } else {
      r.push(`.login-pf-page .card-pf{${m.card.border ? 'border:var(--kts-card-border) solid var(--kts-border);' : ''}${m.card.padding !== 32 ? 'padding:var(--kts-card-pad);' : ''}}`);
    }
  }
  // alert banner
  r.push(`:is(${ALERT}){--kts-a:var(--kts-primary);--kts-a-bg:var(--kts-info-bg);--kts-a-on:var(--kts-on-primary);border-radius:calc(var(--kts-radius)*.6);font-family:var(--kts-font)}`);
  for (const [k, sel] of ALERT_STATUS) {
    if (k === 'info') r.push(`:is(${ALERT}):is(${sel}){--kts-a:var(--kts-primary);--kts-a-bg:var(--kts-info-bg);--kts-a-on:var(--kts-on-primary)}`);
    else r.push(`:is(${ALERT}):is(${sel}){--kts-a:var(--kts-${k});--kts-a-bg:var(--kts-${k}-bg);--kts-a-on:var(--kts-on-${k})}`);
  }
  const title = ':is(.pf-v5-c-alert__title,.pf-c-alert__title,.kc-feedback-text)';
  const icon = ':is(.pf-v5-c-alert__icon,.pf-c-alert__icon,.kc-feedback-icon)';
  const bs = m.banner.style;
  if (bs === 'solid') {
    r.push(`:is(${ALERT}){background:var(--kts-a);border:1px solid var(--kts-a);color:var(--kts-a-on)}`);
    r.push(`:is(${ALERT}) :is(${title.slice(4, -1)},${icon.slice(4, -1)}){color:var(--kts-a-on)!important}`);
  } else {
    r.push(`:is(${ALERT}){background:${bs === 'outline' ? 'transparent' : 'var(--kts-a-bg)'};border:1px solid var(--kts-a);color:var(--kts-text)}`);
    r.push(`:is(${ALERT}) ${title}{color:var(--kts-text)!important}`);
    r.push(`:is(${ALERT}) ${icon}{color:var(--kts-a)!important}`);
  }
  r.push(':is(.pf-v5-c-alert,.pf-c-alert)::before{display:none}');
  if (m.banner.collapsible) {
    r.push(`:is(${ALERT}){position:relative}`);
    r.push('.kts-banner-toggle{position:absolute;inset-block-start:6px;inset-inline-end:6px;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:transparent;color:inherit;cursor:pointer;display:grid;place-items:center}');
    r.push('.kts-banner-toggle:hover{background:rgba(127,127,127,.2)}.kts-banner-toggle:focus-visible{outline:2px solid var(--kts-primary);outline-offset:1px}');
    r.push('.kts-banner-toggle svg{width:14px;height:14px;fill:currentColor;transition:transform .15s}');
    r.push(`[data-kts-collapsed] :is(${title.slice(4, -1)}){display:none}[data-kts-collapsed]{width:fit-content;padding-inline-end:42px}[data-kts-collapsed] .kts-banner-toggle svg{transform:rotate(180deg)}`);
  }
  // tooltip (and the popover that Keycloak uses for field help)
  const tipC = '.pf-v5-c-tooltip__content,.pf-c-tooltip__content,.tooltip-inner,.pf-v5-c-popover__content,.pf-c-popover__content';
  const tipA = '.pf-v5-c-tooltip__arrow,.pf-c-tooltip__arrow,.pf-v5-c-popover__arrow,.pf-c-popover__arrow';
  const ts = m.tooltip.style;
  const [bg, fg] = ts === 'card' ? ['var(--kts-card)', 'var(--kts-text)'] : ts === 'accent' ? ['var(--kts-primary)', 'var(--kts-on-primary)'] : ['var(--kts-text)', 'var(--kts-card)'];
  r.push(`:root{--kts-tip-bg:${bg};--kts-tip-fg:${fg}}`);
  r.push(`${tipC}{background:var(--kts-tip-bg)!important;color:var(--kts-tip-fg)!important;border-radius:calc(var(--kts-radius)*.5);font-family:var(--kts-font);${ts === 'card' ? 'border:1px solid var(--kts-border);box-shadow:var(--kts-shadow)' : 'border:0'}}`);
  r.push(`${tipA}{background:var(--kts-tip-bg)!important;${ts === 'card' ? 'border:1px solid var(--kts-border)' : 'border:0'}}`);
  r.push('.tooltip-arrow{border-top-color:var(--kts-tip-bg)!important}');
  return r.join('\n');
}

function sharedRules(m, a) {
  const r = [];
  r.push(`html:root body{background:${backgroundCss(m, a)}!important;color:var(--kts-text);font-family:var(--kts-font);min-height:100vh}`);
  if (a.logo) {
    r.push(`#kc-header-wrapper{font-size:0!important;line-height:0!important;letter-spacing:0!important;padding:0!important;height:var(--kts-logo-height);width:100%;background:var(--kts-logo) center/contain no-repeat}`);
  } else if (!m.showBrandText) {
    r.push('#kc-header-wrapper{display:none!important}');
  }
  r.push('#kc-header-wrapper{color:var(--kts-on-bg)!important;font-family:var(--kts-font)}');
  return r.join('\n');
}

const MEDIA = { desktop: '@media (min-width:768px)', mobile: '@media (max-width:767.98px)' };

// Moves and sizes chosen by the user. A part moved with transform keeps its place in the flow, so the page never overlaps itself
// in a way the visitor cannot undo by resizing; sizes feed the same CSS variables the theme already uses.
export function placeCss(model) {
  const m = sanitize(model);
  const sel = PART_SELECTORS[m.base];
  const blocks = [];
  for (const dev of DEVICES) {
    const rules = [];
    for (const [part, p] of Object.entries(m.place[dev])) {
      if (part === 'card' && p.size !== undefined) rules.push(`:root{--kts-card-width:${p.size}px}`);
      if (part === 'logo' && p.size !== undefined) rules.push(`:root{--kts-logo-height:${p.size}px}`);
      const scale = PARTS[part].size === 'scale' && p.size !== undefined && p.size !== 100 ? ` scale(${(p.size / 100).toFixed(2)})` : '';
      if (p.x || p.y || scale) rules.push(`${sel[part]}{transform:translate(${p.x}px,${p.y}px)${scale};transform-origin:50% 0}`);
    }
    if (rules.length) blocks.push(`${MEDIA[dev]}{${rules.join('\n')}}`);
  }
  return blocks.length ? `/* Layout */\n${blocks.join('\n')}` : '';
}

function v2Rules() {
  return `
:root{
  --pf-v5-global--FontFamily--text:var(--kts-font);--pf-v5-global--FontFamily--heading:var(--kts-font);
  --pf-v5-global--primary-color--100:var(--kts-primary);--pf-v5-global--primary-color--200:var(--kts-primary-hover);
  --pf-v5-global--link--Color:var(--kts-primary);--pf-v5-global--link--Color--hover:var(--kts-primary-hover);
  --pf-v5-global--Color--100:var(--kts-text);--pf-v5-global--Color--200:var(--kts-muted);
  --pf-v5-global--BorderColor--100:var(--kts-border);--pf-v5-global--BorderColor--200:var(--kts-border);
  --pf-v5-global--BackgroundColor--100:var(--kts-card);--pf-v5-global--BackgroundColor--200:var(--kts-subtle);
  --pf-v5-global--active-color--100:var(--kts-primary);
}
.pf-v5-c-login{
  --pf-v5-c-login__main--BackgroundColor:var(--kts-card);--pf-v5-c-login__main--BoxShadow:var(--kts-shadow);
  --pf-v5-c-login__main-footer-band--BackgroundColor:var(--kts-subtle);--pf-v5-c-login__main-footer-band--BorderTopColor:var(--kts-border);
  --pf-v5-c-login__container--xl--GridTemplateColumns:var(--kts-card-width);
}
.pf-v5-c-login__container{grid-template-columns:min(var(--kts-card-width),100%)!important;justify-content:center}
.pf-v5-c-login__main{border-radius:var(--kts-radius);overflow:hidden;color:var(--kts-text)}
.pf-v5-c-login__main-header{border-top:0!important;column-gap:0}
.pf-v5-c-login__main-header-utilities{margin-inline-start:16px}
.pf-v5-c-title,.pf-v5-c-login__main-header h1{color:var(--kts-text);font-family:var(--kts-font)}
.pf-v5-c-form__label-text,.pf-v5-c-check__label,.pf-v5-c-helper-text,.pf-v5-c-login__main-footer-band-item{color:var(--kts-text)}
.pf-v5-c-form-control{--pf-v5-c-form-control--BackgroundColor:var(--kts-input);--pf-v5-c-form-control--Color:var(--kts-text);--pf-v5-c-form-control--before--BorderTopColor:var(--kts-border);--pf-v5-c-form-control--before--BorderRightColor:var(--kts-border);--pf-v5-c-form-control--before--BorderBottomColor:var(--kts-border);--pf-v5-c-form-control--before--BorderLeftColor:var(--kts-border);--pf-v5-c-form-control--after--BorderBottomColor:transparent;--pf-v5-c-form-control--hover--after--BorderBottomColor:transparent;--pf-v5-c-form-control--focus--after--BorderBottomColor:transparent;border-radius:calc(var(--kts-radius)*.6);background:var(--kts-input);color:var(--kts-text)}
.pf-v5-c-form-control::before{border-radius:inherit}
.pf-v5-c-form-control input,.pf-v5-c-form-control select{color:var(--kts-text);background:transparent}
.pf-v5-c-form-control:focus-within{--pf-v5-c-form-control--before--BorderTopColor:var(--kts-primary);--pf-v5-c-form-control--before--BorderRightColor:var(--kts-primary);--pf-v5-c-form-control--before--BorderBottomColor:var(--kts-primary);--pf-v5-c-form-control--before--BorderLeftColor:var(--kts-primary);box-shadow:0 0 0 3px var(--kts-ring)}
.pf-v5-c-form-control>:is(input,select,textarea):focus{outline:0}
.pf-v5-c-button.pf-m-primary{--pf-v5-c-button--m-primary--BackgroundColor:var(--kts-primary);--pf-v5-c-button--m-primary--Color:var(--kts-on-primary);--pf-v5-c-button--m-primary--hover--BackgroundColor:var(--kts-primary-hover);--pf-v5-c-button--m-primary--active--BackgroundColor:var(--kts-primary-hover);--pf-v5-c-button--m-primary--focus--BackgroundColor:var(--kts-primary-hover);background:var(--kts-primary);color:var(--kts-on-primary);border-radius:calc(var(--kts-radius)*.6);font-weight:600}
.pf-v5-c-button.pf-m-primary:hover,.pf-v5-c-button.pf-m-primary:focus{background:var(--kts-primary-hover);color:var(--kts-on-primary)}
.pf-v5-c-button.pf-m-control{--pf-v5-c-button--m-control--BackgroundColor:var(--kts-input);--pf-v5-c-button--m-control--Color:var(--kts-text);--pf-v5-c-button--m-control--BorderColor:var(--kts-border);background:var(--kts-input);color:var(--kts-text);border-radius:calc(var(--kts-radius)*.6)}
.pf-v5-c-check__input:checked{accent-color:var(--kts-primary)}
a{color:var(--kts-primary)}a:hover{color:var(--kts-primary-hover)}
.pf-v5-c-login__main-footer-band,.pf-v5-c-login__main-footer-band:last-child{background:var(--kts-subtle);padding-bottom:24px}
hr{border-color:var(--kts-border)}
.pf-v5-c-form-control select{font-family:var(--kts-font)}
`.trim();
}

function classicRules() {
  return `
:root{
  --pf-global--FontFamily--sans-serif:var(--kts-font);--pf-global--FontFamily--heading--sans-serif:var(--kts-font);
  --pf-global--primary-color--100:var(--kts-primary);--pf-global--primary-color--200:var(--kts-primary-hover);
  --pf-global--link--Color:var(--kts-primary);--pf-global--link--Color--hover:var(--kts-primary-hover);
  --pf-global--Color--100:var(--kts-text);--pf-global--Color--200:var(--kts-muted);
  --pf-global--BorderColor--100:var(--kts-border);--pf-global--BackgroundColor--100:var(--kts-card);
}
html.login-pf,.login-pf body{font-family:var(--kts-font)}
.login-pf-page{max-width:calc(var(--kts-card-width) + 48px);margin-left:auto;margin-right:auto;padding-left:16px;padding-right:16px}
.login-pf-page .card-pf{max-width:none;width:100%;background:var(--kts-card);color:var(--kts-text);border:0;border-top:0;border-radius:var(--kts-radius);box-shadow:var(--kts-shadow);overflow:hidden;margin-top:0}
.login-pf-page .login-pf-header h1,.login-pf-page h1,.login-pf-page h2{color:var(--kts-text);font-family:var(--kts-font)}
.login-pf-page label,.login-pf-page .checkbox,.login-pf-page .instruction,.login-pf-page p{color:var(--kts-text)}
.login-pf-page .pf-c-form-control{background:var(--kts-input);border:1px solid var(--kts-border);border-bottom-color:var(--kts-border);color:var(--kts-text);border-radius:calc(var(--kts-radius)*.6);height:auto;min-height:40px}
.login-pf-page .pf-c-form-control:focus{border-color:var(--kts-primary);box-shadow:0 0 0 3px var(--kts-ring);outline:0}
.login-pf-page .pf-c-button.pf-m-primary,.login-pf-page input.pf-m-primary,.login-pf-page .btn-primary{background:var(--kts-primary);border:0;color:var(--kts-on-primary);border-radius:calc(var(--kts-radius)*.6);font-weight:600;min-height:44px}
.login-pf-page .pf-c-button.pf-m-primary:hover,.login-pf-page .pf-c-button.pf-m-primary:focus{background:var(--kts-primary-hover);color:var(--kts-on-primary)}
.login-pf-page .pf-c-button.pf-m-control{background:var(--kts-input);color:var(--kts-text);border:1px solid var(--kts-border);border-radius:calc(var(--kts-radius)*.6)}
.login-pf-page .pf-c-button.pf-m-secondary{color:var(--kts-primary);border-color:var(--kts-primary);border-radius:calc(var(--kts-radius)*.6)}
.login-pf-page a{color:var(--kts-primary)}.login-pf-page a:hover{color:var(--kts-primary-hover)}
.login-pf-page #kc-info-wrapper{background:var(--kts-subtle)!important;color:var(--kts-text)}
.login-pf-page hr{border-color:var(--kts-border)}
#kc-locale button,#kc-locale-dropdown a,#kc-locale-dropdown button{color:var(--kts-muted)}
#kc-locale ul{background:var(--kts-card)!important}
`.trim();
}

function v2Split() {
  return `
@media (min-width:768px){
  .pf-v5-c-login{justify-content:flex-end;padding:0}
  .pf-v5-c-login__container{width:min(var(--kts-card-width) + 96px,100%);max-width:none;min-height:100vh;grid-template-columns:1fr!important;align-content:center;background:var(--kts-card);padding:48px;margin:0}
  .pf-v5-c-login__main{box-shadow:none;border-radius:0;background:transparent;margin:0}
  .pf-v5-c-login__main-header,.pf-v5-c-login__main-body{padding-left:0;padding-right:0}
  #kc-header-wrapper{color:var(--kts-text)!important}
}`.trim();
}

function classicSplit() {
  return `
@media (min-width:768px){
  html.login-pf body{display:flex;justify-content:flex-end}
  .login-pf-page{margin:0;max-width:none;width:calc(var(--kts-card-width) + 96px);min-height:100vh;background:var(--kts-card);padding:48px;display:flex;flex-direction:column;justify-content:center}
  .login-pf-page .card-pf{box-shadow:none;border-radius:0;background:transparent;padding:0}
  #kc-header-wrapper{color:var(--kts-text)!important;padding-top:0}
  #kc-info{margin:20px 0 0}
}`.trim();
}

// ---------------------------------------------------------------- files

// Keycloak runs every message through MessageFormat: a lone ' disappears and { starts an argument.
const esc = (s) => s.replace(/'/g, "''").replace(/[{}]/g, (c) => `'${c}'`).replace(/\\/g, '\\\\').replace(/[\r\n]+/g, ' ').replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

export function buildProperties(model) {
  const m = sanitize(model);
  const b = BASES[m.base];
  return [
    `# Generated by Keycloak Theme Studio.`,
    `parent=${b.parent}`,
    `import=common/keycloak`,
    `# Keep the parent stylesheet, then ours.`,
    `styles=${b.styles} css/theme.css`,
    ...(themeScripts(m).length ? ['# Small scripts: the light/dark switch and the collapsible banner (each only when switched on).', `scripts=${themeScripts(m).join(' ')}`] : []),
    ...(m.base === 'v2' ? ['# The palette is controlled by this theme; do not let Keycloak switch PatternFly to its own dark mode.', 'darkMode=false'] : []),
    '',
  ].join('\n');
}

// { locale: 'file content' } for every language that has at least one reworded text.
export function buildMessages(model) {
  const m = sanitize(model);
  return Object.fromEntries(Object.entries(m.texts).map(([loc, t]) => [loc, ['# Generated by Keycloak Theme Studio.', ...Object.keys(t).map((k) => `${k}=${esc(t[k])}`), ''].join('\n')]));
}

export const countTexts = (model) => Object.values(sanitize(model).texts).reduce((n, t) => n + Object.keys(t).length, 0);

function dataBytes(dataUrl) {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

const enc = new TextEncoder();

// The theme as a list of { path, data: Uint8Array } relative to the Keycloak "themes" directory.
export function themeFiles(model) {
  const m = sanitize(model);
  const root = `${m.name}/login`;
  const files = [
    { path: `${root}/theme.properties`, data: enc.encode(buildProperties(m)) },
    { path: `${root}/resources/css/theme.css`, data: enc.encode(buildCss(m, { assets: 'files' })) },
  ];
  if (hasSwitcher(m)) files.push({ path: `${root}/resources/js/theme-switch.js`, data: enc.encode(switcherJs()) });
  if (m.banner.collapsible) files.push({ path: `${root}/resources/js/theme-banner.js`, data: enc.encode(bannerJs()) });
  for (const [loc, content] of Object.entries(buildMessages(m))) files.push({ path: `${root}/messages/messages_${loc}.properties`, data: enc.encode(content) });
  if (m.logo.data) files.push({ path: `${root}/resources/img/logo.${imageExt(m.logo.data)}`, data: dataBytes(m.logo.data) });
  if (m.logo.data && m.logo.dark) files.push({ path: `${root}/resources/img/logo-dark.${imageExt(m.logo.dark)}`, data: dataBytes(m.logo.dark) });
  // Same file name as the parent theme's icon: Keycloak looks in the child theme first.
  if (m.favicon) files.push({ path: `${root}/resources/img/favicon.ico`, data: dataBytes(m.favicon) });
  if (m.background.type === 'image' && m.background.image) files.push({ path: `${root}/resources/img/background.${imageExt(m.background.image)}`, data: dataBytes(m.background.image) });
  files.push({ path: `${m.name}/README.txt`, data: enc.encode(readme(m)) });
  return files;
}

// The same theme packaged as a Keycloak provider JAR: theme/<name>/... plus META-INF/keycloak-themes.json.
export function jarFiles(model) {
  const m = sanitize(model);
  const files = themeFiles(m)
    .filter((f) => !f.path.endsWith('README.txt'))
    .map((f) => ({ path: `theme/${f.path}`, data: f.data }));
  files.unshift({ path: 'META-INF/keycloak-themes.json', data: enc.encode(JSON.stringify({ themes: [{ name: m.name, types: ['login'] }] }, null, 2) + '\n') });
  return files;
}

function readme(m) {
  return [
    `Keycloak login theme "${m.name}" (parent: ${BASES[m.base].parent}).`,
    '',
    'Install: copy this folder into the Keycloak "themes" directory (/opt/keycloak/themes), restart',
    'Keycloak (or run it in dev mode), then pick the theme in the Admin Console:',
    `Realm settings > Themes > Login theme > ${m.name}.`,
    '',
    'Full guide: https://hbenali.github.io/keycloak-theme-studio/ (Install tab).',
    '',
  ].join('\n');
}

// A theme definition can be saved and reloaded: images are included as data URLs.
export const exportModel = (model) => JSON.stringify(sanitize(model), null, 2);
export function importModel(text) {
  if (typeof text !== 'string' || text.length > 4 * 1024 * 1024) throw new Error('File too large');
  return sanitize(JSON.parse(text));
}
