// Drafts: named snapshots of a design, kept in this browser's localStorage (nothing is uploaded).
// A draft stores the design as the same JSON "Save design" writes, so loading goes through importModel and is sanitised.

export const KEY = 'kts-drafts';
export const MAX_DRAFTS = 10;
export const MAX_NAME = 60;
const MAX_DESIGN_CHARS = 4 * 1024 * 1024; // a design with every image at its limit is about 3 MB

function read(storage) {
  let raw;
  try { raw = storage.getItem(KEY); } catch { return []; }
  if (!raw) return [];
  let data;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(data)) return [];
  const out = [];
  for (const d of data) {
    if (!d || typeof d !== 'object') continue;
    const { id, name, savedAt, design } = d;
    if (typeof id !== 'string' || !/^[a-z0-9]{1,24}$/.test(id) || id === '__proto__') continue;
    if (typeof name !== 'string' || typeof savedAt !== 'number' || !Number.isFinite(savedAt)) continue;
    if (typeof design !== 'string' || design.length > MAX_DESIGN_CHARS) continue;
    out.push({ id, name: name.slice(0, MAX_NAME), savedAt, design });
  }
  return out.slice(0, MAX_DRAFTS);
}

export const listDrafts = (storage) => read(storage);

export function draftName(themeName, date, typed = '') {
  const t = String(typed).trim();
  if (t) return t.slice(0, MAX_NAME);
  const p = (n) => String(n).padStart(2, '0');
  return `${themeName} · ${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}`.slice(0, MAX_NAME);
}

// Newest first; beyond MAX_DRAFTS the oldest goes. Returns { ok, drafts } or { ok: false, error }.
export function saveDraft(storage, designJson, name, now = Date.now()) {
  if (typeof designJson !== 'string' || designJson.length > MAX_DESIGN_CHARS) return { ok: false, error: 'That design is too large to keep as a draft.' };
  const drafts = read(storage);
  const taken = new Set(drafts.map((d) => d.id));
  let id = now.toString(36), n = 0;
  while (taken.has(id)) id = now.toString(36) + (++n).toString(36);
  const next = [{ id, name: String(name).slice(0, MAX_NAME), savedAt: now, design: designJson }, ...drafts].slice(0, MAX_DRAFTS);
  try { storage.setItem(KEY, JSON.stringify(next)); } catch { return { ok: false, error: 'Could not save the draft: the browser storage is full or blocked. Delete a draft or use Save design (.json).' }; }
  return { ok: true, drafts: next };
}

export function deleteDraft(storage, id) {
  const next = read(storage).filter((d) => d.id !== id);
  try { storage.setItem(KEY, JSON.stringify(next)); } catch { return { ok: false }; }
  return { ok: true, drafts: next };
}
