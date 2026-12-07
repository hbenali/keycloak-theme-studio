#!/usr/bin/env node
// Reads Keycloak's own wording for the texts the studio can change, per language, out of the
// keycloak-themes JAR, and writes site/data/messages.json ({ locale: { key: text } }).
//   node scripts/extract-messages.js THEMES.jar OUT.json
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { TEXT_KEYS, LOCALES } from '../site/js/theme.js';

const [jar, out] = process.argv.slice(2);
if (!jar || !out) { console.error('usage: extract-messages.js THEMES.jar OUT.json'); process.exit(2); }

const unzip = (entry) => { try { return execFileSync('unzip', ['-p', jar, entry], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
// properties escapes (\\uXXXX), then MessageFormat's doubled apostrophe: Keycloak renders d''utilisateur as d'utilisateur
const unescape = (v) => v.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(.)/g, '$1').replace(/''/g, "'");
function parse(text) {
  const map = {};
  for (const line of text.replace(/\\\r?\n\s*/g, '').split(/\r?\n/)) {
    const m = /^([A-Za-z0-9_.-]+)\s*[=:]\s*(.*)$/.exec(line);
    if (m && !line.startsWith('#')) map[m[1]] = unescape(m[2].trim());
  }
  return map;
}

const result = {};
for (const loc of LOCALES) {
  const merged = {};
  // later entries win, like the theme chain does: base first, then the keycloak and keycloak.v2 themes
  for (const dir of ['base', 'keycloak', 'keycloak.v2']) {
    for (const prefix of [`theme/${dir}/login/messages/messages_${loc}.properties`]) {
      const text = unzip(prefix);
      if (text) Object.assign(merged, parse(text));
    }
  }
  const picked = Object.fromEntries(Object.keys(TEXT_KEYS).filter((k) => merged[k]).map((k) => [k, merged[k]]));
  if (Object.keys(picked).length) result[loc] = picked;
}
if (!result.en) { console.error('no English messages found: wrong JAR?'); process.exit(1); }
writeFileSync(out, JSON.stringify(result, null, 1) + '\n');
console.log(`${Object.keys(result).length} languages`);
