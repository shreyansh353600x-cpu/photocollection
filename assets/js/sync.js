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
  ['assign', 'replace', 'removeActive', 'cycle', 'setActive', 'touch'].forEach(fn => {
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
      else {
        let dirty = false;
        if (!r.remote) { r.remote = m.url; dirty = true; }
        if (m.nf && !r.nf) { r.nf = true; dirty = true; }
        if ((m.fv || 0) > (r.fv || 0)) { r.final = m.final && m.final.by ? m.final : null; r.fv = m.fv; dirty = changed = true; }   // someone marked / unmarked final
        if (dirty) S.saveRecord(r);
      }
    });
    new Set(Object.keys(cs.slots).concat(Object.keys(S.state.slots))).forEach(sid => {
      const c = cs.slots[sid], cur = S.state.slots[sid];
      if (d.s[sid]) {                            // an unsaved change here wins — unless the team saved this slot after it
        if (c && c.at && Date.parse(c.at) > d.s[sid]) delete d.s[sid]; else return;
      }
      if (c) {
        const list = (c.c || []).filter(id => S.images.has(id));
        if (!list.length) { if (cur) { delete S.state.slots[sid]; changed = true; } }
        else { const a = Math.min(c.a || 0, list.length - 1); if (!cur || cur.a !== a || cur.c.join() !== list.join()) { S.state.slots[sid] = { c: list, a }; changed = true; } }
      } else if (cur) {                          // only on this device (e.g. uploaded before team saving) → share it
        d.s[sid] = Math.max(0, ...cur.c.map(id => (S.images.get(id) || {}).added || 0)) || Date.now(); changed = true;
      }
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
      if (cs.app) { if (Y.app && cs.app !== Y.app) newVersion(); Y.app = Y.app || cs.app; }
      const first = !Y.on; Y.on = true; Y.needsPass = !!cs.needsPass;
      const changed = Y.apply(cs, first);
      if (changed || first) S.commit({ remote: true }); else LS.syncUI();
      if (first && Y.count()) Y.schedule(400);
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
  const meta = r => ({ id: r.id, url: r.remote, name: r.name, type: r.cloudType || r.type, size: r.cloudSize || r.size, w: r.w, h: r.h, vector: !!r.vector, srcId: r.srcId || undefined, crop: r.srcId ? r.crop : undefined, nf: !!r.nf, final: r.final || null, fv: r.fv || 0 });

  /* auto-save: a few seconds after any change, once this device knows the passcode */
  let timer = 0, asked = false, retryAt = 0;
  Y.schedule = function (ms) {
    if (!Y.on) return;
    clearTimeout(timer);
    timer = setTimeout(autoSave, ms == null ? 2500 : ms);
  };
  async function autoSave() {
    if (!Y.on || !Y.count()) return;
    if (Y.busy || document.querySelector('.cr') || document.querySelector('#modal.open')) { Y.schedule(3000); return; }
    if (Y.needsPass && !getPass()) {
      if (asked) { LS.syncUI(); return; }
      asked = true;
      if (!(await askPass(true))) { LS.syncUI(); return; }
    }
    await Y.save(true);
  }
  Y.save = async function (auto) {
    if (Y.busy) return;
    clearTimeout(timer);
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
      Y.busy = false; retryAt = 0; S.commit({ remote: true });
      LS.toast((auto ? I.check + ' Shared with the team' : 'Saved for everyone') + ' — ' + sids.length + ' image slot' + (sids.length === 1 ? '' : 's') + (ups.length ? ', ' + ups.length + ' photo' + (ups.length === 1 ? '' : 's') + ' uploaded' : '') + '.', 'good', auto ? 2200 : 4000);
    } catch (e) {
      if (e.status === 401) { setPass(''); asked = false; LS.toast('Wrong team passcode — tap Save to enter it again.', 'bad', 6000); }
      else { retryAt = Date.now() + 20000; LS.toast('Could not share yet: ' + esc(e.message) + '. Your changes are safe on this device — retrying automatically.', 'bad', 6000); }
    } finally { Y.busy = false; Y.progress = ''; LS.syncUI(); if (Y.count() && !retryAt && getPass()) Y.schedule(1500); }
  };

  function askPass(auto) {
    return new Promise(resolve => {
      const m = document.getElementById('modal');
      m.innerHTML = '<div class="md-bg" data-p="0"></div><div class="md"><h3>Share with the team?</h3><p>' + (auto ? 'Your upload is only on this device right now. ' : '') + 'Enter the Luerist team passcode once on this device — after that, every upload, crop and change is shared automatically with everyone who opens the link.</p>' +
        '<input class="md-in" type="password" autocomplete="current-password" placeholder="Team passcode" aria-label="Team passcode"><p class="md-err" hidden>That passcode is not right.</p>' +
        '<div class="md-f"><button data-p="0">' + (auto ? 'Not now' : 'Cancel') + '</button><button class="pri" data-p="1">Share with team</button></div></div>';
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
    b.innerHTML = Y.busy ? '<span class="st-spin"></span><span>' + esc(Y.progress || 'Saving…') + '</span>'
      : n ? I.up + '<span>Save</span><em>' + n + '</em>' : I.check + '<span>Saved</span>';
    b.title = n ? n + ' change' + (n === 1 ? '' : 's') + ' only on this device — tap Save to share with the team'
      : 'Everyone sees these images' + (Y.updatedAt ? ' · last team save ' + ago(Y.updatedAt) : '');
  };

  function newVersion() {
    if (Y.notified) return; Y.notified = true;
    const box = document.getElementById('toasts'); const t = document.createElement('div');
    t.className = 'st-toast warn'; t.innerHTML = 'A new version of the studio is live. <button class="tl" data-reload>Reload</button>';
    t.querySelector('[data-reload]').onclick = () => location.reload(); box.appendChild(t);
  }
  let lastExact = 0;
  const exactPull = () => { if (Date.now() - lastExact < 10000) return; lastExact = Date.now(); Y.pull(true); };
  Y.init = function () {
    const b = document.getElementById('stSave'); if (b) b.addEventListener('click', () => Y.save(false));
    Y.rev = S.state.cloudRev || 0;
    S.on(info => { if (!info.remote && Y.on && Y.count()) Y.schedule(); });
    exactPull();
    // background refresh reads the CDN copy (free), so other devices' saves show up within about a minute
    setInterval(() => {
      if (document.visibilityState !== 'visible' || document.querySelector('.cr')) return;
      Y.pull(false);
      if (retryAt && Date.now() > retryAt && Y.count() && !Y.busy) { retryAt = 0; autoSave(); }
    }, 20000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') exactPull(); });
    window.addEventListener('focus', exactPull);
    window.addEventListener('online', () => { exactPull(); if (Y.count()) Y.schedule(500); });
    window.addEventListener('beforeunload', e => { if (Y.on && Y.count()) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); Y.save(); } });
  };
})(window.LS);
