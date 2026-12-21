// Shared helpers for the team cloud (Vercel Blob). Files starting with "_" are not deployed as routes.
import { get, put, head, list, del, BlobNotFoundError } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

// Every save writes a new, never-changing version file (studio/v/000000123.json). Creating a version that already exists
// fails, so two people saving at the same moment can't overwrite each other — the second one re-reads and merges.
// studio/state.json is a copy of the newest version for cheap polling (the CDN may serve it up to ~60 s old).
export const HINT_PATH = 'studio/state.json';
const VPATH = rev => 'studio/v/' + String(rev).padStart(9, '0') + '.json';
const ID = /^[a-z0-9]{6,40}$/i;
const SLOT = /^[a-z0-9._-]{1,80}#[a-z0-9_-]{1,40}$/i;
const GROUP = /^[a-z0-9._-]{1,80}$/i;
const IMG_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif', 'image/svg+xml': 'svg' };

export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const configured = () => !!(process.env.BLOB_READ_WRITE_TOKEN || (process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID));
export const needsPass = () => !!process.env.STUDIO_PASSCODE;
export function passOk(request) {
  const want = process.env.STUDIO_PASSCODE;
  if (!want) return true;
  const a = Buffer.from(String(request.headers.get('x-studio-pass') || ''));
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const extFor = type => IMG_TYPES[String(type || '').toLowerCase().split(';')[0].trim()] || null;
export const validId = id => ID.test(String(id || ''));

const empty = () => ({ v: 1, rev: 0, updatedAt: null, slots: {}, extra: {}, images: {} });
async function readJSON(pathname) {
  const r = await get(pathname, { access: 'public' });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  try { return JSON.parse(await new Response(r.stream).text()); } catch { return null; }
}
async function exists(pathname) {
  try { await head(pathname); return true; } catch (e) { if (e instanceof BlobNotFoundError) return false; throw e; }
}
async function newestByList() {
  let cursor, max = 0;
  do {
    const r = await list({ prefix: 'studio/v/', cursor, limit: 1000 });
    r.blobs.forEach(b => { const m = b.pathname.match(/(\d{9})\.json$/); if (m) max = Math.max(max, +m[1]); });
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return max;
}
// the newest saved state, read consistently (head() checks the store directly, version files never change)
export async function readLatest() {
  const hint = await readJSON(HINT_PATH).catch(() => null);
  let state = Object.assign(empty(), hint || {});
  let latest = state.rev || 0, probes = 0;
  while (await exists(VPATH(latest + 1))) {
    latest++;
    if (++probes > 6) { latest = Math.max(latest, await newestByList()); break; }
  }
  if (latest !== (state.rev || 0)) {
    const v = await readJSON(VPATH(latest));
    if (!v) throw new Error('Saved version ' + latest + ' could not be read');
    state = Object.assign(empty(), v);
  }
  return state;
}
export async function writeVersion(state) {
  const path = VPATH(state.rev);
  try {
    await put(path, JSON.stringify(state), { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 31536000 });
  } catch (e) {
    if (await exists(path).catch(() => false)) throw Object.assign(new Error('Someone saved at the same moment'), { conflict: true });
    throw e;
  }
  await put(HINT_PATH, JSON.stringify(state), { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 })
    .catch(e => console.warn('hint write failed', e));
  if (state.rev > 40 && state.rev % 25 === 0) {   // tidy old versions now and then (keep the last 20)
    const old = []; for (let r = state.rev - 45; r <= state.rev - 21; r++) if (r > 0) old.push(VPATH(r));
    await del(old).catch(() => { });
  }
}

const num = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
function cleanImage(m) {
  if (!m || !validId(m.id)) return null;
  let url; try { url = new URL(String(m.url)); } catch { return null; }
  if (url.protocol !== 'https:' || !/\.blob\.vercel-storage\.com$/.test(url.hostname)) return null;
  const out = { id: m.id, url: url.href, name: String(m.name || 'image').slice(0, 200), type: extFor(m.type) ? String(m.type) : 'image/jpeg',
    size: num(m.size, 0, 50e6), w: num(m.w, 0, 30000), h: num(m.h, 0, 30000), vector: !!m.vector,
    nf: !!m.nf, fv: num(m.fv, 0, 9e12), final: null };
  if (m.final && m.final.by) out.final = { by: String(m.final.by).slice(0, 40), at: String(m.final.at || '').slice(0, 30) };
  if (m.srcId && validId(m.srcId)) {
    out.srcId = m.srcId;
    const crop = JSON.stringify(m.crop || null);
    if (crop.length < 2000) out.crop = JSON.parse(crop);
  }
  return out;
}
// validate a save request from the browser
export function cleanPatch(body) {
  const slots = {}, extra = {}, images = {};
  Object.entries((body && body.slots) || {}).slice(0, 400).forEach(([sid, s]) => {
    if (!SLOT.test(sid)) return;
    const c = Array.isArray(s && s.c) ? s.c.filter(validId).slice(0, 30) : [];
    slots[sid] = { c, a: num(s && s.a, 0, Math.max(0, c.length - 1)) };
  });
  Object.entries((body && body.extra) || {}).slice(0, 200).forEach(([gid, n]) => { if (GROUP.test(gid)) extra[gid] = num(n, -30, 30); });
  Object.values((body && body.images) || {}).slice(0, 800).forEach(m => { const c = cleanImage(m); if (c) images[c.id] = c; });
  return { slots, extra, images };
}
export function merge(state, patch, at) {
  Object.entries(patch.images).forEach(([id, m]) => {
    const old = state.images[id];
    if (old) {
      if ((old.fv || 0) > (m.fv || 0)) { m.final = old.final || null; m.fv = old.fv; }   // a newer final mark already saved wins
      m.nf = m.nf || !!old.nf;
    }
    state.images[id] = m;
  });
  Object.entries(patch.slots).forEach(([sid, s]) => {
    const c = s.c.filter(id => state.images[id]);
    state.slots[sid] = { c, a: Math.min(s.a, Math.max(0, c.length - 1)), at };   // empty list = removed (kept so every device clears it)
  });
  Object.assign(state.extra, patch.extra);
  // forget image records that no slot (or cropped copy in a slot) uses any more
  const used = new Set();
  Object.values(state.slots).forEach(s => s.c.forEach(id => { used.add(id); const m = state.images[id]; if (m && m.srcId) used.add(m.srcId); }));
  Object.keys(state.images).forEach(id => { if (!used.has(id)) delete state.images[id]; });
  state.rev = (state.rev || 0) + 1;
  state.updatedAt = at;
  return state;
}
