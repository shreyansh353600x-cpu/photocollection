/* Luerist Image Studio — team cloud: "Save" shares your images with everyone who opens the site.
   Works only when the site runs on Vercel with the Blob store connected (/api/*). Opened from disk or
   another host, the studio quietly stays in this-browser-only mode. */
(function (LS) {
  'use strict';
  const S = LS.store, esc = LS.esc, I = LS.ICON;
  const Y = LS.sync = { on: false, needsPass: false, rev: 0, busy: false, progress: '', updatedAt: null };
  const PASS_KEY = 'lis-team-pass';
  let memPass = '';
  const getPass = () => { try { return localStorage.getItem(PASS_KEY) || memPass; } catch (e) { return memPass; } };
  const setPass = v => { memPass = v; try { v ? localStorage.setItem(PASS_KEY, v) : localStorage.removeItem(PASS_KEY); } catch (e) { } };

  /* ---------- what changed on this device and is not saved yet (kept across refreshes) ---------- */
  const D = () => { if (!S.state.dirty) S.state.dirty = { s: {}, g: {} }; return S.state.dirty; };
  const markSlot = sid => { if (sid) D().s[sid] = Date.now(); };
  const markGroup = gid => { if (gid) D().g[gid] = Date.now(); };
  Y.count = () => { const d = D(); return Object.keys(d.s).length + Object.keys(d.g).length; };
  Y.isDirty = sid => !!(S.state.dirty && S.state.dirty.s[sid]);
  ['assign', 'replace', 'removeActive', 'cycle', 'setActive'].forEach(fn => {
    const orig = S[fn]; S[fn] = function (sid) { markSlot(sid); return orig.apply(this, arguments); };
  });
  const origCount = LS.setGroupCount;
  LS.setGroupCount = function (gid, n) { const ok = origCount(gid, n); if (ok) markGroup(gid); return ok; };
  const origLoad = S.loadState;
  S.loadState = function (st) { origLoad(st); Object.keys(S.state.slots).forEach(markSlot); Object.keys(S.state.extra).forEach(markGroup); };

  /* ---------- apply the team state to this device ---------- */
  Y.apply = function (cs, force) {
    if (!cs || !cs.slots) return false;
    if (!force && (cs.rev || 0) <= Y.rev) return false;
    const d = D(); let changed = false;
    Object.values(cs.images || {}).forEach(m => {
      const r = S.images.get(m.id);
      if (!r) S.addRemote(m);
      else if (!r.remote) { r.remote = m.url; S.saveRecord(r); }
    });
    new Set(Object.keys(cs.slots).concat(Object.keys(S.state.slots))).forEach(sid => {
      if (d.s[sid]) return;                      // your unsaved change wins on this device
      const c = cs.slots[sid], cur = S.state.slots[sid];
      if (c) {
        const list = (c.c || []).filter(id => S.images.has(id));
        if (!list.length) { if (cur) { delete S.state.slots[sid]; changed = true; } }
        else { const a = Math.min(c.a || 0, list.length - 1); if (!cur || cur.a !== a || cur.c.join() !== list.join()) { S.state.slots[sid] = { c: list, a }; changed = true; } }
      } else if (cur) { d.s[sid] = Date.now(); changed = true; }   // made before the team cloud existed → unsaved
    });
    const ce = cs.extra || {};
    new Set(Object.keys(ce).concat(Object.keys(S.state.extra))).forEach(gid => {
      if (d.g[gid]) return;
      if (gid in ce) { if (S.state.extra[gid] !== ce[gid]) { S.state.extra[gid] = ce[gid]; changed = true; } }
      else if (S.state.extra[gid]) { d.g[gid] = Date.now(); changed = true; }
    });
    Y.rev = Math.max(Y.rev, cs.rev || 0); S.state.cloudRev = Y.rev; Y.updatedAt = cs.updatedAt;
    S.gc();
    return changed;
  };

  async function api(path, body, pass) {
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-studio-pass': pass != null ? pass : getPass() }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || ('Server error ' + r.status)), { status: r.status });
    return j;
  }

  let pulling = false;
  Y.pull = async function (fresh) {
    if (pulling || Y.busy || location.protocol === 'file:') return;
    pulling = true;
    try {
      // fresh = exact latest via the API; otherwise the cheap copy (may lag up to ~1 min)
      const r = await fetch(fresh || !Y.on ? '/api/state' : '/media/studio/state.json', { cache: 'no-store' });
      if (!r.ok) return;
      const cs = await r.json();
      if (fresh || !Y.on) { if (!cs.configured || cs.error) return; } else cs.needsPass = Y.needsPass;
      const first = !Y.on; Y.on = true; Y.needsPass = !!cs.needsPass;
      const changed = Y.apply(cs, first);
      if (changed || first) S.commit({ remote: true }); else LS.syncUI();
    } catch (e) { /* offline or static hosting: stay in this-browser-only mode */ }
    finally { pulling = false; }
  };

  /* ---------- upload + save ---------- */
  async function shrink(rec, blob) {
    // the server takes up to ~4.4 MB per file; bigger files are re-encoded at the same pixel size
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
    for (const [t, q] of [['image/webp', 0.92], ['image/webp', 0.85], ['image/jpeg', 0.85], ['image/webp', 0.72], ['image/jpeg', 0.7]]) {
      const b = await new Promise(res => c.toBlob(res, t, q));
      if (b && b.size <= 4.2e6) return b;
    }
    throw new Error('"' + rec.name + '" is too large to share (over 4 MB even after compressing)');
  }
  async function uploadOne(rec) {
    let blob = await S.blobOf(rec);
    if (blob.size > 4.2e6) blob = await shrink(rec, blob);
    const type = blob.type || rec.type || 'image/jpeg';
    const r = await fetch('/api/upload?id=' + encodeURIComponent(rec.id), { method: 'POST', headers: { 'content-type': type, 'x-studio-pass': getPass() }, body: blob });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || ('Upload failed (' + r.status + ')')), { status: r.status });
    rec.remote = j.url; rec.cloudType = type; rec.cloudSize = blob.size; S.saveRecord(rec);
  }
  const meta = r => ({ id: r.id, url: r.remote, name: r.name, type: r.cloudType || r.type, size: r.cloudSize || r.size, w: r.w, h: r.h, vector: !!r.vector, srcId: r.srcId || undefined, crop: r.srcId ? r.crop : undefined });

  Y.save = async function () {
    if (Y.busy) return;
    if (!Y.on) { LS.toast('Team saving works on the live site (luerist Vercel link).', 'warn'); return; }
    const d = D(); const sids = Object.keys(d.s), gids = Object.keys(d.g);
    if (!sids.length && !gids.length) { LS.toast('Everything is already saved for the team', 'good'); return; }
    if (Y.needsPass && !getPass()) { if (!(await askPass())) return; }
    const started = Date.now();
    Y.busy = true; Y.progress = 'Saving…'; LS.syncUI();
    try {
      const need = new Map();
      sids.forEach(sid => {
        const s = S.state.slots[sid];
        (s ? s.c : []).forEach(id => { const r = S.images.get(id); if (!r) return; need.set(id, r); const sr = r.srcId && S.images.get(r.srcId); if (sr) need.set(sr.id, sr); });
      });
      const ups = Array.from(need.values()).filter(r => !r.remote);
      for (let i = 0; i < ups.length; i++) { Y.progress = 'Uploading ' + (i + 1) + '/' + ups.length; LS.syncUI(); await uploadOne(ups[i]); }
      Y.progress = 'Saving…'; LS.syncUI();
      const slots = {}, extra = {}, images = {};
      sids.forEach(sid => { const s = S.state.slots[sid]; slots[sid] = s ? { c: s.c.slice(), a: s.a || 0 } : { c: [], a: 0 }; });
      gids.forEach(g => { extra[g] = S.state.extra[g] || 0; });
      need.forEach(r => { images[r.id] = meta(r); });
      const res = await api('/api/save', { slots, extra, images });
      sids.forEach(sid => { if (d.s[sid] && d.s[sid] <= started) delete d.s[sid]; });
      gids.forEach(g => { if (d.g[g] && d.g[g] <= started) delete d.g[g]; });
      Y.apply(res.state, true);
      Y.busy = false; S.commit({ remote: true });
      LS.toast('Saved for everyone — ' + sids.length + ' image slot' + (sids.length === 1 ? '' : 's') + (ups.length ? ', ' + ups.length + ' photo' + (ups.length === 1 ? '' : 's') + ' uploaded' : '') + '.', 'good', 4000);
    } catch (e) {
      if (e.status === 401) { setPass(''); LS.toast('Wrong team passcode — click Save to enter it again.', 'bad', 6000); }
      else LS.toast('Save failed: ' + esc(e.message) + '. Your changes are still on this device — try again.', 'bad', 7000);
    } finally { Y.busy = false; Y.progress = ''; LS.syncUI(); }
  };

  function askPass() {
    return new Promise(resolve => {
      const m = document.getElementById('modal');
      m.innerHTML = '<div class="md-bg" data-p="0"></div><div class="md"><h3>Team passcode</h3><p>Saving puts your images in the shared studio, so everyone who opens the link sees them. Enter the Luerist team passcode once on this device.</p>' +
        '<input class="md-in" type="password" autocomplete="current-password" placeholder="Team passcode" aria-label="Team passcode"><p class="md-err" hidden>That passcode is not right.</p>' +
        '<div class="md-f"><button data-p="0">Cancel</button><button class="pri" data-p="1">Save for everyone</button></div></div>';
      m.classList.add('open');
      const inp = m.querySelector('input'), err = m.querySelector('.md-err'); setTimeout(() => inp.focus(), 60);
      const finish = ok => { m.onclick = null; m.classList.remove('open'); m.innerHTML = ''; resolve(ok); };
      const tryIt = async () => {
        const v = inp.value.trim(); if (!v) { inp.focus(); return; }
        try { await api('/api/save', { check: true }, v); setPass(v); finish(true); }
        catch (e) { if (e.status === 401) { err.hidden = false; inp.select(); } else { err.textContent = 'Could not reach the studio: ' + e.message; err.hidden = false; } }
      };
      m.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === '1') tryIt(); else finish(false); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') tryIt(); if (e.key === 'Escape') finish(false); });
    });
  }

  /* ---------- toolbar button ---------- */
  const ago = iso => { if (!iso) return ''; const s = Math.max(0, (Date.now() - new Date(iso)) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(iso).toLocaleDateString(); };
  LS.syncUI = function () {
    const b = document.getElementById('stSave'); if (!b) return;
    b.hidden = !Y.on; if (!Y.on) return;
    const n = Y.count();
    b.disabled = Y.busy;
    b.classList.toggle('dirty', n > 0 && !Y.busy);
    b.innerHTML = Y.busy ? '<span class="st-spin"></span>' + esc(Y.progress || 'Saving…')
      : n ? I.up + '<span>Save</span><em>' + n + '</em>' : I.check + '<span>Saved</span>';
    b.title = n ? n + ' change' + (n === 1 ? '' : 's') + ' only on this device — Save to share with the team'
      : 'Everyone sees these images' + (Y.updatedAt ? ' · last team save ' + ago(Y.updatedAt) : '');
  };

  Y.init = function () {
    const b = document.getElementById('stSave'); if (b) b.addEventListener('click', Y.save);
    Y.rev = S.state.cloudRev || 0;
    Y.pull(true);
    setInterval(() => { if (document.visibilityState === 'visible' && !document.querySelector('.cr')) Y.pull(false); }, 45000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Y.pull(true); });
    window.addEventListener('beforeunload', e => { if (Y.on && Y.count()) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); Y.save(); } });
  };
})(window.LS);
