// Drafts: named snapshots of a design kept in the browser's localStorage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listDrafts, saveDraft, deleteDraft, draftName, MAX_DRAFTS, KEY } from '../site/js/drafts.js';
import { exportModel, importModel, sanitize } from '../site/js/theme.js';

const store = (init = {}, { failWrites = false } = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (failWrites) throw new DOMException('full', 'QuotaExceededError'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), _m: m };
};
const design = (over = {}) => exportModel(sanitize({ name: 'acme', ...over }));

test('a saved draft comes back with its name, time and the exact design', () => {
  const s = store();
  const r = saveDraft(s, design({ radius: 20 }), 'Blue variant', 1000);
  assert.equal(r.ok, true);
  const list = listDrafts(s);
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'Blue variant');
  assert.equal(list[0].savedAt, 1000);
  assert.equal(importModel(list[0].design).radius, 20);
});

test('newest first, and the oldest is dropped beyond the limit', () => {
  const s = store();
  for (let i = 0; i < MAX_DRAFTS + 3; i++) saveDraft(s, design(), `d${i}`, 1000 + i);
  const list = listDrafts(s);
  assert.equal(list.length, MAX_DRAFTS);
  assert.equal(list[0].name, `d${MAX_DRAFTS + 2}`);
  assert.ok(!list.some((d) => d.name === 'd0'));
});

test('ids stay unique when two drafts are saved in the same millisecond', () => {
  const s = store();
  saveDraft(s, design(), 'a', 5);
  saveDraft(s, design(), 'b', 5);
  const ids = listDrafts(s).map((d) => d.id);
  assert.equal(new Set(ids).size, 2);
});

test('deleting removes only that draft', () => {
  const s = store();
  saveDraft(s, design(), 'a', 1);
  saveDraft(s, design(), 'b', 2);
  const [first] = listDrafts(s);
  deleteDraft(s, first.id);
  assert.deepEqual(listDrafts(s).map((d) => d.name), ['a']);
  assert.doesNotThrow(() => deleteDraft(s, 'nope'));
});

test('a full or blocked storage is reported, never thrown, and keeps the earlier drafts', () => {
  const s = store();
  saveDraft(s, design(), 'keep', 1);
  const full = { ...s, setItem() { throw new DOMException('full', 'QuotaExceededError'); } };
  const r = saveDraft(full, design(), 'new', 2);
  assert.equal(r.ok, false);
  assert.match(r.error, /quota|full|save/i);
  assert.deepEqual(listDrafts(s).map((d) => d.name), ['keep']);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(listDrafts(blocked), []);
  assert.equal(saveDraft(blocked, design(), 'x', 1).ok, false);
});

test('junk in storage is ignored: not JSON, wrong shape, oversized, hostile names', () => {
  assert.deepEqual(listDrafts(store({ [KEY]: 'not json' })), []);
  assert.deepEqual(listDrafts(store({ [KEY]: '{"a":1}' })), []);
  const good = { id: 'a1', name: 'ok', savedAt: 1, design: design() };
  const bad = [null, 5, { id: 1 }, { id: 'x', name: 'n', savedAt: 'now', design: '{}' }, { id: 'big', name: 'n', savedAt: 1, design: 'x'.repeat(5 * 1024 * 1024) }, { ...good, id: '__proto__' }];
  const list = listDrafts(store({ [KEY]: JSON.stringify([...bad, good]) }));
  assert.deepEqual(list.map((d) => d.id), ['a1']);
  const long = listDrafts(store({ [KEY]: JSON.stringify([{ ...good, name: 'N'.repeat(500) }]) }));
  assert.ok(long[0].name.length <= 60);
});

test('the draft name falls back to the theme name and date, and is bounded', () => {
  assert.equal(draftName('acme', new Date(2026, 11, 7, 19, 42), '   '), 'acme · 2026-12-07 19:42');
  assert.equal(draftName('acme', new Date(0), '  My draft  '), 'My draft');
  assert.equal(draftName('acme', new Date(0), 'x'.repeat(200)).length, 60);
});
