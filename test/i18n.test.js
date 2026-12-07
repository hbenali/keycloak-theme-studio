// Every piece of interface text in index.html must have a French entry (the page is written in English).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FR } from '../site/js/i18n.js';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const body = html.slice(html.indexOf('<body'))
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<(script|style|pre|code)\b[\s\S]*?<\/\1>/gi, '')
  .replace(/<([a-z0-9]+)\b[^>]*\bdata-no-i18n\b[^>]*>[\s\S]*?<\/\1>/gi, '');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');

// Names, URLs and sample code read the same in every language.
const SAME = new Set(['Theme Studio', 'GitHub', 'English', 'Français', 'Deutsch', 'Español', 'keycloak.v2', 'keycloak', 'sso.example.com/realms/acme', 'my-theme', 'hbenali.ovh', 'Keycloak Theme Studio', '#kc-form-login { max-width: 22rem; }']);

test('every text node and label attribute of index.html has a French translation', () => {
  const missing = new Set();
  for (const m of body.matchAll(/>([^<>]+)</g)) {
    const t = decode(m[1]).trim();
    if (t && /[A-Za-z]/.test(t) && !(t in FR) && !SAME.has(t)) missing.add(t);
  }
  for (const m of body.matchAll(/\b(aria-label|placeholder|title|alt)="([^"]*)"/g)) {
    const t = decode(m[2]).trim();
    if (t && /[A-Za-z]{2}/.test(t) && !(t in FR) && !SAME.has(t)) missing.add(t);
  }
  assert.deepEqual([...missing], [], 'add these to FR in site/js/i18n.js');
});
