import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { zip, crc32 } from '../site/js/zip.js';
import { themeFiles, jarFiles } from '../site/js/theme.js';

test('crc32 matches the standard check value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('Python zipfile reads our archive back and the CRCs verify', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kts-'));
  const file = join(dir, 'theme.zip');
  const files = [...themeFiles({ name: 'acme', texts: { doLogIn: 'Entrée' } }), { path: 'dir/ünï.txt', data: new TextEncoder().encode('héllo') }];
  writeFileSync(file, zip(files));
  const out = execFileSync('python3', ['-I', '-c', 'import sys,zipfile,json;z=zipfile.ZipFile(sys.argv[1]);bad=z.testzip();print(json.dumps({"bad":bad,"names":sorted(z.namelist())}))', file]).toString();
  const r = JSON.parse(out);
  assert.equal(r.bad, null);
  assert.deepEqual(r.names.filter((n) => !n.endsWith('/')), files.map((f) => f.path).sort());
});

// Keycloak 24.0.5 answers 404 for every resource of a JAR theme whose archive has no directory entries
// (verified on the real server: with entries, theme.css is 200). Every parent folder must be listed, before its files.
test('every parent folder has its own entry, listed before the files in it', () => {
  const names = (() => {
    const dir = mkdtempSync(join(tmpdir(), 'kts-'));
    const file = join(dir, 'x.jar');
    writeFileSync(file, zip(jarFiles({ name: 'acme', switcher: { enabled: true } })));
    return JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,zipfile,json;print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))', file]).toString());
  })();
  assert.ok(names.length > 4);
  for (const [i, n] of names.entries()) {
    const parts = n.replace(/\/$/, '').split('/');
    for (let k = 1; k < parts.length; k++) {
      const parent = parts.slice(0, k).join('/') + '/';
      const at = names.indexOf(parent);
      assert.ok(at >= 0 && at < i, `${parent} must be listed before ${n}`);
    }
  }
  assert.equal(new Set(names).size, names.length, 'no duplicate entries');
});

test('same input gives the same bytes', () => {
  assert.deepEqual(zip(jarFiles({ name: 'acme' })), zip(jarFiles({ name: 'acme' })));
});

test('paths that escape the archive root are refused', () => {
  for (const p of ['../x', '/abs', 'a/../../b', 'a\\b']) assert.throws(() => zip([{ path: p, data: new Uint8Array() }]), /unsafe/);
});
