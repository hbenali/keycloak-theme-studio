#!/usr/bin/env node
// Builds a theme with the same code the studio runs in the browser.
//   node scripts/build-theme.js [--model design.json] [--base v2|classic] [--name my-theme]
//                               [--text [locale:]key=value]... (--dir DIR | --jar FILE | --zip FILE)
// --dir unpacks the theme folder into DIR (ready to mount as Keycloak's "themes" directory),
// --zip writes the folder zip, --jar writes the provider JAR.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { importModel, sanitize, themeFiles, jarFiles } from '../site/js/theme.js';
import { zip } from '../site/js/zip.js';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node scripts/build-theme.js [--model design.json] [--base v2|classic] [--name my-theme]\n                                    [--text [locale:]key=value]... (--dir DIR | --jar FILE | --zip FILE)');
  process.exit(0);
}
const all = (n) => args.flatMap((a, i) => (a === `--${n}` ? [args[i + 1]] : []));
const one = (n) => all(n)[0];

let model = one('model') ? importModel(readFileSync(one('model'), 'utf8')) : sanitize({});
const texts = { ...model.texts };
for (const t of all('text')) {
  const m = /^(?:([A-Za-z_]+):)?([A-Za-z0-9_.-]+)=(.*)$/.exec(t);
  if (!m) { console.error(`bad --text "${t}": expected [locale:]key=value`); process.exit(2); }
  const loc = m[1] || 'en';
  texts[loc] = { ...(texts[loc] || {}), [m[2]]: m[3] };
}
model = sanitize({ ...model, ...(one('base') ? { base: one('base') } : {}), ...(one('name') ? { name: one('name') } : {}), texts });

const write = (file, bytes) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, bytes); };
if (one('dir')) for (const f of themeFiles(model)) write(join(one('dir'), f.path), f.data);
if (one('zip')) write(one('zip'), zip(themeFiles(model)));
if (one('jar')) write(one('jar'), zip(jarFiles(model)));
if (!one('dir') && !one('zip') && !one('jar')) { console.error('give --dir, --zip or --jar'); process.exit(2); }
console.log(`${model.name} (${model.base})`);
