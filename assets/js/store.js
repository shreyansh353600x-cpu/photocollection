/* Luerist Image Studio — storage (IndexedDB), slots, quality checks */
(function (LS) {
  'use strict';
  const DB_NAME = 'luerist-image-studio';
  let db = null;

  const S = LS.store = {
    persistent: true,
    state: { slots: {}, extra: {}, v: 1 },   // slots[slotId] = { c: [imageId], a: activeIndex }
    images: new Map(),                         // id -> { id, name, type, size, w, h, vector, url, blob }
    listeners: new Set()
  };

  /* ---------- tiny IndexedDB helpers ---------- */
  const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const done = t => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('aborted')); });
  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('images')) d.createObjectStore('images', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }

  S.init = async function () {
    try {
      db = await openDB();
      const st = await reqP(db.transaction('kv').objectStore('kv').get('state'));
      if (st && st.slots) S.state = Object.assign({ slots: {}, extra: {}, v: 1 }, st);
      const recs = await reqP(db.transaction('images').objectStore('images').getAll());
      recs.forEach(r => { if (r.blob || r.remote) S.images.set(r.id, Object.assign({}, r, { url: r.blob ? URL.createObjectURL(r.blob) : LS.mediaUrl(r.remote) })); });
    } catch (e) {
      console.warn('IndexedDB unavailable — working in memory only', e);
      S.persistent = false; db = null;
    }
    // drop references to images that no longer exist
    Object.keys(S.state.slots).forEach(sid => {
      const s = S.state.slots[sid];
      s.c = (s.c || []).filter(id => S.images.has(id));
      if (!s.c.length) delete S.state.slots[sid]; else s.a = Math.min(Math.max(0, s.a || 0), s.c.length - 1);
    });
  };

  let saveTimer = null;
  function saveState() {
    if (!db) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(JSON.parse(JSON.stringify(S.state)), 'state'); await done(t); }
      catch (e) { console.warn(e); LS.toast && LS.toast('Could not save the layout state: ' + e.message, 'bad'); }
    }, 120);
  }
  S.commit = function (info) { saveState(); S.listeners.forEach(fn => { try { fn(info || {}); } catch (e) { console.error(e); } }); };
  S.on = fn => S.listeners.add(fn);

  /* ---------- images ---------- */
  // team-cloud images are served through /media/* on the same site, so crop + export can read their pixels
  LS.mediaUrl = function (u) {
    try { const x = new URL(u); if (/\.public\.blob\.vercel-storage\.com$/.test(x.hostname) && /^https?:$/.test(location.protocol)) return '/media' + x.pathname; } catch (e) { }
    return u;
  };
  function putRec(rec) {
    if (!db) return Promise.resolve();
    const copy = Object.assign({}, rec); delete copy.url;
    const t = db.transaction('images', 'readwrite'); t.objectStore('images').put(copy); return done(t).catch(e => console.warn(e));
  }
  S.saveRecord = putRec;

  /* ---------- "final" review: new images wait until Arnav / Adarsh confirm resize + quality enhance ---------- */
  // nf = new image that needs a final check; final = { by, at } once done; fv = when the final mark last changed
  function copyFinal(rec, m) {
    if (m.nf) rec.nf = true;
    if (m.final && m.final.by) rec.final = { by: String(m.final.by), at: m.final.at };
    if (m.fv) rec.fv = m.fv;
  }
  LS.finalState = img => !img || !img.nf ? 'ok' : img.final ? 'final' : 'pending';
  S.touch = function () { };   // marks a slot as changed (the team sync listens to this)
  S.setFinal = function (imageId, by) {
    const rec = S.images.get(imageId); if (!rec) return;
    rec.nf = true;
    rec.final = by ? { by, at: new Date().toISOString() } : null;
    rec.fv = Date.now();
    putRec(rec);
    Object.keys(S.state.slots).forEach(sid => { if (S.state.slots[sid].c.includes(imageId)) S.touch(sid); });
  };
  S.addRemote = function (m) {
    const rec = { id: m.id, name: m.name, type: m.type, size: m.size, w: m.w, h: m.h, vector: !!m.vector || /svg/.test(m.type || ''), blob: null, remote: m.url, added: Date.now() };
    if (m.srcId) { rec.srcId = m.srcId; rec.crop = m.crop || null; }
    copyFinal(rec, m);
    rec.url = LS.mediaUrl(m.url);
    S.images.set(rec.id, rec); putRec(rec);
    return rec;
  };
  S.blobOf = async function (rec) {
    if (rec.blob) return rec.blob;
    const r = await fetch(rec.url); if (!r.ok) throw new Error('Could not download ' + rec.name);
    return r.blob();
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function readDims(blob, type) {
    return new Promise(res => {
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight, url });
      im.onerror = () => res({ w: 0, h: 0, url, bad: true });
      im.src = url;
    });
  }
  S.addBlob = async function (blob, name, forcedId, extra) {
    const type = blob.type || guessType(name);
    const d = await readDims(blob, type);
    const vector = /svg/.test(type);
    if (d.bad) { URL.revokeObjectURL(d.url); throw new Error('Cannot read "' + name + '" — use JPG, PNG, WebP or SVG'); }
    const rec = { id: forcedId || uid(), name: name || 'image', type, size: blob.size, w: d.w, h: d.h, vector, blob, added: Date.now() };
    if (extra && extra.srcId) { rec.srcId = extra.srcId; rec.crop = extra.crop || null; }   // cropped / adjusted copy of another image
    if (extra) copyFinal(rec, extra);
    if (db) {
      const t = db.transaction('images', 'readwrite'); t.objectStore('images').put(rec);
      try { await done(t); } catch (e) { URL.revokeObjectURL(d.url); throw new Error(/quota/i.test(e && e.name + e.message) ? 'Browser storage is full — remove some images or export a backup' : e.message); }
    }
    rec.url = d.url;
    S.images.set(rec.id, rec);
    return rec;
  };
  function guessType(n) {
    const e = (String(n).split('.').pop() || '').toLowerCase();
    return ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', avif: 'image/avif' })[e] || 'image/png';
  }
  LS.extOf = function (img) {
    const t = (img.type || '').toLowerCase();
    if (t.includes('jpeg') || t.includes('jpg')) return 'jpg';
    if (t.includes('svg')) return 'svg';
    if (t.includes('png')) return 'png';
    if (t.includes('webp')) return 'webp';
    if (t.includes('avif')) return 'avif';
    if (t.includes('gif')) return 'gif';
    return (String(img.name).split('.').pop() || 'png').toLowerCase();
  };

  // an image stays while a slot uses it, or while a cropped copy that a slot uses was made from it
  function refCount(id) {
    let n = 0;
    Object.values(S.state.slots).forEach(s => s.c.forEach(x => { if (x === id) n++; else { const r = S.images.get(x); if (r && r.srcId === id) n++; } }));
    return n;
  }
  async function dropImage(id) {
    if (refCount(id) > 0) return;
    const rec = S.images.get(id); if (!rec) return;
    URL.revokeObjectURL(rec.url); S.images.delete(id);
    if (db) { try { const t = db.transaction('images', 'readwrite'); t.objectStore('images').delete(id); await done(t); } catch (e) { console.warn(e); } }
    if (rec.srcId) await dropImage(rec.srcId);
  }
  // drop stored images nothing uses any more (fresh uploads get 2 minutes to be placed)
  S.gc = async function () {
    const used = S.usedImageIds(), now = Date.now();
    for (const [id, r] of Array.from(S.images)) { if (used.has(id) || (r.blob && now - (r.added || 0) < 120000)) continue; await dropImage(id); }
  };
  S.usedImageIds = function () {
    const used = new Set();
    Object.values(S.state.slots).forEach(s => s.c.forEach(id => { used.add(id); const r = S.images.get(id); if (r && r.srcId) used.add(r.srcId); }));
    return used;
  };

  /* ---------- slots ---------- */
  S.slot = sid => S.state.slots[sid] || null;
  S.active = function (sid) { const s = S.state.slots[sid]; if (!s || !s.c.length) return null; return S.images.get(s.c[s.a || 0]) || null; };
  S.count = sid => { const s = S.state.slots[sid]; return s ? s.c.length : 0; };
  S.assign = function (sid, imageId, mode) {
    let s = S.state.slots[sid];
    if (!s) s = S.state.slots[sid] = { c: [], a: 0 };
    if (mode === 'add' || !s.c.length) { s.c.push(imageId); s.a = s.c.length - 1; return null; }
    const old = s.c[s.a]; s.c[s.a] = imageId; return old;   // replace active
  };
  S.replace = async function (sid, imageId) { const old = S.assign(sid, imageId, 'replace'); if (old && old !== imageId) await dropImage(old); };
  S.removeActive = async function (sid) {
    const s = S.state.slots[sid]; if (!s || !s.c.length) return;
    const [old] = s.c.splice(s.a, 1);
    if (!s.c.length) delete S.state.slots[sid]; else s.a = Math.min(s.a, s.c.length - 1);
    await dropImage(old);
  };
  S.cycle = function (sid, dir) { const s = S.state.slots[sid]; if (!s || s.c.length < 2) return; s.a = (s.a + dir + s.c.length) % s.c.length; };
  S.setActive = function (sid, i) { const s = S.state.slots[sid]; if (s && s.c[i]) s.a = i; };
  S.loadState = function (st) {
    S.state = { slots: {}, extra: Object.assign({}, (st && st.extra) || {}), v: 1 };
    Object.keys((st && st.slots) || {}).forEach(sid => {
      const s = st.slots[sid]; const c = (s.c || []).filter(id => S.images.has(id));
      if (c.length) S.state.slots[sid] = { c, a: Math.min(Math.max(0, s.a || 0), c.length - 1) };
    });
  };
  S.clearAll = async function () {
    S.images.forEach(r => URL.revokeObjectURL(r.url));
    S.images.clear(); S.state = { slots: {}, extra: {}, v: 1 };
    if (db) { const t = db.transaction(['images', 'kv'], 'readwrite'); t.objectStore('images').clear(); t.objectStore('kv').clear(); await done(t); }
  };

  /* ---------- groups / slot info ---------- */
  LS.groupCount = function (g) {
    if (typeof g === 'string') g = LS.GROUPS[g];
    if (g.fixed) return g.keys.length;
    const n = g.labels.length + (S.state.extra[g.id] || 0);
    return Math.max(1, Math.min(g.max || 12, n));
  };
  LS.setGroupCount = function (gid, n) {
    const g = LS.GROUPS[gid]; if (!g || g.fixed) return false;
    n = Math.max(1, Math.min(g.max || 12, n));
    S.state.extra[gid] = n - g.labels.length; return true;
  };
  LS.groupSlots = function (g) {
    if (typeof g === 'string') g = LS.GROUPS[g];
    const n = LS.groupCount(g); const out = [];
    for (let i = 0; i < n; i++) {
      const key = g.fixed ? g.keys[i] : String(i);
      const label = i < g.labels.length ? g.labels[i] : (g.extra ? g.extra(i) : 'Image ' + (i + 1));
      out.push({ id: g.id + '#' + key, key, index: i, label, group: g, spec: (g.specs && g.specs[key]) || g.spec });
    }
    return out;
  };
  LS.slotInfo = function (sid) {
    const [gid, key] = sid.split('#'); const g = LS.GROUPS[gid]; if (!g) return null;
    const i = g.fixed ? g.keys.indexOf(key) : parseInt(key, 10);
    const label = i < g.labels.length ? g.labels[i] : (g.extra ? g.extra(i) : 'Image ' + (i + 1));
    return { id: sid, group: g, key, index: i, label, spec: (g.specs && g.specs[key]) || g.spec, file: g.file(i, label, key) };
  };
  LS.allVisibleSlots = function () { const out = []; LS.GROUP_ORDER.forEach(gid => LS.groupSlots(gid).forEach(s => out.push(s))); return out; };

  /* ---------- quality check against the PDF spec ---------- */
  const near = (a, b) => Math.abs(a - b) / b <= 0.03;
  function ratioText(w, h) {
    const r = w / h; const known = [[1, '1:1'], [0.8, '4:5'], [16 / 9, '16:9'], [2.25, '2.25:1'], [1.905, '1.91:1'], [2.5, '2.5:1'], [0.75, '3:4'], [4 / 3, '4:3'], [9 / 16, '9:16'], [1.13, '1.13:1']];
    for (const [k, t] of known) if (Math.abs(r - k) / k < 0.02) return t;
    return r >= 1 ? r.toFixed(2) + ':1' : '1:' + (1 / r).toFixed(2);
  }
  LS.ratioText = ratioText;
  LS.check = function (specKey, img) {
    const sp = LS.SPECS[specKey]; if (!sp || !img) return null;
    const msgs = []; let level = 'good';
    const bump = l => { const o = { good: 0, ok: 1, low: 2 }; if (o[l] > o[level]) level = l; };
    const ext = LS.extOf(img);
    if (img.vector || ext === 'svg') {
      msgs.push('Vector (SVG) — sharp at any size');
    } else {
      let q, minQ;
      if (sp.longEdge) { q = Math.max(img.w, img.h) / sp.rec[0]; minQ = sp.min[0] / sp.rec[0]; }
      else {
        const fx = img.w / sp.rec[0], fy = img.h / sp.rec[1];
        q = sp.fit === 'contain' ? Math.max(fx, fy) : Math.min(fx, fy);
        minQ = Math.min(sp.min[0] / sp.rec[0], sp.min[1] / sp.rec[1]);
      }
      if (q >= 0.985) { /* good */ }
      else if (q >= minQ - 0.005) { bump('ok'); msgs.push('Below the ' + sp.rec[0] + ' × ' + sp.rec[1] + ' upload size — may look soft on retina screens'); }
      else { bump('low'); msgs.push('Too small (min ' + sp.min[0] + ' × ' + sp.min[1] + ') — will look blurry / pixelated'); }
      if (sp.ratios && img.w && img.h) {
        const r = img.w / img.h;
        if (!sp.ratios.some(x => near(r, x))) {
          bump('ok');
          msgs.push('Ratio ' + ratioText(img.w, img.h) + ' (needs ' + sp.ratios.map(x => ratioText(x * 1000, 1000)).join(' or ') + ') — ' + (sp.fit === 'contain' ? 'empty bars will show around it' : 'edges will be cropped'));
        }
      }
    }
    if (sp.formats && !sp.formats.includes(ext)) {
      if (sp.strictFormat) bump('low'); else bump('ok');
      msgs.push('Format .' + ext + ' — use ' + sp.formats.map(f => '.' + f).join(' / '));
    }
    if (img.size > 1.5 * 1024 * 1024) msgs.push('File is ' + (img.size / 1048576).toFixed(1) + ' MB — export as WebP (q 75–85) for the live site');
    const dims = (img.vector || ext === 'svg') && !img.w ? 'SVG' : img.w + '×' + img.h;
    return { level, msgs, dims };
  };
})(window.LS);
