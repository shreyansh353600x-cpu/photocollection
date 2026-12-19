/* Luerist Image Studio — storefront pages (look & behave like the live site) */
(function (LS) {
  'use strict';
  const S = LS.store, I = LS.ICON, esc = LS.esc, inr = LS.inr;
  const slot = (id, o) => LS.slotHTML(id, o);
  const edit = () => LS.ui.mode === 'edit';
  const eb = (gid, o) => LS.ebar(gid, o);

  LS.NAV = [['Home', '#/home'], ['Shop', '#/shop'], ['Collections', '#/collections'], ['New Arrivals', '#/new-arrivals'], ['Sunscreen', '#/sunscreen'], ['About', '#/about']];

  // edit mode shows every slot; preview shows only filled ones (falls back to placeholders if none are filled yet)
  function vis(gid) {
    const all = LS.groupSlots(gid);
    if (edit()) return all;
    const f = all.filter(s => S.active(s.id));
    return f.length ? f : all;
  }

  LS.logoHTML = function () {
    const img = S.active('brand#logo');
    return img ? '<span class="logo-mask" role="img" aria-label="Luerist" style="-webkit-mask-image:url(' + img.url + ');mask-image:url(' + img.url + ')"></span>'
      : '<span class="logo-word">Luerist</span>';
  };

  function header(route) {
    return '<div class="annc">Fresh Drops — the new lip &amp; sun collection is live · <a href="#/new-arrivals">Shop now</a></div>' +
      '<header class="hdr"><div class="hdr-in wrap">' +
      '<button class="ic menu-btn" data-act="menu" aria-label="Menu">' + I.menu + '</button>' +
      '<a class="logo" href="#/home" aria-label="Luerist home">' + LS.logoHTML() + '</a>' +
      '<nav class="nav">' + LS.NAV.map(n => '<a href="' + n[1] + '" class="' + (route.path === n[1].slice(2) ? 'on' : '') + '">' + n[0] + '</a>').join('') + '</nav>' +
      '<div class="hdr-ic"><button class="ic" data-act="noop" aria-label="Search">' + I.search + '</button>' +
      '<button class="ic hide-sm" data-act="noop" aria-label="Wishlist">' + I.heart + '</button>' +
      '<a class="ic bag-ic" href="#/cart" aria-label="Bag">' + I.bag + '<span class="cart-n"' + (LS.ui.bag ? '' : ' hidden') + '>' + LS.ui.bag + '</span></a></div>' +
      '</div></header>';
  }

  function footer() {
    return '<footer class="ftr"><div class="wrap ftr-in">' +
      '<div class="ftr-brand"><a class="logo" href="#/home">' + LS.logoHTML() + '</a><p>' + esc(LS.BRAND.about) + '</p></div>' +
      '<div><h4>Shop</h4>' + LS.PRODUCTS.map(p => '<a href="#/product/' + p.id + '">' + p.name + '</a>').join('') + '</div>' +
      '<div><h4>Luerist</h4><a href="#/about">About</a><a href="#/collections">Collections</a><a href="#/new-arrivals">New arrivals</a><a href="#/brand">Brand assets</a></div>' +
      '<div><h4>Say hi</h4><span>' + LS.BRAND.site + '</span><span>' + LS.BRAND.insta + '</span><span>' + LS.BRAND.email + '</span></div>' +
      '</div><div class="ftr-b wrap"><span>© 2026 Luerist Beauty &amp; Accessories</span><span>Made by college students</span></div></footer>';
  }

  /* ---------- product card (home / shop grids, wishlist) ---------- */
  function card(p, o) {
    o = o || {};
    const ck = o.key || p.id;
    const si = LS.ui.cardShade[ck] != null ? LS.ui.cardShade[ck] : (o.shade || 0);
    const s = p.shades[si] || p.shades[0];
    const gid = 'p.' + p.id + '.' + s.id;
    const main = gid + '#0', hov = gid + '#' + p.hoverSlot;
    const hasHov = !!S.active(hov) && !!S.active(main);
    const href = '#/product/' + p.id + '?shade=' + s.id;
    return '<article class="pcard">' +
      '<a class="pc-img' + (hasHov ? ' has-hover' : '') + '" href="' + href + '">' +
      '<div class="pc-a">' + slot(main, { mini: true, fit: 'cover', phText: s.name, phColor: s.hex }) + '</div>' +
      (hasHov ? '<div class="pc-b">' + slot(hov, { mini: true, fit: 'cover' }) + '</div>' : '') +
      (s.badge ? '<span class="pc-tag">★ ' + esc(s.badge) + '</span>' : '') + '</a>' +
      '<button class="pc-wish" data-act="noop" aria-label="Add to wishlist">' + I.heart + '</button>' +
      '<div class="pc-body">' +
      '<div class="pc-sw">' + p.shades.map((x, i) => '<button class="sw' + (x === s ? ' on' : '') + '" style="--c:' + x.hex + '" data-act="card-shade" data-ck="' + ck + '" data-i="' + i + '" title="' + esc(x.name) + '" aria-label="' + esc(x.name) + '"></button>').join('') +
      '<span>' + p.shades.length + ' ' + (p.shadeWord === 'Variant' ? 'variants' : 'shades') + '</span></div>' +
      '<a class="pc-name" href="' + href + '">' + esc(p.name) + '</a>' +
      '<div class="pc-shade">' + esc(s.name) + '</div>' +
      '<div class="pc-price">' + inr(s.price || p.price) + '</div>' +
      '<button class="pc-add" data-act="bag">Add to bag</button></div></article>';
  }
  LS.cardHTML = card;

  /* ---------- HOME ---------- */
  function home() {
    const hero = vis('hero');
    const heroHTML = eb('hero') + '<section class="hero" data-hero><div class="hero-vp"><div class="hero-track">' +
      hero.map(s => '<a class="hero-slide" href="#/shop" draggable="false">' + slot(s.id) + '</a>').join('') + '</div></div>' +
      (hero.length > 1 ? '<button class="hero-nav prev" data-act="hero-prev" aria-label="Previous slide">' + I.chevL + '</button><button class="hero-nav next" data-act="hero-next" aria-label="Next slide">' + I.chevR + '</button>' +
        '<div class="hero-dots">' + hero.map((s, i) => '<button data-act="hero-dot" data-i="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>').join('') + '</div>' : '') + '</section>';

    const cg = LS.GROUPS.categories;
    const cats = eb('categories') + '<section class="sec"><div class="wrap"><div class="sec-h"><h2>Shop by category</h2><a class="more" href="#/collections">View all</a></div>' +
      '<div class="cat-row">' + vis('categories').map(s => catCard(s, cg)).join('') + '</div></div></section>';

    const best = '<section class="sec"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">Fresh drops</p><h2>Bestsellers</h2></div><a class="more" href="#/shop">Shop all</a></div>' +
      (edit() ? '<p class="edit-note">Product cards use each shade\'s <b>Main Product Image</b> (hover shows the <b>Creative Product Showcase</b>). Upload them on the product page.</p>' : '') +
      '<div class="pgrid">' + LS.PRODUCTS.map(p => card(p)).join('') + '</div></div></section>';

    const genz = eb('genz') + '<section class="sec genz"><div class="wrap genz-in"><div class="genz-h"><p class="eyebrow">Made for</p>' +
      '<h2 class="gz-title">GEN Z<svg class="scribble" viewBox="0 0 171 30" aria-hidden="true"><path d="M3 21c30-9 62-13 98-11 22 1 44 4 66 9M12 26c40-7 86-9 128-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></h2>' +
      '<p class="muted">Everyday essentials that keep up with lecture halls and late nights.</p></div>' +
      '<div class="genz-row">' + vis('genz').map(s => '<a class="gz-card" href="#/shop"><div class="gz-ph">' + slot(s.id) + '</div><span class="gz-lbl">' + esc(s.label) + '</span></a>').join('') + '</div></div></section>';

    const sk = vis('skincare'); const k = Math.min(LS.ui.skIndex, sk.length - 1);
    const copy = i => LS.SKINCARE_COPY[i % LS.SKINCARE_COPY.length];
    const skHTML = eb('skincare') + '<section class="sec sk" data-sk data-n="' + sk.length + '"><div class="wrap sk-in">' +
      '<div class="sk-media">' + sk.map((s, i) => '<div class="sk-slide' + (i === k ? ' on' : '') + '">' + slot(s.id) + '</div>').join('') + '</div>' +
      '<div class="sk-body"><p class="eyebrow">Skincare that gets you</p><div class="sk-copy">' +
      sk.map((s, i) => '<div class="sk-c' + (i === k ? ' on' : '') + '"><h2>' + esc(copy(s.index).t) + '</h2><p class="muted">' + esc(copy(s.index).d) + '</p></div>').join('') + '</div>' +
      '<div class="sk-ctrl"><button class="rb" data-act="sk-prev" aria-label="Previous">' + I.chevL + '</button><span class="sk-n"></span><button class="rb" data-act="sk-next" aria-label="Next">' + I.chevR + '</button></div>' +
      (sk.length > 1 ? '<button class="sk-next" data-act="sk-next"><span class="sk-thumb"></span><span class="sk-nt"><small>Next</small><b></b></span></button>' : '') +
      '</div></div></section>';

    const mb = vis('moodboard');
    const mood = eb('moodboard') + '<section class="sec mood"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">Moodboard</p><h2>Drag the vibe around</h2></div></div>' +
      '<div class="mb-board" data-mb>' + mb.map(s => '<div class="mb-card" data-k="' + s.id + '"><div class="mb-ph">' + slot(s.id) + '</div>' + (edit() ? '<span class="mb-cap">' + esc(s.label) + '</span>' : '<span class="mb-cap">@theluerist</span>') + '</div>').join('') +
      '</div></div></section>';

    const tm = vis('testimonials'); const drift = !edit() && tm.length > 1;
    const tcard = (s, hide) => '<figure class="tm-card"' + (hide ? ' aria-hidden="true"' : '') + '><div class="tm-ph">' + slot(s.id) + '</div><figcaption><p>“Customer review text will appear here.”</p><span>— Customer name</span></figcaption></figure>';
    const tms = eb('testimonials') + '<section class="sec tm"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">Community</p><h2>Real people, real routines</h2></div></div></div>' +
      '<div class="tm-vp' + (drift ? ' drift' : '') + '"><div class="tm-track">' + tm.map(s => tcard(s)).join('') + (drift ? tm.map(s => tcard(s, true)).join('') + tm.map(s => tcard(s, true)).join('') : '') + '</div></div>' +
      '<div class="wrap tm-grid">' + tm.map(s => '<div class="tm-g"><div class="tm-gph">' + slot(s.id, { mini: true }) + '</div></div>').join('') + '</div></section>';

    const ig = eb('instagram') + '<section class="sec ig"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">Seen on</p><h2>' + LS.BRAND.insta + '</h2></div>' +
      '<div class="ig-ctrl"><button class="rb" data-act="ig-prev" aria-label="Previous">' + I.chevL + '</button><button class="rb" data-act="ig-next" aria-label="Next">' + I.chevR + '</button></div></div>' +
      '<div class="ig-track">' + vis('instagram').map(s => '<div class="ig-card"><div class="ig-ph">' + slot(s.id) + '</div><span class="ig-ic">' + I.insta + '</span></div>').join('') + '</div></div></section>';

    return { html: heroHTML + cats + best + genz + skHTML + mood + tms + ig, mount: mountHome };
  }

  function catCard(s, g) {
    const link = (g.links && g.links[s.index]) || '#/collections';
    return '<a class="cat" href="' + link + '"><div class="cat-stage">' + slot(s.id) + '<span class="cat-fade"></span></div><div class="cat-info"><b>' + esc(s.label) + '</b><span>Shop now →</span></div></a>';
  }

  /* ---------- listing pages with page banners ---------- */
  function banner(key) {
    const b = LS.BANNERS.find(x => x.key === key);
    return eb('banners', { title: 'Page banners — this page uses "' + b.label + '"' }) +
      '<section class="pbanner">' + slot('banners#' + key) + '<div class="pb-grad"></div><div class="pb-text wrap"><nav class="crumbs"><a href="#/home">Home</a> / <span>' + esc(b.label) + '</span></nav><h1>' + esc(b.title) + '</h1><p>' + esc(b.sub) + '</p></div></section>';
  }
  function listing(key, cards, count) {
    return {
      html: banner(key) + '<section class="sec"><div class="wrap"><div class="lst-bar"><span>' + count + ' products</span><span class="sort">Sort: Featured <small>▾</small></span></div><div class="pgrid">' + cards + '</div></div></section>'
    };
  }
  const allCards = () => LS.PRODUCTS.map(p => card(p)).join('');
  function shop() { return listing('products', allCards(), LS.PRODUCTS.length); }
  function newArrivals() { return listing('new-arrivals', allCards(), LS.PRODUCTS.length); }
  function care() { return listing('care', allCards(), LS.PRODUCTS.length); }
  function sunscreenPage() { const p = LS.product('sunscreen'); return listing('sunscreen', p.shades.map((s, i) => card(p, { key: 'sun-' + i, shade: i })).join(''), p.shades.length); }
  function collections() {
    const g = LS.GROUPS.categories;
    return { html: banner('collections') + eb('categories') + '<section class="sec"><div class="wrap"><div class="cat-grid">' + vis('categories').map(s => catCard(s, g)).join('') + '</div></div></section>' };
  }
  function about() {
    return {
      html: banner('science-about') + '<section class="sec"><div class="wrap about"><div><p class="eyebrow">Our story</p><h2>Beauty that feels personal</h2><p class="lead">' + esc(LS.BRAND.about) + '</p>' +
        '<p class="muted">Every shade is built around what our audience actually reaches for first — wearable, everyday-to-bold tones that move from lecture halls to late nights.</p></div>' +
        '<div class="std"><h3>Brand-wide standards</h3><ul>' + LS.BRAND.standards.map(x => '<li>' + I.check + '<span>' + esc(x) + '</span></li>').join('') + '</ul></div></div></section>'
    };
  }

  /* ---------- PRODUCT PAGE ---------- */
  function pdp(pid, q) {
    const p = LS.product(pid) || LS.PRODUCTS[0];
    const s =p.shades.find(x => x.id === LS.ui.pdpShade[p.id]) || p.shades[0];
    const gid = 'p.' + p.id + '.' + s.id;
    const all = LS.groupSlots(gid);
    let items = edit() ? all : all.filter(x => S.active(x.id));
    if (!items.length) items = [all[0]];
    const idx = LS.ui.pdpIndex = Math.max(0, Math.min(LS.ui.pdpIndex || 0, items.length - 1));
    const price = s.price || p.price;
    const g = LS.GROUPS[gid];

    const thumbs = items.map((x, i) => '<button class="g-th' + (i === idx ? ' on' : '') + '" data-act="g-go" data-i="' + i + '" title="' + esc((x.index + 1) + '. ' + x.label) + '">' + slot(x.id, { mini: true, fit: 'contain', phText: String(x.index + 1) }) + '</button>').join('') +
      (edit() && all.length < g.max ? '<button class="g-th g-add" data-act="qty+" data-group="' + gid + '" title="Add another image slot">' + I.plus + '</button>' : '');
    const gallery = '<div class="gal" data-gal="' + gid + '"><div class="g-thumbs">' + thumbs + '</div><div class="g-main"><div class="g-track">' +
      items.map((x, i) => '<div class="g-item' + (i === idx ? ' on' : '') + '" data-i="' + i + '">' + slot(x.id, { label: (x.index + 1) + '. ' + x.label, phColor: s.hex }) + (edit() ? '<span class="g-cap">' + (x.index + 1) + '. ' + esc(x.label) + '</span>' : '') + '</div>').join('') +
      '</div><button class="g-nav prev" data-act="g-prev" aria-label="Previous image">' + I.chevL + '</button><button class="g-nav next" data-act="g-next" aria-label="Next image">' + I.chevR + '</button>' +
      '<div class="g-count"><span class="g-cur">' + (idx + 1) + '</span> / ' + items.length + '</div><div class="g-dots">' + items.map((x, i) => '<i class="' + (i === idx ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<button class="g-wish" data-act="noop" aria-label="Wishlist">' + I.heart + '</button><div class="g-lens"></div></div></div>';

    const shadeBtns = p.shades.map(x => {
      const xg = LS.groupSlots('p.' + p.id + '.' + x.id); const nf = xg.filter(z => S.active(z.id)).length;
      const badge = edit() ? '<em class="sh-n' + (nf === xg.length ? ' full' : '') + '">' + nf + '/' + xg.length + '</em>' : '';
      return p.pill
        ? '<button class="sh-pill' + (x === s ? ' on' : '') + '" data-act="shade" data-pid="' + p.id + '" data-sid="' + x.id + '"><i style="--c:' + x.hex + '"></i>' + esc(x.name) + badge + '</button>'
        : '<button class="sh-dot' + (x === s ? ' on' : '') + '" data-act="shade" data-pid="' + p.id + '" data-sid="' + x.id + '" title="' + esc(x.name) + '" aria-label="' + esc(x.name) + '"><i style="--c:' + x.hex + '"></i>' + (x.badge ? '<span class="sh-star">★</span>' : '') + badge + '</button>';
    }).join('');

    const ft = (s.fragrance && s.fragrance !== '—') ? '<details open><summary>Fragrance &amp; taste</summary><dl><dt>Fragrance</dt><dd>' + esc(s.fragrance) + '</dd><dt>Taste</dt><dd>' + esc(s.taste) + '</dd></dl></details>' : '';
    const info = '<div class="pdp-info"><nav class="crumbs"><a href="#/home">Home</a> / <a href="#/shop">Shop</a> / <span>' + esc(p.name) + '</span></nav>' +
      '<p class="pdp-brand">LUERIST' + (s.badge ? ' · <span class="sig">★ ' + esc(s.badge) + ' shade</span>' : '') + '</p>' +
      '<h1>' + esc(p.name) + ' — ' + esc(s.name) + '</h1><p class="muted">' + esc(p.tagline) + '</p>' +
      '<div class="pdp-price"><b>' + inr(price) + '</b><span>MRP · inclusive of all taxes</span></div>' +
      '<div class="pdp-sh"><div class="lbl">' + p.shadeWord + ': <b>' + esc(s.name) + '</b>' + (s.finish ? ' <span class="muted">· ' + esc(s.finish) + '</span>' : '') + '</div><div class="sh-row' + (p.pill ? ' pills' : '') + '">' + shadeBtns + '</div></div>' +
      '<div class="pdp-size"><span class="lbl">Size</span><span class="chip on">' + esc(p.size) + '</span></div>' +
      '<div class="pdp-cta"><div class="qty-in"><button data-act="noop">−</button><span>1</span><button data-act="noop">+</button></div><button class="btn-bag" data-act="bag">' + I.bag + ' Add to bag</button><button class="btn-buy" data-act="bag">Buy now</button></div>' +
      '<ul class="perks"><li>' + I.shield + 'Dermatologically tested</li><li>' + I.leaf + 'Cruelty-free &amp; vegan</li><li>' + I.truck + 'Ships from luerist.in</li></ul>' +
      '<div class="acc">' + ft + '<details' + (ft ? '' : ' open') + '><summary>Features</summary><p>' + esc(s.features) + '</p></details>' +
      '<details><summary>Brand standards</summary><ul>' + LS.BRAND.standards.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></details></div></div>';

    const ug = vis('ugc.' + p.id);
    const reviews = eb('ugc.' + p.id) + '<section class="sec rv"><div class="wrap"><div class="sec-h"><h2>Customer photos</h2></div>' +
      '<div class="ugc-row">' + ug.map(x => '<div class="ugc" role="button" tabindex="0" data-act="ugc-open" data-slot-ref="' + x.id + '">' + slot(x.id, { mini: !edit(), label: x.label }) + '</div>').join('') + '</div>' +
      '<p class="muted small">Reviews will appear here once customers post them.</p></div></section>';
    const others = LS.PRODUCTS.filter(x => x !== p);
    const also = '<section class="sec"><div class="wrap"><div class="sec-h"><h2>You may also like</h2></div><div class="pgrid">' + others.map(x => card(x)).join('') + '</div></div></section>';

    const sbar = '<div class="sbar"><div class="sbar-th">' + slot(gid + '#0', { mini: true, fit: 'cover', phColor: s.hex }) + '</div><div class="sbar-t"><b>' + esc(p.name) + '</b><span>' + esc(s.name) + ' · ' + inr(price) + '</span></div><button class="btn-bag" data-act="bag">Add to bag</button></div>';

    return {
      html: eb(gid, { title: p.name + ' · ' + s.name + ' — product images' }) + '<section class="pdp wrap"><div class="pdp-gal">' + gallery + '</div>' + info + '<div class="gal-zoom" aria-hidden="true"></div></section>' + reviews + also,
      overlay: sbar, mainCls: 'has-sbar', mount: mountPdp
    };
  }

  /* ---------- CART (thumbnails reuse product masters) ---------- */
  function cart() {
    const lines = LS.PRODUCTS.map(p => { const s = p.shades[0]; return { p, s, id: 'p.' + p.id + '.' + s.id + '#0' }; });
    const total = lines.reduce((t, l) => t + (l.s.price || l.p.price), 0);
    return {
      html: '<div class="wrap"><div class="cbanner">' + slot('banners#products', { label: 'Compact banner (uses the Products banner)' }) + '<div class="cb-t"><h1>Your bag</h1><span>' + lines.length + ' items</span></div></div></div>' +
        '<section class="sec"><div class="wrap cart"><div class="ci-list">' + lines.map(l => '<div class="ci"><a class="ci-th" href="#/product/' + l.p.id + '">' + slot(l.id, { mini: true, fit: 'cover', phColor: l.s.hex }) + '</a><div class="ci-t"><b>' + esc(l.p.name) + '</b><span>' + esc(l.s.name) + '</span><div class="qty-in sm"><button data-act="noop">−</button><span>1</span><button data-act="noop">+</button></div></div><b class="ci-p">' + inr(l.s.price || l.p.price) + '</b></div>').join('') + '</div>' +
        '<aside class="cs"><h3>Order summary</h3>' + lines.map(l => '<div class="cs-l"><span class="cs-th">' + slot(l.id, { mini: true, fit: 'cover', phColor: l.s.hex }) + '</span><span>' + esc(l.p.name) + '</span><b>' + inr(l.s.price || l.p.price) + '</b></div>').join('') +
        '<div class="cs-t"><span>Subtotal</span><b>' + inr(total) + '</b></div><button class="btn-bag wide" data-act="noop">Checkout</button></aside></div></section>' +
        (edit() ? '<div class="wrap"><p class="edit-note">Section 13 of the spec: cart (88px), drawer (72px), checkout / search (56px) and sticky-bar (44px) thumbnails are all cropped automatically from the <b>Main Product Image</b>. Nothing extra to upload.</p></div>' : '')
    };
  }

  /* ---------- BRAND ASSETS ---------- */
  function brand() {
    const im = k => S.active('brand#' + k);
    const logo = im('logo'), icon = im('appicon'), og = im('og'), qr = im('qr');
    const icoImg = (x, cls) => x ? '<img class="' + cls + '" src="' + x.url + '" alt="">' : '<span class="' + cls + ' ph">L</span>';
    const sp = k => LS.SPECS[k];
    const head = k => '<h3>' + esc(sp(k).name) + '</h3><p class="muted small">Upload <b>' + sp(k).rec[0] + ' × ' + sp(k).rec[1] + '</b> · ' + esc(sp(k).display) + '</p>';
    return {
      html: '<section class="sec"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">Brand</p><h2>Brand assets</h2></div></div></div>' + eb('brand') + '<div class="wrap br-grid">' +
        '<div class="br-card">' + head('logo') + '<div class="br-logo">' + slot('brand#logo', { fit: 'contain' }) + '</div>' +
        '<div class="br-prev"><div class="nav-mock"><span class="lbl">Mobile 70×28</span><div class="nm-bar m">' + I.menu + '<span class="nm-logo m">' + LS.logoHTML() + '</span>' + I.bag + '</div></div>' +
        '<div class="nav-mock"><span class="lbl">Desktop 80×32</span><div class="nm-bar d"><span class="nm-logo d">' + LS.logoHTML() + '</span><span class="nm-links">Shop · Collections · About</span>' + I.bag + '</div></div></div></div>' +
        '<div class="br-card">' + head('appicon') + '<div class="br-icon">' + slot('brand#appicon') + '</div>' +
        '<div class="br-prev row"><div class="tab-mock">' + icoImg(icon, 'fav') + '<span>Luerist — Beauty</span><i>×</i></div><div class="ios-mock">' + icoImg(icon, 'ios') + '<span>Luerist</span></div></div></div>' +
        '<div class="br-card wide">' + head('og') + '<div class="br-og">' + slot('brand#og') + '</div>' +
        '<div class="br-prev"><div class="wa"><div class="wa-b"><div class="wa-card">' + (og ? '<img src="' + og.url + '" alt="">' : '<span class="ph">1200 × 630</span>') + '<div class="wa-t"><b>Luerist — Beauty &amp; Accessories</b><span>luerist.in</span></div></div><p>luerist.in ✨</p><small>9:41 ✓✓</small></div></div></div></div>' +
        '<div class="br-card">' + head('qr') + '<div class="br-qr">' + slot('brand#qr') + '</div>' +
        '<div class="br-prev"><div class="pos"><b>Scan to pay</b><div class="pos-qr">' + (qr ? '<img src="' + qr.url + '" alt="">' : '<span class="ph">224px</span>') + '</div><span>UPI · Luerist stall POS</span></div></div></div>' +
        '</div></section>'
    };
  }

  LS.PAGES = { home, shop, collections, 'new-arrivals': newArrivals, sunscreen: sunscreenPage, care, about, product: pdp, cart, brand };
  LS.PAGE_LIST = [
    ['home', 'Home page'], ['shop', 'Shop (Products banner)'], ['collections', 'Collections'], ['new-arrivals', 'New Arrivals'], ['sunscreen', 'Sunscreen page'],
    ['care', 'Care'], ['about', 'About / Science'],
    ['product/lip-gloss', 'Product · Lip Gloss (4 shades)'], ['product/lip-tint', 'Product · Lip Tint (3 shades)'],
    ['product/tinted-lip-balm', 'Product · Tinted Lip Balm (2)'], ['product/sunscreen', 'Product · Sunscreen (2 variants)'],
    ['cart', 'Cart (thumbnails)'], ['brand', 'Brand assets']
  ];

  LS.siteHTML = function (route, page) {
    return '<div class="site">' + header(route) + '<main class="main ' + (page.mainCls || '') + '">' + page.html + '</main>' + footer() + '</div>';
  };

  /* =================== behaviours =================== */
  function mountHome(root) {
    const hero = root.querySelector('[data-hero]'); if (hero) mountHero(hero);
    const sk = root.querySelector('[data-sk]'); if (sk) mountSk(sk);
    const mb = root.querySelector('[data-mb]'); if (mb) mountMoodboard(mb);
  }

  function mountHero(el) {
    const track = el.querySelector('.hero-track'), vp = el.querySelector('.hero-vp');
    const n = track.children.length, dots = Array.from(el.querySelectorAll('.hero-dots button'));
    let i = Math.min(LS.ui.heroIndex || 0, n - 1);
    const set = (k, anim) => {
      i = (k + n) % n; LS.ui.heroIndex = i;
      track.style.transition = anim === false ? 'none' : '';
      track.style.transform = 'translateX(' + (-i * 100) + '%)';
      dots.forEach((d, j) => d.classList.toggle('on', j === i));
    };
    el._set = set; el._i = () => i;
    set(i, false);
    let sx = null, dx = 0, dragging = false, pid = null;
    vp.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('.slot-tools') || n < 2) return; sx = e.clientX; dx = 0; dragging = false; pid = e.pointerId; });
    vp.addEventListener('pointermove', e => {
      if (sx === null) return; dx = e.clientX - sx;
      if (!dragging && Math.abs(dx) > 8) { dragging = true; try { vp.setPointerCapture(pid); } catch (_) { } track.style.transition = 'none'; }
      if (dragging) track.style.transform = 'translateX(calc(' + (-i * 100) + '% + ' + dx + 'px))';
    });
    const end = () => {
      if (sx === null) return;
      if (dragging) { LS.suppressClick = true; setTimeout(() => { LS.suppressClick = false; }, 0); const w = vp.clientWidth; if (dx < -w * 0.12) set(i + 1); else if (dx > w * 0.12) set(i - 1); else set(i); }
      sx = null; dragging = false;
    };
    vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
    if (LS.ui.mode === 'preview' && n > 1) LS.timers.push(setInterval(() => { if (!el.matches(':hover') && document.visibilityState === 'visible') set(i + 1); }, 5000));
  }
  LS.actions['hero-prev'] = el => { const h = el.closest('[data-hero]'); h._set(h._i() - 1); };
  LS.actions['hero-next'] = el => { const h = el.closest('[data-hero]'); h._set(h._i() + 1); };
  LS.actions['hero-dot'] = el => { const h = el.closest('[data-hero]'); h._set(+el.dataset.i); };

  function mountSk(el) {
    const slides = Array.from(el.querySelectorAll('.sk-slide')), copies = Array.from(el.querySelectorAll('.sk-c'));
    const n = slides.length; const ids = slides.map(s => s.querySelector('[data-slot]').dataset.slot);
    const thumb = el.querySelector('.sk-thumb'), nt = el.querySelector('.sk-nt b'), num = el.querySelector('.sk-n');
    const set = k => {
      const i = (k + n) % n; LS.ui.skIndex = i;
      slides.forEach((s, j) => s.classList.toggle('on', j === i)); copies.forEach((s, j) => s.classList.toggle('on', j === i));
      num.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
      if (thumb) { const nx = (i + 1) % n; thumb.innerHTML = LS.slotHTML(ids[nx], { mini: true, fit: 'cover' }); nt.textContent = copies[nx].querySelector('h2').textContent; }
      el._i = i;
    };
    el._set = set; set(Math.min(LS.ui.skIndex || 0, n - 1));
  }
  LS.actions['sk-prev'] = el => { const s = el.closest('[data-sk]'); s._set(s._i - 1); };
  LS.actions['sk-next'] = el => { const s = el.closest('[data-sk]'); s._set(s._i + 1); };

  LS.actions['ig-prev'] = el => { const t = el.closest('.ig').querySelector('.ig-track'); t.scrollBy({ left: -t.clientWidth * 0.8, behavior: 'smooth' }); };
  LS.actions['ig-next'] = el => { const t = el.closest('.ig').querySelector('.ig-track'); t.scrollBy({ left: t.clientWidth * 0.8, behavior: 'smooth' }); };

  const MB_POS = [[3, 6, -6], [26, 16, 5], [49, 3, -3], [72, 13, 6], [12, 44, 4], [38, 40, -5], [62, 44, 3], [82, 36, -4], [20, 24, 2], [56, 22, -2]];
  function mountMoodboard(board) {
    const cards = Array.from(board.querySelectorAll('.mb-card'));
    const place = () => {
      const W = board.clientWidth, H = board.clientHeight;
      cards.forEach((c, i) => {
        const p = LS.ui.mb[c.dataset.k] || { x: MB_POS[i % MB_POS.length][0] / 100, y: MB_POS[i % MB_POS.length][1] / 100 };
        const cw = c.offsetWidth, ch = c.offsetHeight;
        c.style.left = Math.max(0, Math.min(W - cw, p.x * W)) + 'px';
        c.style.top = Math.max(0, Math.min(H - ch, p.y * H)) + 'px';
        c.style.setProperty('--r', (MB_POS[i % MB_POS.length][2]) + 'deg');
        c.style.zIndex = p.z || (i + 1);
      });
    };
    place();
    let z = 50;
    cards.forEach(c => {
      let sx, sy, ox, oy, drag = false, down = false;
      c.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('.slot-tools')) return;
        down = true; drag = false; sx = e.clientX; sy = e.clientY; ox = c.offsetLeft; oy = c.offsetTop;
      });
      c.addEventListener('pointermove', e => {
        if (!down) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!drag && Math.hypot(dx, dy) > 6) { drag = true; c.setPointerCapture(e.pointerId); c.classList.add('dragging'); c.style.zIndex = ++z; }
        if (drag) {
          const W = board.clientWidth, H = board.clientHeight;
          c.style.left = Math.max(-20, Math.min(W - c.offsetWidth + 20, ox + dx)) + 'px';
          c.style.top = Math.max(-20, Math.min(H - c.offsetHeight + 20, oy + dy)) + 'px';
        }
      });
      const up = () => {
        if (!down) return; down = false;
        if (drag) {
          c.classList.remove('dragging'); LS.suppressClick = true; setTimeout(() => { LS.suppressClick = false; }, 0);
          LS.ui.mb[c.dataset.k] = { x: c.offsetLeft / board.clientWidth, y: c.offsetTop / board.clientHeight, z: +c.style.zIndex };
        }
      };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    });
  }

  /* ---------- product gallery: thumbs + swipe + hover zoom + lightbox ---------- */
  function mountPdp(root) {
    const gal = root.querySelector('.gal'); if (gal) mountGallery(gal);
  }
  function mountGallery(root) {
    const track = root.querySelector('.g-track');
    const items = Array.from(track.children);
    const thumbs = Array.from(root.querySelectorAll('.g-th:not(.g-add)'));
    const dots = Array.from(root.querySelectorAll('.g-dots i'));
    const cur = root.querySelector('.g-cur');
    let idx = LS.ui.pdpIndex || 0;
    const setOn = i => {
      idx = i; LS.ui.pdpIndex = i;
      thumbs.forEach((t, k) => t.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i));
      items.forEach((t, k) => t.classList.toggle('on', k === i)); cur.textContent = i + 1;
    };
    const go = (i, smooth) => { i = (i + items.length) % items.length; track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' }); setOn(i); };
    root._go = go; root._idx = () => idx;
    track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (i !== idx && i >= 0 && i < items.length) setOn(i); }, { passive: true });
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
    thumbs.forEach((t, i) => t.addEventListener('mouseenter', () => { if (hover.matches) go(i, false); }));
    requestAnimationFrame(() => go(idx, false));
    track.addEventListener('click', e => {
      if (e.target.closest('.slot-tools') || e.target.closest('[data-act]')) return;
      const s = e.target.closest('.slot.has-img'); if (!s) return;
      const list = items.map(it => it.querySelector('.slot')).filter(x => x.classList.contains('has-img')).map(x => x.dataset.slot);
      LS.openLightbox(list, list.indexOf(s.dataset.slot), { title: LS.$('.pdp-info h1', document) ? LS.$('.pdp-info h1').textContent : '' });
    });
    // Amazon-style hover zoom: lens on the image, magnified pane over the details column
    const main = root.querySelector('.g-main'), lens = root.querySelector('.g-lens');
    const pdpEl = root.closest('.pdp'), pane = pdpEl && pdpEl.querySelector('.gal-zoom'), info = pdpEl && pdpEl.querySelector('.pdp-info');
    if (!pane) return;
    const Z = 2.5;
    const hide = () => { pane.style.display = 'none'; lens.style.display = 'none'; };
    main.addEventListener('mousemove', e => {
      if (!hover.matches || pdpEl.clientWidth < 860 || e.target.closest('.slot-tools,.g-nav,.g-wish,[data-act]')) return hide();
      const it = items[idx], img = it && it.querySelector('.slot.has-img img');
      if (!img || !img.naturalWidth) return hide();
      const fr = img.getBoundingClientRect();
      const sc = Math.min(fr.width / img.naturalWidth, fr.height / img.naturalHeight);
      const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc, dx = fr.left + (fr.width - dw) / 2, dy = fr.top + (fr.height - dh) / 2;
      const x = e.clientX - dx, y = e.clientY - dy;
      if (x < 0 || y < 0 || x > dw || y > dh) return hide();
      const pr = pdpEl.getBoundingClientRect(), mr = main.getBoundingClientRect(), ir = info.getBoundingClientRect();
      const pw = Math.min(ir.width, mr.width * 1.1), ph = mr.height;
      const lw = Math.min(dw, pw / Z), lh = Math.min(dh, ph / Z);
      const lx = Math.max(0, Math.min(dw - lw, x - lw / 2)), ly = Math.max(0, Math.min(dh - lh, y - lh / 2));
      lens.style.cssText = 'display:block;width:' + lw + 'px;height:' + lh + 'px;left:' + (dx - mr.left + lx) + 'px;top:' + (dy - mr.top + ly) + 'px';
      pane.style.cssText = 'display:block;left:' + (ir.left - pr.left) + 'px;top:' + (mr.top - pr.top) + 'px;width:' + pw + 'px;height:' + ph + 'px;' +
        'background-image:url("' + img.src + '");background-size:' + (dw * Z) + 'px ' + (dh * Z) + 'px;background-position:' + (-lx * Z) + 'px ' + (-ly * Z) + 'px';
    });
    main.addEventListener('mouseleave', hide);
  }
  LS.actions['g-prev'] = el => { const g = el.closest('.gal'); g._go(g._idx() - 1, true); };
  LS.actions['g-next'] = el => { const g = el.closest('.gal'); g._go(g._idx() + 1, true); };
  LS.actions['g-go'] = el => { const g = el.closest('.gal'); g._go(+el.dataset.i, false); };
  LS.actions['ugc-open'] = (el, e) => {
    const sid = el.dataset.slotRef;
    if (LS.ui.mode === 'edit') {
      if (e.target.closest('.slot-tools')) return;
      if (!S.active(sid)) { LS.pick(sid, 'replace'); return; }
    }
    const list = LS.$$('.ugc [data-slot]').map(x => x.dataset.slot).filter(id => S.active(id));
    LS.openLightbox(list, list.indexOf(sid), { any: true, title: 'Customer photos' });
  };
})(window.LS);
