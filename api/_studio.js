// Shared helpers for the team cloud (Vercel Blob). Files starting with "_" are not deployed as routes.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

export const STATE_PATH = 'studio/state.json';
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
export async function readState(fresh) {
  const r = await get(STATE_PATH, { access: 'public', useCache: !fresh });
  if (!r || r.statusCode !== 200 || !r.stream) return { state: empty(), etag: null };
  const text = await new Response(r.stream).text();
  let state; try { state = JSON.parse(text); } catch { state = empty(); }
  return { state: Object.assign(empty(), state), etag: r.blob.etag };
}
export async function writeState(state, etag) {
  return put(STATE_PATH, JSON.stringify(state), {
    access: 'public', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60,
    ...(etag ? { ifMatch: etag } : { allowOverwrite: false })
  });
}
export const isConflict = e => e instanceof BlobPreconditionFailedError || /already exists|precondition/i.test(String(e && e.message));

const num = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
function cleanImage(m) {
  if (!m || !validId(m.id)) return null;
  let url; try { url = new URL(String(m.url)); } catch { return null; }
  if (url.protocol !== 'https:' || !/\.blob\.vercel-storage\.com$/.test(url.hostname)) return null;
  const out = { id: m.id, url: url.href, name: String(m.name || 'image').slice(0, 200), type: extFor(m.type) ? String(m.type) : 'image/jpeg',
    size: num(m.size, 0, 50e6), w: num(m.w, 0, 30000), h: num(m.h, 0, 30000), vector: !!m.vector };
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
  Object.assign(state.images, patch.images);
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
