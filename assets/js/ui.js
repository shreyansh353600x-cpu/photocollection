/* Luerist Image Studio — shared UI: icons, slots, edit bars, uploads, actions, lightbox */
(function (LS) {
  'use strict';
  const S = LS.store;
  LS.ui = Object.assign({ mode: 'edit', vp: 'desktop', guides: false, heroIndex: 0, pdpShade: {}, pdpIndex: 0, cardShade: {}, skIndex: 0, mb: {}, bag: 0 }, LS.ui || {});
  LS.timers = [];
  LS.$ = (s, r) => (r || document).querySelector(s);
  LS.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = LS.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  LS.inr = n => '₹' + Number(n).toLocaleString('en-IN');

  const sv = (p, w) => '<svg viewBox="0 0 24 24" width="' + (w || 16) + '" height="' + (w || 16) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  LS.ICON = {
    up: sv('<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>'),
    trash: sv('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
    chevL: sv('<path d="M15 18l-6-6 6-6"/>', 20), chevR: sv('<path d="M9 18l6-6-6-6"/>', 20),
    heart: sv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', 18),
    bag: sv('<path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', 20),
    search: sv('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', 20),
    menu: sv('<path d="M4 7h16M4 12h16M4 17h16"/>', 22), close: sv('<path d="M6 6l12 12M18 6L6 18"/>', 20),
    img: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>', 26),
    insta: sv('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>', 18),
    zoom: sv('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/>', 18),
    crop: sv('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>'),
    rotL: sv('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/>'), rotR: sv('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>'),
    flip: sv('<path d="M12 3v18"/><path d="M8 7l-5 5 5 5V7zM16 7l5 5-5 5V7z"/>'),
    final: sv('<path d="M12 2.5l2.6 2 3.2-.3 1 3.1 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1 3.1-3.2-.3-2.6 2-2.6-2-3.2.3-1-3.1-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1-3.1 3.2.3z"/><path d="M8.5 12l2.4 2.4 4.6-4.8"/>'),
    check: sv('<path d="M5 12l5 5 9-10"/>', 14), star: sv('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>', 14),
    truck: sv('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>', 18),
    leaf: sv('<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15"/><path d="M5 19l7-7"/>', 18),
    shield: sv('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>', 18)
  };
  const I = LS.ICON;

  /* ---------- slot markup ---------- */
  LS.slotHTML = function (sid, o) {
    o = o || {};
    const info = LS.slotInfo(sid); if (!info) return '';
    const sp = LS.SPECS[info.spec];
    const img = S.active(sid); const edit = LS.ui.mode === 'edit';
    const fit = o.fit || sp.fit; const pos = o.pos || sp.pos || '50% 50%';
    const cls = ['slot', 'fit-' + fit, img ? 'has-img' : 'is-empty', o.mini ? 'mini' : '', o.cls || ''].join(' ');
    let inner;
    if (img) inner = '<img src="' + img.url + '" alt="' + esc(o.alt || info.label) + '" draggable="false" decoding="async" style="object-position:' + pos + '">';
    else if (o.mini) inner = '<span class="ph-mini"' + (o.phColor ? ' style="--phc:' + o.phColor + '"' : '') + '>' + esc(o.phText || '') + '</span>';
    else inner = '<div class="slot-ph"' + (o.phColor ? ' style="--phc:' + o.phColor + '"' : '') + '><span class="ph-ico">' + I.img + '</span><b>' + esc(o.label || info.label) + '</b>' +
      (edit ? '<small>' + sp.rec[0] + ' × ' + sp.rec[1] + (sp.longEdge ? ' long edge' : '') + '</small><em>Click or drop image</em>' : '') + '</div>';
    let tools = '';
    if (edit) {
      const chk = img && LS.check(info.spec, img);
      if (o.mini) tools = chk ? '<i class="dot ' + chk.level + '" title="' + esc(chk.dims + (chk.msgs.length ? ' — ' + chk.msgs.join(' · ') : ' — matches spec')) + '"></i>' +
        (LS.finalState(img) === 'pending' ? '<i class="pdot" title="Needs final"></i>' : LS.finalState(img) === 'final' ? '<i class="pdot done" title="Final"></i>' : '') : '';
      else {
        const n = S.count(sid), st = S.slot(sid);
        const isProduct = info.group.id.indexOf('p.') === 0;
        const fs = img ? LS.finalState(img) : 'ok';
        const finChip = fs === 'pending' ? '<span class="fin pend" data-act="final" title="New image — waiting for ' + esc(LS.FINALIZERS.join(' / ')) + ' to resize &amp; enhance it and mark it final">' + I.final + ' Needs final</span>'
          : fs === 'final' ? '<span class="fin done" data-act="final" title="' + esc('Final — resized & quality enhanced · ' + img.final.by + (img.final.at ? ' · ' + new Date(img.final.at).toLocaleString() : '')) + '">' + I.final + ' Final · ' + esc(img.final.by) + '</span>' : '';
        tools = '<div class="slot-tools"><span class="tl-l">' +
          (chk ? '<span class="badge ' + chk.level + (LS.sync && LS.sync.on && LS.sync.isDirty(sid) ? ' uns' : '') + '" title="' + esc((chk.msgs.join('\n') || 'Matches the spec') + (LS.sync && LS.sync.on && LS.sync.isDirty(sid) ? '\nNot saved for the team yet' : '')) + '">' + (chk.level === 'good' ? I.check : '!') + ' ' + chk.dims + (img.srcId ? ' ✂' : '') + '</span>' : '') + finChip + '</span>' +
          '<span class="tb">' +
          (n > 1 ? '<button data-act="cand-prev" title="Previous option">' + I.chevL + '</button><span class="cn">' + (st.a + 1) + '/' + n + '</span><button data-act="cand-next" title="Next option">' + I.chevR + '</button>' : '') +
          '<button data-act="upload" title="' + (img ? 'Replace this image' : 'Upload image') + '">' + I.up + '</button>' +
          (fs !== 'ok' ? '<button data-act="final" class="' + (fs === 'final' ? 'is-final' : '') + '" title="' + (fs === 'final' ? 'Final — open to see who marked it, or remove the mark' : 'Mark final (resized + quality enhanced)') + '">' + I.final + '</button>' : '') +
          (img && !img.vector ? '<button data-act="adjust" title="Crop, zoom &amp; straighten">' + I.crop + '</button>' : '') +
          (img ? '<button data-act="add" title="Add an alternative option to compare">' + I.plus + '</button>' : '') +
          (img && isProduct ? '<button data-act="all-shades" title="Use this image in the same slot for every shade">' + I.copy + '</button>' : '') +
          (img ? '<button data-act="remove" title="Remove this image">' + I.trash + '</button>' : '') +
          '</span></div>';
      }
    }
    const guide = sp.guide && !o.mini ? ' data-guide="' + sp.guide + '"' : '';
    return '<div class="' + cls + '" data-slot="' + sid + '"' + guide + '>' + inner + tools + '</div>';
  };

  /* ---------- edit bar (only in edit mode) ---------- */
  LS.ebar = function (gid, o) {
    o = o || {};
    if (LS.ui.mode !== 'edit') return '';
    const g = LS.GROUPS[gid]; const sp = g.spec && LS.SPECS[g.spec];
    const slots = LS.groupSlots(g); const n = slots.length; const filled = slots.filter(s => S.active(s.id)).length;
    const bad = slots.filter(s => { const im = S.active(s.id); return im && LS.check(s.spec, im).level !== 'good'; }).length;
    const pend = slots.filter(s => LS.finalState(S.active(s.id)) === 'pending').length;
    return '<div class="ebar' + (o.cls ? ' ' + o.cls : '') + '" data-group="' + gid + '">' +
      '<div class="eb-l"><b>' + esc(o.title || g.title) + '</b>' +
      (sp ? '<span>Upload <strong>' + sp.rec[0] + ' × ' + sp.rec[1] + '</strong> · ' + (sp.ratios ? LS.ratioText(sp.ratios[0] * 1000, 1000) : 'any ratio') + ' · ' + sp.fit + ' · ' + esc(sp.display) + '</span><i>' + esc(sp.tip) + '</i>' : '<span>Each asset has its own size — see the cards below</span>') +
      '</div><div class="eb-r"><span class="eb-fill">' + filled + '/' + n + ' filled' + (bad ? ' · <em>' + bad + ' to check</em>' : '') + (pend ? ' · <em class="ep">' + pend + ' need final</em>' : '') + '</span>' +
      (g.fixed ? '' : '<span class="qty" title="Number of images in this set"><button data-act="qty-" aria-label="Fewer slots">−</button><b>' + n + '</b><button data-act="qty+" aria-label="More slots"' + (n >= g.max ? ' disabled' : '') + '>+</button></span>') +
      '<button class="eb-btn" data-act="bulk">' + I.up + ' Upload multiple</button></div></div>';
  };

  /* ---------- toast ---------- */
  LS.toast = function (msg, kind, ms) {
    const box = document.getElementById('toasts'); if (!box) return;
    const t = document.createElement('div'); t.className = 'st-toast ' + (kind || '');
    t.innerHTML = msg; box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    t.addEventListener('click', e => { const b = e.target.closest('[data-crop]'); if (b) LS.openCropper(b.dataset.crop); t.remove(); });
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms || (kind === 'warn' ? 6000 : 2600));
  };

  /* ---------- file picking + uploading ---------- */
  let pending = null;
  LS.pick = function (sid, mode, gid) {
    pending = { sid, mode, gid };
    const inp = document.getElementById('fileIn'); inp.value = '';
    inp.multiple = mode !== 'replace-one'; inp.click();
  };
  LS.initFileInput = function () {
    const inp = document.getElementById('fileIn');
    inp.addEventListener('change', () => { if (pending && inp.files.length) LS.handleFiles(pending.sid, Array.from(inp.files), pending.mode, pending.gid); pending = null; });
  };
  const isImage = f => /^image\//.test(f.type) || /\.(svg|webp|avif|png|jpe?g|gif)$/i.test(f.name);

  LS.handleFiles = async function (sid, files, mode, gid) {
    files = Array.from(files).filter(isImage);
    if (!files.length) { LS.toast('Please choose image files (JPG, PNG, WebP or SVG).', 'bad'); return; }
    const targets = [];
    if (mode === 'add') files.forEach(() => targets.push({ sid, mode: 'add' }));
    else if (mode === 'bulk' || files.length > 1) {
      const g = gid ? LS.GROUPS[gid] : LS.slotInfo(sid).group;
      let slots = LS.groupSlots(g);
      let start = mode === 'bulk' ? slots.findIndex(s => !S.active(s.id)) : slots.findIndex(s => s.id === sid);
      if (start < 0) start = slots.length;
      const need = start + files.length;
      if (!g.fixed && need > slots.length) { LS.setGroupCount(g.id, need); slots = LS.groupSlots(g); }
      if (start >= slots.length) start = slots.length - 1;
      files.forEach((f, i) => { const s = slots[start + i]; targets.push(s ? { sid: s.id, mode: 'replace' } : { sid: slots[slots.length - 1].id, mode: 'add' }); });
      if (need > slots.length) LS.toast(esc(g.title) + ': maximum ' + slots.length + ' slots — the extra files were added as alternative options on the last slot.', 'warn');
    } else targets.push({ sid, mode: 'replace' });

    let ok = 0; const warns = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const rec = await S.addBlob(files[i], files[i].name, null, { nf: true });
        const t = targets[i];
        if (t.mode === 'add') S.assign(t.sid, rec.id, 'add'); else await S.replace(t.sid, rec.id);
        ok++;
        const info = LS.slotInfo(t.sid); const c = LS.check(info.spec, rec);
        if (c.level !== 'good') warns.push('<b>' + esc(info.label) + '</b> ' + c.dims + ' — ' + esc(c.msgs[0]) + (rec.vector ? '' : ' <button class="tl" data-crop="' + t.sid + '">' + I.crop + ' Crop / zoom</button>'));
      } catch (err) { LS.toast(esc(err.message), 'bad'); }
    }
    S.commit({ slots: targets.map(t => t.sid) });
    if (ok) LS.toast(ok === 1 ? 'Image added' : ok + ' images added', 'good');
    if (warns.length) LS.toast(warns.slice(0, 3).join('<br>') + (warns.length > 3 ? '<br>+' + (warns.length - 3) + ' more — see All images' : ''), 'warn');
  };

  /* ---------- actions (event delegation inside the device) ---------- */
  const slotOf = el => { const s = el.closest('[data-slot]'); return s && s.dataset.slot; };
  const groupOf = el => { const g = el.closest('[data-group]'); return el.dataset.group || (g && g.dataset.group); };
  LS.actions = {
    upload: el => LS.pick(slotOf(el), 'replace'),
    adjust: el => LS.openCropper(slotOf(el)),
    final: el => LS.openFinal(slotOf(el)),
    add: el => LS.pick(slotOf(el), 'add'),
    'cand-prev': el => { S.cycle(slotOf(el), -1); S.commit(); },
    'cand-next': el => { S.cycle(slotOf(el), 1); S.commit(); },
    remove: async el => { await S.removeActive(slotOf(el)); S.commit(); LS.toast('Image removed'); },
    'all-shades': el => {
      const sid = slotOf(el); const info = LS.slotInfo(sid); const img = S.active(sid); if (!img) return;
      const g = info.group; const p = LS.product(g.product); let n = 0;
      p.shades.forEach(sh => {
        const gid2 = 'p.' + p.id + '.' + sh.id; if (gid2 === g.id) return;
        const g2 = LS.GROUPS[gid2];
        if (LS.groupCount(g2) <= info.index) LS.setGroupCount(gid2, info.index + 1);
        const target = gid2 + '#' + info.index; const st = S.slot(target);
        if (st && st.c[st.a] === img.id) return;
        if (st && st.c.includes(img.id)) S.setActive(target, st.c.indexOf(img.id)); else S.assign(target, img.id, 'add');
        n++;
      });
      S.commit(); LS.toast('Used for "' + esc(info.label) + '" in ' + n + ' other ' + (p.shadeWord === 'Variant' ? 'variant' : 'shade') + (n === 1 ? '' : 's') + ' (added as the active option — older images are kept as alternatives).', 'good', 5000);
    },
    'qty-': el => { const gid = groupOf(el); LS.setGroupCount(gid, LS.groupCount(gid) - 1); S.commit(); },
    'qty+': el => {
      const gid = groupOf(el); const g = LS.GROUPS[gid];
      if (LS.groupCount(g) >= g.max) { LS.toast('Maximum ' + g.max + ' images for this set'); return; }
      LS.setGroupCount(gid, LS.groupCount(gid) + 1); S.commit();
    },
    bulk: el => { const gid = groupOf(el); LS.pick(null, 'bulk', gid); },
    bag: () => { LS.ui.bag++; LS.$$('.cart-n').forEach(b => { b.textContent = LS.ui.bag; b.hidden = false; }); LS.toast('Added to bag <span style="opacity:.6">(preview)</span>'); },
    'card-shade': el => { LS.ui.cardShade[el.dataset.ck] = +el.dataset.i; LS.render(); },
    shade: el => { LS.ui.pdpShade[el.dataset.pid] = el.dataset.sid; LS.ui.pdpIndex = 0; LS.render(); },
    menu: () => LS.openMenu(),
    'menu-close': () => { document.getElementById('ovModal').innerHTML = ''; },
    noop: () => { }
  };

  LS.initDevice = function (device) {
    device.addEventListener('click', e => {
      if (LS.suppressClick) { e.preventDefault(); e.stopPropagation(); LS.suppressClick = false; }
    }, true);
    device.addEventListener('click', e => {
      const actEl = e.target.closest('[data-act]');
      if (actEl && device.contains(actEl)) {
        const fn = LS.actions[actEl.dataset.act];
        if (fn) { e.preventDefault(); e.stopPropagation(); if (!actEl.disabled) fn(actEl, e); return; }
      }
      const slot = e.target.closest('.slot');
      if (slot && LS.ui.mode === 'edit' && slot.classList.contains('is-empty') && !slot.classList.contains('mini')) {
        e.preventDefault(); e.stopPropagation(); LS.pick(slot.dataset.slot, 'replace'); return;
      }
      const a = e.target.closest('a[href^="#/"]');
      if (a) setTimeout(() => { const m = document.getElementById('ovModal'); if (m.querySelector('.mdr')) m.innerHTML = ''; }, 0);
    });
    // drag & drop files onto any slot / edit bar
    let hoverEl = null;
    const dropTarget = e => {
      if (LS.ui.mode !== 'edit') return null;
      const s = e.target.closest('.slot:not(.mini)'); if (s) return s;
      const g = e.target.closest('.ebar'); if (g) return g;
      const th = e.target.closest('.g-th'); if (th) return th;
      return null;
    };
    device.addEventListener('dragover', e => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      const t = dropTarget(e); e.preventDefault();
      if (hoverEl && hoverEl !== t) hoverEl.classList.remove('drop-hover');
      if (t) { t.classList.add('drop-hover'); e.dataTransfer.dropEffect = 'copy'; } else e.dataTransfer.dropEffect = 'none';
      hoverEl = t;
    });
    device.addEventListener('dragleave', e => { if (hoverEl && !hoverEl.contains(e.relatedTarget)) { hoverEl.classList.remove('drop-hover'); hoverEl = null; } });
    device.addEventListener('drop', e => {
      const t = dropTarget(e); e.preventDefault();
      if (hoverEl) hoverEl.classList.remove('drop-hover'); hoverEl = null;
      if (!t || !e.dataTransfer.files.length) return;
      if (t.classList.contains('ebar')) LS.handleFiles(null, e.dataTransfer.files, 'bulk', t.dataset.group);
      else if (t.classList.contains('g-th')) { const sl = t.querySelector('[data-slot]'); if (sl) LS.handleFiles(sl.dataset.slot, e.dataTransfer.files, 'replace'); }
      else LS.handleFiles(t.dataset.slot, e.dataTransfer.files, 'replace');
    });
  };

  /* ---------- lightbox (Flipkart / Amazon style) ---------- */
  LS.openLightbox = function (slotIds, start, opts) {
    opts = opts || {};
    const list = slotIds.map(id => ({ id, img: S.active(id), info: LS.slotInfo(id) })).filter(x => x.img);
    if (!list.length) return;
    const m = document.getElementById('ovModal');
    m.innerHTML = '<div class="lb" role="dialog" aria-modal="true" aria-label="Image viewer">' +
      '<div class="lb-top"><span class="lb-cnt"></span><span class="lb-ttl">' + esc(opts.title || '') + '</span><button class="lb-x" data-lb="close" aria-label="Close">' + I.close + '</button></div>' +
      '<div class="lb-stage"><div class="lb-track">' + list.map(x => '<div class="lb-item"><div class="lb-frame' + (opts.any ? ' any' : '') + '"><img src="' + x.img.url + '" alt="" draggable="false"></div></div>').join('') + '</div>' +
      '<button class="lb-nav prev" data-lb="prev" aria-label="Previous">' + I.chevL + '</button><button class="lb-nav next" data-lb="next" aria-label="Next">' + I.chevR + '</button>' +
      '<span class="lb-hint">' + I.zoom + ' Click image to zoom</span></div>' +
      '<div class="lb-thumbs">' + list.map((x, i) => '<button data-lb="go" data-i="' + i + '"><img src="' + x.img.url + '" alt="" draggable="false"></button>').join('') + '</div></div>';
    const lb = m.firstChild, track = lb.querySelector('.lb-track'), items = Array.from(track.children), thumbs = Array.from(lb.querySelectorAll('.lb-thumbs button'));
    let idx = Math.max(0, Math.min(start || 0, list.length - 1));
    const set = i => { idx = i; lb.querySelector('.lb-cnt').textContent = (i + 1) + ' / ' + list.length; thumbs.forEach((t, k) => t.classList.toggle('on', k === i)); if (thumbs[i]) thumbs[i].scrollIntoView({ block: 'nearest', inline: 'center' }); };
    const unzoom = () => { lb.querySelectorAll('.lb-frame.zoomed').forEach(f => f.classList.remove('zoomed')); track.classList.remove('locked'); };
    const go = (i, smooth) => { i = (i + list.length) % list.length; unzoom(); track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' }); set(i); };
    track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== idx && i >= 0 && i < list.length) set(i); }, { passive: true });
    const close = () => { document.removeEventListener('keydown', key); m.innerHTML = ''; };
    const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(idx + 1, true); else if (e.key === 'ArrowLeft') go(idx - 1, true); };
    document.addEventListener('keydown', key);
    lb.addEventListener('click', e => {
      const b = e.target.closest('[data-lb]');
      if (b) { const a = b.dataset.lb; if (a === 'close') close(); else if (a === 'prev') go(idx - 1, true); else if (a === 'next') go(idx + 1, true); else if (a === 'go') go(+b.dataset.i, true); return; }
      const fr = e.target.closest('.lb-frame');
      if (fr && e.target.tagName === 'IMG') {
        const z = !fr.classList.contains('zoomed'); unzoom();
        if (z) { fr.classList.add('zoomed'); track.classList.add('locked'); origin(fr, e.clientX, e.clientY); }
      } else if (!fr && e.target.closest('.lb-item')) close();
    });
    const origin = (fr, x, y) => { const r = fr.getBoundingClientRect(); const img = fr.querySelector('img'); img.style.transformOrigin = ((x - r.left) / r.width * 100) + '% ' + ((y - r.top) / r.height * 100) + '%'; };
    lb.addEventListener('pointermove', e => { const fr = e.target.closest('.lb-frame.zoomed'); if (fr) origin(fr, e.clientX, e.clientY); });
    requestAnimationFrame(() => go(idx, false));
  };

  /* ---------- mobile site menu ---------- */
  LS.openMenu = function () {
    const m = document.getElementById('ovModal');
    m.innerHTML = '<div class="mdr"><div class="mdr-bg" data-act="menu-close"></div><nav class="mdr-panel"><div class="mdr-h">' + LS.logoHTML() + '<button class="ic" data-act="menu-close" aria-label="Close menu">' + I.close + '</button></div>' +
      LS.NAV.map(n => '<a href="' + n[1] + '">' + n[0] + '</a>').join('') + '<a href="#/cart">Bag</a><a href="#/brand">Brand assets</a></nav></div>';
  };
})(window.LS);
