/* Luerist Image Studio — editor chrome: routing, viewports, media panel, export, backup */
(function (LS) {
  'use strict';
  const S = LS.store, esc = LS.esc, I = LS.ICON, $ = LS.$;
  let device, scroller, ovPage, ovModal, stage, drawer, modal, lastKey = null, drawerOpen = false, drFilter = 'all';
  const drOpen = new Set();

  /* ---------- persistence of editor preferences ---------- */
  function loadPrefs() { try { const p = JSON.parse(localStorage.getItem('lis-ui') || '{}'); ['mode', 'vp', 'guides'].forEach(k => { if (p[k] != null) LS.ui[k] = p[k]; }); } catch (e) { } }
  function savePrefs() { try { localStorage.setItem('lis-ui', JSON.stringify({ mode: LS.ui.mode, vp: LS.ui.vp, guides: LS.ui.guides })); } catch (e) { } }

  /* ---------- routing ---------- */
  function parseRoute() {
    const h = location.hash.replace(/^#\/?/, '') || 'home';
    const [path, qs] = h.split('?'); const q = {};
    (qs || '').split('&').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); q[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    const parts = path.split('/'); let page = parts[0];
    if (!LS.PAGES[page]) page = 'home';
    return { page, arg: parts[1], q, path: page === 'home' ? 'home' : path, key: h };
  }

  LS.render = function () {
    const r = parseRoute();
    const same = r.key === lastKey;
    const st = scroller.scrollTop;
    LS.timers.forEach(clearInterval); LS.timers = [];
    if (!same) {
      ovModal.innerHTML = '';
      if (r.page === 'product' && r.q.shade) LS.ui.pdpShade[r.arg] = r.q.shade;
      if (!LS.pendingFocus) LS.ui.pdpIndex = 0;
    }
    const page = LS.PAGES[r.page](r.arg, r.q);
    scroller.innerHTML = LS.siteHTML(r, page);
    ovPage.innerHTML = page.overlay ? '<div class="site-ov">' + page.overlay + '</div>' : '';
    if (page.mount) page.mount(scroller);
    scroller.scrollTop = same ? st : 0;
    lastKey = r.key;
    syncChrome(r);
    if (drawerOpen) renderDrawer();
    if (LS.pendingFocus) { const sid = LS.pendingFocus; LS.pendingFocus = null; requestAnimationFrame(() => focusInPage(sid)); }
  };

  /* ---------- jump to a slot ---------- */
  LS.focusSlot = function (sid) {
    const info = LS.slotInfo(sid); const g = info.group;
    if (LS.ui.mode !== 'edit') { LS.ui.mode = 'edit'; savePrefs(); }
    let route = g.routeFor ? g.routeFor(info.key) : g.route;
    if (g.id.indexOf('p.') === 0) { LS.ui.pdpShade[g.product] = g.shade; LS.ui.pdpIndex = info.index; route = '#/product/' + g.product; }
    if (g.id === 'hero') LS.ui.heroIndex = info.index;
    if (g.id === 'skincare') LS.ui.skIndex = info.index;
    LS.pendingFocus = sid;
    if (location.hash !== route) location.hash = route; else LS.render();
    if (window.innerWidth < 900) closeDrawer();
  };
  function focusInPage(sid) {
    const els = LS.$$('[data-slot="' + sid + '"]', scroller).filter(e => !e.classList.contains('mini'));
    const el = els[0]; if (!el) return;
    const gi = el.closest('.g-item'); if (gi) { const gal = el.closest('.gal'); gal._go(+gi.dataset.i, false); }
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800);
  }

  /* ---------- toolbar state ---------- */
  function stats() {
    const slots = LS.allVisibleSlots(); let filled = 0, good = 0, check = 0, pend = 0, fin = 0;
    slots.forEach(s => {
      const im = S.active(s.id); if (!im) return; filled++; LS.check(s.spec, im).level === 'good' ? good++ : check++;
      const f = LS.finalState(im); if (f === 'pending') pend++; else if (f === 'final') fin++;
    });
    return { total: slots.length, filled, good, check, pend, fin, empty: slots.length - filled, slots };
  }
  function syncChrome(r) {
    stage.className = 'st-stage vp-' + LS.ui.vp;
    device.classList.toggle('edit', LS.ui.mode === 'edit');
    device.classList.toggle('preview', LS.ui.mode !== 'edit');
    device.classList.toggle('guides', !!LS.ui.guides);
    LS.$$('#stVp button').forEach(b => b.classList.toggle('on', b.dataset.vp === LS.ui.vp));
    LS.$$('#stMode button').forEach(b => b.classList.toggle('on', b.dataset.mode === LS.ui.mode));
    $('#stGuides').classList.toggle('on', !!LS.ui.guides);
    const sel = $('#stPage'); if (r) { const v = r.page === 'product' ? 'product/' + (r.arg || 'lip-gloss') : r.page; if ([...sel.options].some(o => o.value === v)) sel.value = v; }
    const s = stats();
    $('#stCount').textContent = s.filled + '/' + s.total;
    $('#stProg').style.width = (s.total ? s.filled / s.total * 100 : 0) + '%';
    $('#stCheck').hidden = !s.check; $('#stCheck').textContent = s.check;
    $('#stPend').hidden = !s.pend; $('#stPend').textContent = s.pend; $('#stPend').title = s.pend + ' new image' + (s.pend === 1 ? '' : 's') + ' waiting for ' + LS.FINALIZERS.join(' / ') + ' to mark final';
    if (LS.syncUI) LS.syncUI();
    const ic = S.active('brand#appicon'); const link = document.querySelector('link[rel=icon]'); if (ic && link && link.href !== ic.url) link.href = ic.url;
  }

  /* ---------- media panel (all slots) ---------- */
  function openDrawer() { drawerOpen = true; drawer.classList.add('open'); renderDrawer(); }
  function closeDrawer() { drawerOpen = false; drawer.classList.remove('open'); }
  function renderDrawer() {
    const s = stats();
    const list = drawer.querySelector('.dr-list'); const keepScroll = list ? list.scrollTop : 0;
    const counts = { all: s.total, pend: s.pend, fin: s.fin, empty: s.empty, check: s.check, done: s.good };
    const labels = { all: 'All', pend: 'Needs final', fin: 'Final', empty: 'Empty', check: 'To check', done: 'Perfect' };
    const pass = st => drFilter === 'all' || (drFilter === 'empty' && !st.img) || (drFilter === 'check' && st.img && st.chk.level !== 'good') || (drFilter === 'done' && st.img && st.chk.level === 'good') ||
      (drFilter === 'pend' && LS.finalState(st.img) === 'pending') || (drFilter === 'fin' && LS.finalState(st.img) === 'final');
    let html = '<div class="dr-head"><div><h3>All image slots</h3><p>' + s.filled + ' of ' + s.total + ' filled · ' + s.good + ' perfect · ' + s.check + ' to check' + (s.pend ? ' · <b class="dr-pn">' + s.pend + ' need final</b>' : '') + '</p></div><button class="dr-x" data-dr="close" aria-label="Close">' + I.close + '</button></div>' +
      '<div class="dr-prog"><i style="width:' + (s.total ? s.filled / s.total * 100 : 0) + '%"></i></div>' +
      '<div class="dr-filter">' + Object.keys(labels).filter(f => f === drFilter || (f !== 'fin' && f !== 'pend') || counts[f]).map(f => '<button data-dr="filter" data-f="' + f + '" class="' + (drFilter === f ? 'on ' : '') + (f === 'pend' ? 'fp' : '') + '">' + labels[f] + ' <span>' + counts[f] + '</span></button>').join('') + '</div>' +
      (drFilter === 'pend' ? '<p class="dr-tip">New uploads and crops wait here until ' + esc(LS.FINALIZERS.join(' or ')) + ' resizes + enhances them and taps <b>Mark final</b>. Images that were already in the studio are fine as they are.</p>' : '') +
      (drFilter === 'pend' && !s.pend ? '<p class="dr-empty">' + I.final + ' Nothing waiting — every new image is final.</p>' : '') + '<div class="dr-list">';
    let section = null;
    LS.GROUP_ORDER.forEach(gid => {
      const g = LS.GROUPS[gid]; const sl = LS.groupSlots(g);
      const rows = sl.map(x => { const img = S.active(x.id); return { x, img, chk: img && LS.check(x.spec, img) }; }).filter(pass);
      if (!rows.length) return;
      if (g.section !== section) { section = g.section; html += '<h4 class="dr-sec">' + esc(section) + '</h4>'; }
      const nf = sl.filter(x => S.active(x.id)).length; const sp = g.spec && LS.SPECS[g.spec];
      const open = drFilter !== 'all' || drOpen.has(gid);
      html += '<details class="dr-g" data-gid="' + gid + '"' + (open ? ' open' : '') + '><summary>' + (g.hex ? '<i class="dr-hex" style="--c:' + g.hex + '"></i>' : '') +
        '<span class="dr-gt"><b>' + esc(g.title) + '</b><small>' + (sp ? sp.rec[0] + ' × ' + sp.rec[1] + ' · ' + sp.fit : 'mixed sizes') + '</small></span><span class="dr-gc' + (nf === sl.length ? ' full' : '') + '">' + nf + '/' + sl.length + '</span></summary>' +
        rows.map(({ x, img, chk }) => {
          const n = S.count(x.id); const xs = LS.SPECS[x.spec];
          return '<div class="dr-row" data-slot="' + x.id + '"><div class="dr-th' + (img ? '' : ' empty') + '">' + (img ? '<img src="' + img.url + '" alt="">' : I.img) + '</div>' +
            '<div class="dr-tx"><b>' + (g.fixed ? '' : (x.index + 1) + '. ') + esc(x.label) + '</b>' +
            (img ? '<small class="lv ' + chk.level + '">' + chk.dims + (img.srcId ? ' ✂' : '') + ' · ' + esc(chk.msgs[0] || 'Matches the spec') + '</small>' : '<small class="lv none">Empty · upload ' + xs.rec[0] + ' × ' + xs.rec[1] + '</small>') +
            (n > 1 ? '<small class="opt">' + n + ' options to choose from</small>' : '') +
            (LS.finalState(img) === 'pending' ? '<small class="fs pend">' + I.final + ' Needs final</small>' : LS.finalState(img) === 'final' ? '<small class="fs done">' + I.final + ' Final · ' + esc(img.final.by) + '</small>' : '') + '</div>' +
            '<div class="dr-act">' + (LS.finalState(img) !== 'ok' ? '<button data-dr="final" class="' + (LS.finalState(img) === 'final' ? 'is-final' : 'needs') + '" title="' + (LS.finalState(img) === 'final' ? 'Final — details' : 'Mark final') + '">' + I.final + '</button>' : '') + (img && !img.vector ? '<button data-dr="crop" title="Crop &amp; zoom">' + I.crop + '</button>' : '') + '<button data-dr="up" title="Upload / replace">' + I.up + '</button><button data-dr="go" title="Show on the page">' + I.chevR + '</button></div></div>';
        }).join('') +
        '<div class="dr-gf"><button data-dr="bulk" data-gid="' + gid + '">' + I.up + ' Upload multiple into this set</button>' + (g.fixed ? '' : '<span class="qty"><button data-dr="qty-" data-gid="' + gid + '">−</button><b>' + sl.length + '</b><button data-dr="qty+" data-gid="' + gid + '">+</button></span>') + '</div></details>';
    });
    html += '</div><div class="dr-foot"><button class="pri" data-dr="export">Export final images</button><button data-dr="backup">Backup</button><button data-dr="restore">Restore</button><button class="danger" data-dr="reset">Reset</button></div>';
    drawer.innerHTML = html;
    drawer.querySelector('.dr-list').scrollTop = keepScroll;
  }
  function bindDrawer() {
    drawer.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.dr-g') && drFilter === 'all') { d.open ? drOpen.add(d.dataset.gid) : drOpen.delete(d.dataset.gid); } }, true);
    drawer.addEventListener('click', async e => {
      const b = e.target.closest('[data-dr]'); if (!b) return;
      const a = b.dataset.dr; const row = b.closest('.dr-row'); const sid = row && row.dataset.slot;
      if (a === 'close') closeDrawer();
      else if (a === 'filter') { drFilter = b.dataset.f; renderDrawer(); }
      else if (a === 'up') LS.pick(sid, 'replace');
      else if (a === 'crop') LS.openCropper(sid);
      else if (a === 'final') LS.openFinal(sid);
      else if (a === 'go') LS.focusSlot(sid);
      else if (a === 'bulk') LS.pick(null, 'bulk', b.dataset.gid);
      else if (a === 'qty-' || a === 'qty+') { const gid = b.dataset.gid; drOpen.add(gid); LS.setGroupCount(gid, LS.groupCount(gid) + (a === 'qty+' ? 1 : -1)); S.commit(); }
      else if (a === 'export') openExport();
      else if (a === 'backup') backup();
      else if (a === 'restore') pickRestore();
      else if (a === 'reset') resetAll();
    });
    let hov = null;
    drawer.addEventListener('dragover', e => { const t = e.target.closest('.dr-row,.dr-g'); e.preventDefault(); if (hov && hov !== t) hov.classList.remove('drop-hover'); if (t) t.classList.add('drop-hover'); hov = t; });
    drawer.addEventListener('drop', e => {
      e.preventDefault(); if (hov) hov.classList.remove('drop-hover'); hov = null;
      const row = e.target.closest('.dr-row'); const g = e.target.closest('.dr-g');
      if (!e.dataTransfer.files.length) return;
      if (row) LS.handleFiles(row.dataset.slot, e.dataTransfer.files, 'replace'); else if (g) LS.handleFiles(null, e.dataTransfer.files, 'bulk', g.dataset.gid);
    });
  }

  /* ---------- modals ---------- */
  function showModal(html) { modal.innerHTML = '<div class="md-bg" data-md="close"></div><div class="md">' + html + '</div>'; modal.classList.add('open'); }
  function hideModal() { modal.classList.remove('open'); modal.innerHTML = ''; }
  LS.confirm = function (title, text, ok, danger) {
    return new Promise(res => {
      showModal('<h3>' + esc(title) + '</h3><p>' + text + '</p><div class="md-f"><button data-c="0">Cancel</button><button class="' + (danger ? 'danger' : 'pri') + '" data-c="1">' + esc(ok) + '</button></div>');
      modal.onclick = e => { const b = e.target.closest('[data-c],[data-md]'); if (!b) return; modal.onclick = null; hideModal(); res(b.dataset.c === '1'); };
    });
  };
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  const today = () => new Date().toISOString().slice(0, 10);

  /* ---------- export final images ---------- */
  function exportRows(readyOnly) { return LS.allVisibleSlots().map(s => ({ s, img: S.active(s.id), info: LS.slotInfo(s.id) })).filter(x => x.img && (!readyOnly || LS.finalState(x.img) !== 'pending')); }
  function openExport() {
    const rows = exportRows(); const st = stats();
    if (!rows.length) { LS.toast('Nothing to export yet — upload some images first.'); return; }
    const low = rows.filter(r => LS.check(r.s.spec, r.img).level !== 'good').length;
    const pend = rows.filter(r => LS.finalState(r.img) === 'pending').length;
    showModal('<h3>Export final images</h3><p>' + rows.length + ' of ' + st.total + ' slots have an image. The <b>selected option</b> of each slot is exported, named for drop-in use, e.g.<br><code>products/lip-gloss/lip-gloss-milky-pink-01-main-product-image.webp</code></p>' +
      (low ? '<p class="md-warn">' + low + ' image' + (low > 1 ? 's are' : ' is') + ' below the spec or a different ratio — check "To check" in All images.</p>' : '') +
      (pend ? '<label class="md-ck"><input type="checkbox" id="exReady" checked> Skip the ' + pend + ' new image' + (pend > 1 ? 's' : '') + ' not marked final yet (export only final + already-approved images)</label>' : '') +
      '<label class="md-ck"><input type="checkbox" id="exWebp" checked> Convert photos to WebP (quality 82) — logo, app icon and QR stay PNG / SVG</label>' +
      '<label class="md-ck"><input type="checkbox" id="exCsv" checked> Include manifest.csv (slot, file, size, status)</label>' +
      '<div class="md-prog" hidden><i></i><span></span></div>' +
      '<div class="md-f"><button data-x="cancel">Cancel</button><button class="pri" data-x="go">Download ZIP</button></div>');
    modal.onclick = async e => {
      const b = e.target.closest('[data-x],[data-md]'); if (!b) return;
      if (b.dataset.md || b.dataset.x === 'cancel') { modal.onclick = null; hideModal(); return; }
      b.disabled = true;
      const ready = $('#exReady') && $('#exReady').checked;
      try { await doExport(ready ? exportRows(true) : rows, $('#exWebp').checked, $('#exCsv').checked); modal.onclick = null; hideModal(); LS.toast('Export ready — check your downloads', 'good'); }
      catch (err) { console.error(err); LS.toast('Export failed: ' + esc(err.message), 'bad'); b.disabled = false; }
    };
  }
  function toWebp(img) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
          c.getContext('2d').drawImage(im, 0, 0);
          c.toBlob(b => res(b && b.type === 'image/webp' ? b : null), 'image/webp', 0.82);
        } catch (e) { res(null); }
      };
      im.onerror = () => res(null); im.src = img.url;
    });
  }
  async function doExport(rows, webp, csv) {
    const prog = modal.querySelector('.md-prog'); prog.hidden = false;
    const bar = prog.querySelector('i'), txt = prog.querySelector('span');
    const files = []; const lines = [['section', 'set', 'slot', 'file', 'width', 'height', 'status', 'upload_size', 'final', 'final_by', 'final_at', 'notes']];
    const keep = ['logo', 'appicon', 'qr'];
    for (let i = 0; i < rows.length; i++) {
      const { s, img, info } = rows[i];
      let blob = await S.blobOf(img), ext = LS.extOf(img);
      if (webp && !keep.includes(s.spec) && !['webp', 'svg', 'gif'].includes(ext)) { const w = await toWebp(img); if (w) { blob = w; ext = 'webp'; } }
      const name = info.file + '.' + ext;
      files.push({ name, data: blob });
      const chk = LS.check(s.spec, img); const sp = LS.SPECS[s.spec];
      const orig = img.srcId && S.images.get(img.srcId);
      const fs = LS.finalState(img);
      lines.push([info.group.section, info.group.title, s.label, name, img.w, img.h, chk.level, sp.rec[0] + 'x' + sp.rec[1],
        fs === 'final' ? 'final' : fs === 'pending' ? 'needs final' : 'approved earlier', fs === 'final' ? img.final.by : '', fs === 'final' ? (img.final.at || '') : '', (orig ? 'cropped from ' + orig.w + 'x' + orig.h + ' ' + orig.name + (chk.msgs.length ? ' | ' : '') : '') + chk.msgs.join(' | ')]);
      bar.style.width = ((i + 1) / rows.length * 80) + '%'; txt.textContent = 'Preparing ' + (i + 1) + ' / ' + rows.length;
    }
    if (csv) files.push({ name: 'manifest.csv', data: lines.map(l => l.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n') });
    txt.textContent = 'Building ZIP…';
    const zip = await LS.zip.build(files, (k, n) => { bar.style.width = (80 + k / n * 20) + '%'; });
    download(zip, 'luerist-images-' + today() + '.zip');
  }

  /* ---------- backup / restore / reset ---------- */
  async function backup() {
    const imgs = Array.from(S.usedImageIds()).map(id => S.images.get(id)).filter(Boolean);
    if (!imgs.length) { LS.toast('Nothing to back up yet.'); return; }
    LS.toast('Building backup…');
    const meta = { app: 'luerist-image-studio', version: 1, created: new Date().toISOString(), state: S.state, images: imgs.map(r => ({ id: r.id, name: r.name, type: r.type, file: 'images/' + r.id + '.' + LS.extOf(r), srcId: r.srcId || null, crop: r.crop || null, nf: !!r.nf, final: r.final || null, fv: r.fv || 0 })) };
    const files = [{ name: 'studio.json', data: JSON.stringify(meta) }];
    for (const r of imgs) files.push({ name: 'images/' + r.id + '.' + LS.extOf(r), data: await S.blobOf(r) });
    download(await LS.zip.build(files), 'luerist-studio-backup-' + today() + '.zip');
  }
  function pickRestore() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.zip,application/zip';
    inp.onchange = () => { if (inp.files[0]) restore(inp.files[0]); }; inp.click();
  }
  async function restore(file) {
    try {
      const entries = await LS.zip.read(await file.arrayBuffer());
      const j = entries.find(e => e.name === 'studio.json');
      if (!j) throw new Error('This zip is not a Luerist Image Studio backup');
      const meta = JSON.parse(new TextDecoder().decode(j.data));
      const ok = await LS.confirm('Restore this backup?', 'It has <b>' + meta.images.length + '</b> images (saved ' + esc(String(meta.created).slice(0, 10)) + '). Everything currently in the studio will be replaced.', 'Replace and restore', true);
      if (!ok) return;
      await S.clearAll();
      for (const im of meta.images) {
        const e = entries.find(x => x.name === im.file); if (!e) continue;
        await S.addBlob(new Blob([e.data], { type: im.type }), im.name, im.id, { srcId: im.srcId, crop: im.crop, nf: im.nf, final: im.final, fv: im.fv });
      }
      S.loadState(meta.state); S.commit();
      LS.toast('Backup restored — ' + S.images.size + ' images.' + (LS.sync && LS.sync.on ? ' Click <b>Save</b> to share them with the team.' : ''), 'good', 6000);
    } catch (err) { LS.toast(esc(err.message), 'bad'); }
  }
  async function resetAll() {
    if (LS.sync && LS.sync.on) {
      const n = LS.sync.count();
      const ok = await LS.confirm('Reload the team images?', (n ? 'This throws away <b>' + n + ' unsaved change' + (n === 1 ? '' : 's') + '</b> on this device and ' : 'This ') + 'reloads exactly what the team has saved. Nothing saved for the team is deleted.', 'Discard and reload', !!n);
      if (!ok) return;
      await S.clearAll(); LS.sync.rev = 0; S.commit(); await LS.sync.pull(true); LS.toast('Showing the team\'s saved images');
      return;
    }
    const ok = await LS.confirm('Remove every image?', 'This clears all uploaded images and alternatives from this browser. It cannot be undone — export a backup first if you might need them.', 'Remove everything', true);
    if (!ok) return;
    await S.clearAll(); S.commit(); LS.toast('Studio cleared');
  }

  /* ---------- init ---------- */
  async function init() {
    loadPrefs();
    device = $('#device'); scroller = $('#scroller'); ovPage = $('#ovPage'); ovModal = $('#ovModal');
    stage = $('#stStage'); drawer = $('#drawer'); modal = $('#modal');
    const sel = $('#stPage');
    sel.innerHTML = LS.PAGE_LIST.map(p => '<option value="' + p[0] + '">' + esc(p[1]) + '</option>').join('');
    sel.addEventListener('change', () => { location.hash = '#/' + sel.value; });
    LS.$$('#stVp button').forEach(b => b.addEventListener('click', () => { LS.ui.vp = b.dataset.vp; savePrefs(); LS.render(); }));
    LS.$$('#stMode button').forEach(b => b.addEventListener('click', () => { LS.ui.mode = b.dataset.mode; savePrefs(); LS.render(); }));
    $('#stGuides').addEventListener('click', () => { LS.ui.guides = !LS.ui.guides; savePrefs(); syncChrome(); });
    $('#stMedia').addEventListener('click', e => {
      if (e.target.closest('#stPend')) { drFilter = 'pend'; openDrawer(); return; }
      drawerOpen ? closeDrawer() : openDrawer();
    });
    $('#stExport').addEventListener('click', openExport);
    bindDrawer();
    LS.initDevice(device); LS.initFileInput();
    window.addEventListener('dragover', e => e.preventDefault());
    window.addEventListener('drop', e => e.preventDefault());
    const bar = $('#stBar');
    const setTb = () => document.documentElement.style.setProperty('--tb', bar.offsetHeight + 'px');
    if (window.ResizeObserver) new ResizeObserver(setTb).observe(bar); setTb();
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(LS.render, 180); });
    document.addEventListener('keydown', e => {
      if (e.target.closest('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.cr')) return;
      if (e.key === 'p' || e.key === 'P') { LS.ui.mode = LS.ui.mode === 'edit' ? 'preview' : 'edit'; savePrefs(); LS.render(); }
    });

    await S.init();
    S.on(() => LS.render());
    window.addEventListener('hashchange', LS.render);
    LS.render();
    if (LS.sync) LS.sync.init();
    document.body.classList.add('ready');
    if (!S.persistent) LS.toast('This browser blocks local storage — images will be lost on refresh. Use <b>Backup</b> to keep your work.', 'warn', 10000);
    else if (!S.images.size) LS.toast('<b>Edit mode:</b> click any dashed box or drop images on it. Switch to <b>Preview</b> to see it exactly like the live site.', '', 8000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window.LS);
