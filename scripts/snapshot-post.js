#!/usr/bin/env node
// Turns the raw pages fetched by capture.sh into self-contained snapshots.
//   node snapshot-post.js DIR BASE_URL COOKIE_JAR
// For every DIR/*.raw it writes DIR/<name>.html: scripts removed, every link and form target
// neutralised, and each resource under /resources/<hash>/ downloaded into DIR/res/ with the
// same tree (hash dropped) so relative url() references inside stylesheets keep working.

import fs from 'node:fs';
import path from 'node:path';

const [dir, base, root = dir] = process.argv.slice(2);
if (!dir || !base) { console.error('usage: snapshot-post.js DIR BASE_URL [RESOURCE_ROOT]'); process.exit(2); }
const toRoot = path.relative(dir, root) || '.';

const RES = /\/resources\/[A-Za-z0-9_-]+\//;
const fetched = new Map();

function localPath(urlPath) {
  const rest = urlPath.replace(/^.*?\/resources\/[A-Za-z0-9_-]+\//, '');
  const safe = path.normalize(rest).replace(/^(\.\.[/\\])+/, '');
  return path.join('res', safe);
}

// Only what a login page renders: its own theme and the common resources. Legacy font formats
// (svg, eot, ttf) are skipped: every browser the preview runs in reads woff2/woff.
const WANTED = /\/resources\/[A-Za-z0-9_-]+\/(login|common)\//;
const LEGACY_FONT = /\.(svg|eot|ttf)$/;
const isSkipped = (clean) => !WANTED.test(clean) || (LEGACY_FONT.test(clean) && /\/fonts\//.test(clean));

async function download(urlPath) {
  const clean = urlPath.split('#')[0].split('?')[0];
  if (isSkipped(clean)) return null;
  if (fetched.has(clean)) return fetched.get(clean);
  const rel = localPath(clean);
  fetched.set(clean, rel);
  const res = await fetch(new URL(clean, base));
  if (!res.ok) { console.warn(`  skip ${clean}: HTTP ${res.status}`); return rel; }
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
  if (/\.css$/.test(clean)) {
    const css = buf.toString('utf8');
    for (const m of css.matchAll(/url\(\s*['"]?([^'")]+?)['"]?\s*\)/g)) {
      const ref = m[1];
      if (/^(data:|https?:|#)/.test(ref)) continue;
      const abs = new URL(ref, new URL(clean, base));
      await download(abs.pathname);
    }
  }
  return rel;
}

// The preview injects the visitor's custom CSS into these pages: keep them from calling any other host.
export const SNAPSHOT_CSP = "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; base-uri 'none'; form-action 'none'";
export function withCsp(html) {
  if (/http-equiv="Content-Security-Policy"/i.test(html)) return html;
  return html.replace(/<head\b[^>]*>/i, (m) => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${SNAPSHOT_CSP}">`);
}

async function processPage(name) {
  let html = fs.readFileSync(path.join(dir, name), 'utf8');
  html = html.replace(/<script\b[\s\S]*?<\/script>/gi, '')
             .replace(/<link[^>]+rel="modulepreload"[^>]*>/gi, '')
             .replace(/<meta[^>]+http-equiv="refresh"[^>]*>/gi, '')
             // inline handlers and autofocus never run in the sandboxed preview and only log console errors
             .replace(/<[a-z][^\s>/]*(?:"[^"]*"|'[^']*'|[^>"'])*>/gi, (tag) => tag.replace(/\s(?:on[a-z]+|autofocus)(?:\s*=\s*(?:"[^"]*"|'[^']*'))?(?=[\s>/])/gi, ''));
  // resources
  const urls = new Set();
  for (const m of html.matchAll(/(?:href|src|srcset)="([^"]*\/resources\/[A-Za-z0-9_-]+\/[^"]*)"/g)) urls.add(m[1].replace(/&amp;/g, '&'));
  for (const u of urls) {
    const pathname = new URL(u, base).pathname;
    const rel = await download(pathname);
    if (rel === null) {
      // not part of the login page (e.g. the admin console favicon): drop the tag that references it
      html = html.replace(new RegExp(`<link[^>]+${u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*>`, 'g'), '');
      continue;
    }
    const link = path.posix.join(toRoot.split(path.sep).join('/'), rel.split(path.sep).join('/'));
    html = html.split(`"${u.replace(/&/g, '&amp;')}"`).join(`"${link}"`).split(`"${u}"`).join(`"${link}"`);
  }
  // anything else that points back at the capture realm: never navigate from the preview
  html = html.replace(/\baction="[^"]*"/g, 'action="#"')
             .replace(/\bvalue="\/realms\/[^"]*"/g, 'value=""')
             .replace(/\bhref="(?!(?:\.\.\/)*res\/|#)(?:https?:\/\/localhost[^"]*|\/[^"]*|[^":]*\?[^"]*)"/g, 'href="#"');
  html = html.replace(/<base\b[^>]*>/gi, '');
  html = withCsp(html);
  const out = name.replace(/\.raw$/, '.html');
  fs.writeFileSync(path.join(dir, out), html);
  fs.unlinkSync(path.join(dir, name));
  console.log(`  ${out}: ${urls.size} resources`);
}

(async () => {
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.raw'))) {
    if (fs.statSync(path.join(dir, f)).size === 0) { console.warn(`  skip ${f}: empty`); fs.unlinkSync(path.join(dir, f)); continue; }
    await processPage(f);
  }
})().catch((e) => { console.error(e); process.exit(1); });
