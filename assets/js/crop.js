/* Luerist Image Studio — crop / zoom / straighten editor.
   Non-destructive: the original stays stored; "Apply" saves a cropped copy at the spec upload size
   (never upscaled) and the slot uses that copy. Re-open Adjust any time to change it. */
(function (LS) {
  'use strict';
  const S = LS.store, esc = LS.esc, I = LS.ICON;
  const near = (a, b) => Math.abs(a - b) / b < 0.02;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MAXZ = 6;

  function loadImg(url) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Could not open this image')); im.src = url; });
  }
  function ratioLabel(r) { return LS.ratioText(r * 1000, 1000); }

  function ratioOptions(sp) {
    const out = [];
    if (sp.ratios) sp.ratios.forEach((r, i) => out.push({ key: 'r' + i, r, label: ratioLabel(r) + (i === 0 ? ' · spec' : ' · also OK') }));
    else { out.push({ key: 'r1', r: 1, label: '1:1' }); out.push({ key: 'r45', r: 0.8, label: '4:5' }); }
    out.push({ key: 'orig', r: null, label: 'Original ratio' });
    return out;
  }

  // the rendering model: zoom is relative to "fill the frame"; cx/cy is the image point (0–1, after 90° turns) at the frame centre
  function dims(img, p) { const t = p.rot90 % 2 === 1; return { iw: t ? img.naturalHeight : img.naturalWidth, ih: t ? img.naturalWidth : img.naturalHeight }; }
  function scaleFor(img, p, W, H) { const { iw, ih } = dims(img, p); return Math.max(W / iw, H / ih) * p.zoom; }
  function minZoom(img, p, r) { const { iw, ih } = dims(img, p); const W = r, H = 1; return Math.min(W / iw, H / ih) / Math.max(W / iw, H / ih); }
  function render(ctx, W, H, img, p) {
    const { iw, ih } = dims(img, p); const s = scaleFor(img, p, W, H);
    ctx.save(); ctx.clearRect(0, 0, W, H);
    if (p.bg !== 'transparent') { ctx.fillStyle = p.bg; ctx.fillRect(0, 0, W, H); }
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.rotate(p.fine * Math.PI / 180);
    ctx.translate(-(p.cx - 0.5) * iw, -(p.cy - 0.5) * ih);
    ctx.rotate(p.rot90 * Math.PI / 2); if (p.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();
  }
  function clampCenter(img, p, W, H) {
    const { iw, ih } = dims(img, p); const s = scaleFor(img, p, W, H);
    const a = Math.abs(p.fine * Math.PI / 180), cos = Math.cos(a), sin = Math.sin(a);
    const hx = (W * cos + H * sin) / (2 * s), hy = (W * sin + H * cos) / (2 * s);
    const lim = (c, h, size) => { const px = c * size; const lo = Math.min(h, size - h), hi = Math.max(h, size - h); return clamp(px, lo, hi) / size; };
    p.cx = lim(p.cx, hx, iw); p.cy = lim(p.cy, hy, ih);
  }

  LS.openCropper = async function (sid) {
    const info = LS.slotInfo(sid); const cur = S.active(sid);
    if (!info || !cur) return;
    if (cur.vector || LS.extOf(cur) === 'svg') { LS.toast('SVG files are vector — adjust them in your design tool.'); return; }
    const src = (cur.srcId && S.images.get(cur.srcId)) || cur;
    const sp = LS.SPECS[info.spec];
    let img;
    try { img = await loadImg(src.url); } catch (e) { LS.toast(esc(e.message), 'bad'); return; }

    const opts = ratioOptions(sp);
    const defBg = info.spec === 'logo' ? 'transparent' : info.spec === 'qr' ? '#ffffff' : '#F7F3EE';
    const p = {};
    const ratio = () => { const o = opts.find(x => x.key === p.ratioKey) || opts[0]; if (o.r) return o.r; const d = dims(img, p); return d.iw / d.ih; };
    function defaults() {
      Object.assign(p, { ratioKey: opts[0].key, zoom: 1, cx: 0.5, cy: 0.5, rot90: 0, fine: 0, flip: false, bg: defBg });
      // contain frames (product, logo, QR) start with the whole image visible; cover frames start filled
      if (sp.fit === 'contain' && !near(src.w / src.h, ratio())) p.zoom = minZoom(img, p, ratio());
    }
    defaults();
    if (cur.srcId && cur.crop) Object.assign(p, cur.crop);
    if (!opts.some(o => o.key === p.ratioKey)) p.ratioKey = opts[0].key;

    const root = document.createElement('div');
    root.className = 'cr'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    const bgs = [['#F7F3EE', 'Beige'], ['#ffffff', 'White'], ['#000000', 'Black'], ['transparent', 'Transparent']];
    root.innerHTML =
      '<div class="cr-top"><div class="cr-tt"><b>Crop &amp; zoom</b><span>' + esc(info.group.title) + ' · ' + esc(info.label) + '</span></div><button class="cr-x" data-c="cancel" aria-label="Close">' + I.close + '</button></div>' +
      '<div class="cr-body"><div class="cr-stage"><div class="cr-frame"><canvas></canvas><div class="cr-guide"></div><div class="cr-grid"></div></div>' +
      '<div class="cr-hint">Drag to move · scroll or pinch to zoom · arrow keys to nudge</div></div>' +
      '<aside class="cr-panel">' +
      '<section><h5>Frame</h5><p class="cr-spec">' + esc(sp.name) + ' · upload ' + sp.rec[0] + ' × ' + sp.rec[1] + ' · ' + sp.fit + '</p><div class="cr-chips">' +
      opts.map(o => '<button data-ratio="' + o.key + '">' + esc(o.label) + '</button>').join('') + '</div></section>' +
      '<section><h5>Zoom <em class="cr-zv"></em></h5><div class="cr-row"><button class="cr-ib" data-zs="-1" aria-label="Zoom out">−</button><input type="range" class="cr-zoom" min="0" max="1000" step="1" aria-label="Zoom"><button class="cr-ib" data-zs="1" aria-label="Zoom in">+</button></div>' +
      '<div class="cr-row"><button data-fit>Fit whole image</button><button data-fill>Fill frame</button><button data-center>Centre</button></div></section>' +
      '<section><h5>Straighten <em class="cr-fv"></em></h5><input type="range" class="cr-fine" min="-15" max="15" step="0.25" aria-label="Straighten">' +
      '<div class="cr-row"><button data-rot="-1">' + I.rotL + ' 90°</button><button data-rot="1">' + I.rotR + ' 90°</button><button data-flip>' + I.flip + ' Flip</button></div></section>' +
      '<section><h5>Fill for empty space</h5><div class="cr-bg">' + bgs.map(b => '<button data-bg="' + b[0] + '" title="' + b[1] + '" aria-label="' + b[1] + '" style="--c:' + b[0] + '"></button>').join('') + '</div></section>' +
      '<section class="cr-tg"><label><input type="checkbox" class="cr-sz" checked> Safe zones</label><label><input type="checkbox" class="cr-gd"> Grid</label></section>' +
      '<section class="cr-out"></section></aside></div>' +
      '<div class="cr-foot"><button data-c="reset">Reset</button>' + (cur.srcId ? '<button data-c="orig">Use original (no crop)</button>' : '') +
      '<span class="cr-sp"></span><button data-c="cancel">Cancel</button><button class="pri" data-c="apply">Apply</button></div>';
    document.body.appendChild(root);

    const stage = root.querySelector('.cr-stage'), frame = root.querySelector('.cr-frame'), cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
    const zr = root.querySelector('.cr-zoom'), fr = root.querySelector('.cr-fine');
    const guide = root.querySelector('.cr-guide');
    guide.className = 'cr-guide' + (sp.guide ? ' g-' + sp.guide : '');
    let W = 0, H = 0, raf = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const zToT = z => { const mn = minZoom(img, p, ratio()); return Math.round(Math.log(z / mn) / Math.log(MAXZ / mn) * 1000); };
    const tToZ = t => { const mn = minZoom(img, p, ratio()); return mn * Math.pow(MAXZ / mn, t / 1000); };

    function layout() {
      const r = ratio(); const sw = stage.clientWidth - 40, sh = stage.clientHeight - 64;
      W = Math.max(60, Math.min(sw, sh * r)); H = W / r;
      frame.style.width = W + 'px'; frame.style.height = H + 'px';
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      draw();
    }
    function outSize() {
      const r = ratio(); const d = dims(img, p);
      const nativeW = Math.min(d.iw, d.ih * r) / p.zoom;      // source pixels across the frame
      let tw;
      if (sp.longEdge) tw = r >= 1 ? sp.rec[0] : sp.rec[0] * r;
      else if (sp.ratios && near(r, sp.ratios[0])) tw = sp.rec[0];
      else tw = Math.sqrt(sp.rec[0] * sp.rec[1] * r);
      const OW = Math.max(1, Math.round(Math.min(tw, nativeW))); return { OW, OH: Math.max(1, Math.round(OW / r)), up: nativeW < tw };
    }
    function sync() {
      root.querySelectorAll('[data-ratio]').forEach(b => b.classList.toggle('on', b.dataset.ratio === p.ratioKey));
      root.querySelectorAll('[data-bg]').forEach(b => b.classList.toggle('on', b.dataset.bg === p.bg));
      zr.value = zToT(p.zoom); root.querySelector('.cr-zv').textContent = p.zoom.toFixed(2) + '×';
      fr.value = p.fine; root.querySelector('.cr-fv').textContent = (p.fine > 0 ? '+' : '') + p.fine + '°';
      const o = outSize(); const chk = LS.check(info.spec, { w: o.OW, h: o.OH, type: p.bg === 'transparent' ? 'image/png' : 'image/jpeg', size: 0 });
      const d = dims(img, p);
      root.querySelector('.cr-out').innerHTML = '<h5>Saved file</h5><div class="cr-res"><span class="badge ' + chk.level + '">' + (chk.level === 'good' ? I.check : '!') + ' ' + o.OW + ' × ' + o.OH + '</span>' +
        '<small>from ' + src.w + ' × ' + src.h + ' original · ' + Math.round(Math.min(d.iw, d.ih * ratio()) / p.zoom) + ' px of it across the frame</small></div>' +
        (chk.msgs.length ? '<p class="cr-msg ' + chk.level + '">' + esc(chk.msgs[0]) + (o.up ? ' — zoom out or use a larger original' : '') + '</p>' : '<p class="cr-msg good">Matches the spec. Saved at the exact upload size.</p>');
    }
    function draw() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); render(ctx, W, H, img, p); });
      sync();
    }
    function setZoom(z, mx, my) {
      const mn = minZoom(img, p, ratio()); z = clamp(z, mn, MAXZ);
      if (mx != null) {
        // keep the point under the cursor in place
        const d = dims(img, p); const s1 = scaleFor(img, p, W, H);
        const a = -p.fine * Math.PI / 180; const dx = mx - W / 2, dy = my - H / 2;
        const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
        const u = p.cx * d.iw + rx / s1, v = p.cy * d.ih + ry / s1;
        p.zoom = z; const s2 = scaleFor(img, p, W, H);
        p.cx = (u - rx / s2) / d.iw; p.cy = (v - ry / s2) / d.ih;
      } else p.zoom = z;
      clampCenter(img, p, W, H); draw();
    }
    function pan(dx, dy) {
      const d = dims(img, p); const s = scaleFor(img, p, W, H); const a = -p.fine * Math.PI / 180;
      const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
      p.cx -= rx / s / d.iw; p.cy -= ry / s / d.ih; clampCenter(img, p, W, H); draw();
    }

    // pointer: drag to pan, two fingers to pinch-zoom
    const pts = new Map(); let pinch = null;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); frame.classList.add('moving'); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: p.zoom }; } });
    cv.addEventListener('pointermove', e => {
      const prev = pts.get(e.pointerId); if (!prev) return;
      const cur2 = { x: e.clientX, y: e.clientY }; pts.set(e.pointerId, cur2);
      if (pts.size === 1) pan(cur2.x - prev.x, cur2.y - prev.y);
      else if (pinch) { const [a, b] = [...pts.values()]; const r = cv.getBoundingClientRect(); setZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) frame.classList.remove('moving'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); setZoom(p.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

    zr.addEventListener('input', () => setZoom(tToZ(+zr.value)));
    fr.addEventListener('input', () => { p.fine = +fr.value; clampCenter(img, p, W, H); draw(); });
    root.querySelector('.cr-sz').addEventListener('change', e => guide.hidden = !e.target.checked);
    root.querySelector('.cr-gd').addEventListener('change', e => frame.classList.toggle('grid', e.target.checked));

    function close() { document.removeEventListener('keydown', key); window.removeEventListener('resize', layout); root.remove(); }
    async function apply() {
      const btn = root.querySelector('[data-c=apply]'); btn.disabled = true; btn.textContent = 'Saving…';
      try {
        const o = outSize(); const d = dims(img, p);
        const identity = p.zoom === 1 && p.cx === 0.5 && p.cy === 0.5 && !p.rot90 && !p.fine && !p.flip && near(d.iw / d.ih, ratio()) && o.OW === src.w;
        if (identity) { if (cur.id !== src.id) await S.replace(sid, src.id); S.commit(); close(); LS.toast('Using the original image', 'good'); return; }
        const c = document.createElement('canvas'); c.width = o.OW; c.height = o.OH;
        render(c.getContext('2d'), o.OW, o.OH, img, p);
        const png = p.bg === 'transparent' || (sp.formats && !sp.formats.includes('jpg'));
        const blob = await new Promise(res => c.toBlob(res, png ? 'image/png' : 'image/jpeg', 0.95));
        if (!blob) throw new Error('This browser could not save the crop');
        const base = String(src.name).replace(/\.[a-z0-9]+$/i, '');
        const rec = await S.addBlob(blob, base + '-' + o.OW + 'x' + o.OH + (png ? '.png' : '.jpg'), null, { srcId: src.id, crop: JSON.parse(JSON.stringify(p)), nf: true });
        await S.replace(sid, rec.id); S.commit(); close();
        LS.toast('Crop saved — ' + o.OW + ' × ' + o.OH + '. The original is kept, re-open Adjust to change it.', 'good', 4200);
      } catch (err) { btn.disabled = false; btn.textContent = 'Apply'; LS.toast(esc(err.message), 'bad'); }
    }
    root.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ratio) { p.ratioKey = b.dataset.ratio; p.zoom = Math.max(p.zoom, minZoom(img, p, ratio())); layout(); clampCenter(img, p, W, H); draw(); }
      else if (b.dataset.zs) setZoom(p.zoom * (b.dataset.zs === '1' ? 1.15 : 1 / 1.15));
      else if ('fit' in b.dataset) { p.cx = p.cy = 0.5; setZoom(minZoom(img, p, ratio())); }
      else if ('fill' in b.dataset) { p.cx = p.cy = 0.5; setZoom(1); }
      else if ('center' in b.dataset) { p.cx = p.cy = 0.5; clampCenter(img, p, W, H); draw(); }
      else if (b.dataset.rot) { p.rot90 = (p.rot90 + (+b.dataset.rot) + 4) % 4; p.cx = p.cy = 0.5; p.zoom = Math.max(p.zoom, minZoom(img, p, ratio())); layout(); clampCenter(img, p, W, H); draw(); }
      else if ('flip' in b.dataset) { p.flip = !p.flip; if (p.rot90 % 2) p.cy = 1 - p.cy; else p.cx = 1 - p.cx; draw(); }
      else if (b.dataset.bg) { p.bg = b.dataset.bg; draw(); }
      else if (b.dataset.c === 'cancel') close();
      else if (b.dataset.c === 'reset') { defaults(); layout(); }
      else if (b.dataset.c === 'orig') { await S.replace(sid, src.id); S.commit(); close(); LS.toast('Back to the original (uncropped) image'); }
      else if (b.dataset.c === 'apply') apply();
    });
    const key = e => {
      if (e.target.closest('input[type=range]') && /Arrow/.test(e.key)) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && !e.target.closest('button,input')) apply();
      else if (e.key === '+' || e.key === '=') setZoom(p.zoom * 1.1);
      else if (e.key === '-') setZoom(p.zoom / 1.1);
      else if (/^Arrow/.test(e.key)) { e.preventDefault(); const st = e.shiftKey ? 20 : 4; pan(e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0); }
    };
    document.addEventListener('keydown', key);
    window.addEventListener('resize', layout);
    requestAnimationFrame(() => { layout(); clampCenter(img, p, W, H); draw(); });
  };
})(window.LS);
