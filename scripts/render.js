#!/usr/bin/env node
// Screenshots a snapshot page with a generated theme applied, using headless Chrome.
//   node scripts/render.js OUT.png [--base v2|classic] [--page login] [--size 1280x800] [--dark] [--model file.json]
// A dev aid, and the same CSS the studio injects into its preview.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { buildCss, sanitize } from '../site/js/theme.js';

const args = process.argv.slice(2);
const out = args.shift();
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const model = sanitize({ ...(opt('model') ? JSON.parse(readFileSync(opt('model'), 'utf8')) : {}), base: opt('base', 'v2') });
const dir = new URL(`../site/snapshots/${model.base === 'v2' ? 'keycloak.v2' : 'keycloak'}/${opt('lang', 'en')}/`, import.meta.url);
const html = readFileSync(new URL(`${opt('page', 'login')}.html`, dir), 'utf8')
  .replace('</head>', `<style>${buildCss(model)}</style></head>`)
  .replace('<html', args.includes('--dark') ? '<html data-kts-dark' : '<html');
const tmp = new URL('_render.html', dir);
writeFileSync(tmp, html);
const [w, h] = opt('size', '1280x800').split('x');
try {
  execFileSync(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--hide-scrollbars', `--window-size=${w},${h}`, `--screenshot=${out}`, args.includes('--dark') ? '--force-dark-mode' : '--disable-features=none', tmp.href], { stdio: 'ignore' });
} finally { rmSync(tmp); }
console.log(out);
