/* Luerist Image Studio — specs + catalogue
   Sizes come from "Luerist – Image Production Specs v1.0 (15 Dec 2026)".
   Shades / fragrance / taste / features come from the "Product Specification Dossier".
   Edit this file to rename shades, change prices or add slots. */
window.LS = window.LS || {};
(function (LS) {
  'use strict';

  // rec = upload size (the orange column), min = lowest acceptable, ratios = accepted w/h
  LS.SPECS = {
    hero: { name: 'Hero carousel slide', rec: [2560, 1138], min: [1920, 853], ratios: [2.25], fit: 'cover',
      display: 'Full width · 2.25 : 1 desktop · 16 : 9 mobile (min 200px tall)',
      tip: 'Keep headline text and faces inside the centre 79% — that strip is all that survives on mobile.', guide: 'hero' },
    banner: { name: 'Page banner', rec: [1920, 1080], min: [1344, 756], ratios: [16 / 9], fit: 'cover',
      display: 'Full width × 250 / 300 / 340px tall · compact 1280 × 120',
      tip: 'Keep the left half calm and empty (cream gradient + page text sit there). Product / model on the right half.', guide: 'banner' },
    product: { name: 'Product image', rec: [1500, 1500], min: [1200, 1200], ratios: [1], fit: 'contain',
      display: 'Gallery ~550px · lightbox ~768px · card ~308px · thumbs 44–88px',
      tip: 'Square canvas, product inside the central ~85%. Warm beige (#F7F3EE) studio background or transparent cut-out.', guide: 'product' },
    category: { name: 'Category / collection', rec: [1000, 885], min: [800, 800], ratios: [1000 / 885, 1], fit: 'cover',
      display: '232 × 243 mobile · 296 × 262 desktop',
      tip: 'Faces and labels in the upper-centre — the bottom quarter fades into the card.', guide: 'category' },
    genz: { name: 'Gen Z portrait card', rec: [600, 750], min: [275, 344], ratios: [0.8], fit: 'cover',
      display: '215–275 × 344px', tip: 'Faces in the upper third — the frame crops top/bottom on smaller screens.', guide: 'edge' },
    skincare: { name: 'Skincare That Gets You slide', rec: [1000, 1000], min: [429, 429], ratios: [1], fit: 'cover',
      display: '~429px square desktop · full width mobile · 80–128px preview',
      tip: 'Square with the subject centred — the small next-slide preview crops the same file.', guide: 'edge' },
    moodboard: { name: 'Moodboard drag card', rec: [600, 750], min: [240, 300], ratios: [0.8], fit: 'cover',
      display: '~240 × 300px inside a 128–256px card', tip: 'Portrait 4 : 5 with the subject centred.', guide: 'edge' },
    testimonial: { name: 'Testimonial photo', rec: [900, 900], min: [400, 400], ratios: [1, 0.8], fit: 'cover', pos: '50% 22%',
      display: '~331 × 400px photo · 4 : 3 reduced-motion fallback',
      tip: 'Square master (or a 600 × 750 portrait). Face in the upper-centre — crop anchors near the top.', guide: 'edge' },
    instagram: { name: 'Instagram / community post', rec: [800, 1000], min: [640, 800], ratios: [0.8], fit: 'cover',
      display: '~304 × 380px card', tip: '4 : 5 portrait; keep faces away from the left/right edges.', guide: 'edge' },
    ugc: { name: 'Customer review photo', rec: [1000, 1000], min: [512, 512], ratios: null, longEdge: true, fit: 'cover',
      display: '80–96px thumb · up to 512px lightbox', tip: 'Clear, well-lit, product centred. Any ratio is fine — 1000px+ on the long edge.' },
    logo: { name: 'Navbar logo (wordmark)', rec: [320, 128], min: [160, 64], ratios: [2.5], fit: 'contain', formats: ['png', 'svg', 'webp'],
      display: '70 × 28 mobile · 80 × 32 desktop (used as a brown mask)', tip: 'Transparent PNG / WebP or SVG, ratio ~2.5 : 1.' },
    appicon: { name: 'App icon / favicon', rec: [512, 512], min: [192, 192], ratios: [1], fit: 'cover', formats: ['png'],
      display: '32px tab · 180px Apple · 192px PWA', tip: '512 × 512 PNG master — the 192 / 180 / 32 exports are made from it.' },
    og: { name: 'Social share image (OG)', rec: [1200, 630], min: [1200, 630], ratios: [1200 / 630], fit: 'cover',
      display: '1200 × 630 link preview (WhatsApp / X / LinkedIn)', tip: 'Key content in the centre — platforms crop the edges.', guide: 'edge' },
    qr: { name: 'Payment QR code (POS)', rec: [512, 512], min: [512, 512], ratios: [1], fit: 'contain', formats: ['png', 'svg'], strictFormat: true,
      display: '96px settings · 224px success screen', tip: 'PNG or SVG only, full contrast, quiet zone intact. Never JPG / WebP — it may fail to scan.' }
  };

  // people who confirm new images are final (resized + quality enhanced)
  LS.FINALIZERS = ['Arnav', 'Adarsh'];

  LS.BRAND = {
    site: 'luerist.in', insta: '@theluerist', email: 'contact@luerist.in',
    about: 'Luerist is a college-startup brand crafting premium, affordable beauty and accessories — designed by students, for a generation that wants makeup to feel personal, expressive and effortless.',
    standards: [
      'Dermatologically tested — scored 100/100 on medical safety testing',
      'Cruelty-free & vegan formulation',
      'Made by college students — an authentic, homegrown brand story',
      'Premium, travel-friendly containers with a stylish finish',
      'Signature vanilla / milk base note across the range'
    ]
  };

  const LIP_FEAT_TINT = 'Long-wearing stain, weightless, transfer-proof, natural finish, buildable coverage, no feathering or bleeding, vegan & paraben-free';
  const LIP_FEAT_BALM = 'SPF protection, deep moisturising, subtle tint, skin-soothing, non-sticky, non-comedogenic';
  const LIP_FEAT_GLOSS = 'Non-sticky, plumping effect, hydrating, flattering on all skin tones, non-transfer on cups & masks, lightweight';

  LS.PRODUCTS = [
    {
      id: 'lip-gloss', name: 'Lip Gloss', short: 'Gloss', price: 549, size: '5 mL', shadeWord: 'Shade', hoverSlot: 1,
      tagline: 'Mirror-shine, non-sticky gloss with a plumping effect.',
      slots: ['Main Product Image', 'Creative Product Showcase', 'Key Benefits & Product Features',
        'Applicator Showcase with Key Ingredients', 'Shade Swatches on Different Skin Tones',
        'All 4 Shades Showcase', 'Product with Monocarton Packaging'],
      shades: [
        { id: 'caramel-cocoa-nude', name: 'Caramel / Cocoa Nude', hex: '#A6675E', fragrance: 'Caramel with warm vanilla', taste: 'Caramel-toffee — sweet, indulgent', features: LIP_FEAT_GLOSS + ', mirror-shine finish' },
        { id: 'velvet-fig', name: 'Velvet Fig', hex: '#5F2E4A', fragrance: 'Fig with a subtle woody-sweet base', taste: 'Light fig — neutral sweet', features: 'Non-sticky, extra-plumping effect, hydrating, flattering on all skin tones, mirror-shine finish, non-transfer on cups & masks, lightweight' },
        { id: 'milky-pink', name: 'Milky Pink', hex: '#FFC9D9', fragrance: 'Milk with a strawberry hint', taste: 'Strawberry-milk', features: LIP_FEAT_GLOSS + ', dewy soft-glow finish' },
        { id: 'sheer-mauve-rose', name: 'Sheer Mauve Rose', hex: '#A44D6F', badge: 'Signature', finish: 'Sheer + glitter finish', fragrance: 'Mauve rose with a light powdery floral', taste: 'Rose-berry — soft, elegant', features: LIP_FEAT_GLOSS + ', mirror-shine finish, sheer translucent wash with multidimensional glitter shimmer, limited-edition packaging, peptide / vitamin E' }
      ]
    },
    {
      id: 'lip-tint', name: 'Lip Tint', short: 'Tint', price: 519, size: '2.5 mL', shadeWord: 'Shade', hoverSlot: 1,
      tagline: 'Weightless, transfer-proof water-based stain.',
      slots: ['Main Product Image', 'Creative Product Showcase', 'Water-Based Texture Showcase',
        'Key Benefits & Product Features', 'Shade Comparison Across Different Skin Tones',
        'All 3 Shades Showcase', 'Product with Monocarton Packaging'],
      shades: [
        { id: 'raspberry-berry', name: 'Raspberry Berry', hex: '#6B2840', fragrance: 'Mixed berry with a light citrus zest', taste: 'Mixed berry — tangy-sweet', features: LIP_FEAT_TINT + ', rich fruity pigment pop' },
        { id: 'dusty-rose', name: 'Dusty Rose', hex: '#B66878', fragrance: 'Rose with a light vanilla undertone', taste: 'Mild rose-vanilla', features: LIP_FEAT_TINT + ', soft everyday flush' },
        { id: 'deep-reddish-brown', name: 'Deep Reddish-Brown', hex: '#4A0404', fragrance: 'Cocoa with warm cinnamon spice', taste: 'Chocolate-mocha', features: LIP_FEAT_TINT + ', rich pigment payoff, mature & office-friendly tone' }
      ]
    },
    {
      id: 'tinted-lip-balm', name: 'Tinted Lip Balm', short: 'Balm', price: 449, size: '8 mL', shadeWord: 'Shade', hoverSlot: 1,
      tagline: 'Moisturising tinted balm with SPF.',
      slots: ['Main Product Image', 'Creative Product Showcase', 'Key Benefits & Product Features',
        'Applicator Showcase with Key Ingredients', 'Shade Swatches on Different Skin Tones',
        'Both Shades Showcase', 'Product with Monocarton Packaging'],
      shades: [
        { id: 'rose-nude', name: 'Rose Nude', hex: '#C46D81', fragrance: 'Rose with a milky undertone', taste: 'Vanilla-milk with a hint of rose', features: LIP_FEAT_BALM + ', soft everyday flush' },
        { id: 'cherry-wine', name: 'Cherry Wine', hex: '#800835', fragrance: 'Cherry with a light berry undertone', taste: 'Cherry — fruity, tangy-sweet', features: LIP_FEAT_BALM + ', bold-but-soft finish' }
      ]
    },
    {
      id: 'sunscreen', name: 'Sunscreen', short: 'Sunscreen', price: 599, size: 'Airless pump', shadeWord: 'Variant', hoverSlot: 2, pill: true,
      tagline: 'Everyday sun care in two textures.',
      slots: ['Main Product Image', 'Black & White UV Camera Protection Visual', 'Creative Product Showcase',
        'Key Benefits & Product Features', 'Application Showcase with Key Ingredients',
        'Both Sunscreen Variants Showcase', 'Product with Monocarton Packaging'],
      shades: [
        { id: 'vitamin-c-dewy-glow', name: 'Vitamin C Dewy Glow', hex: '#F2A65A', price: 619, fragrance: '—', taste: '—', features: 'Dewy glow finish, Vitamin C, cylindrical airless pump bottle' },
        { id: 'aqua-hydrating-gel', name: 'Aqua Hydrating Gel', hex: '#7CCFE0', price: 599, fragrance: '—', taste: '—', features: 'Lightweight hydrating gel texture, cylindrical airless pump bottle' }
      ]
    }
  ];

  LS.SKINCARE_COPY = [
    { t: 'Made for real routines', d: 'Lightweight textures that move with you — from lecture halls to late nights.' },
    { t: 'Colour that feels personal', d: 'Wearable everyday-to-bold shades, built around what you reach for first.' },
    { t: 'Sun care, sorted', d: 'Two sunscreen textures: Vitamin C Dewy Glow and Aqua Hydrating Gel.' }
  ];

  const slug = s => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  LS.slug = slug;

  /* ---------- groups: every image placement is a slot inside a group ---------- */
  const G = {}; const ORDER = [];
  function add(g) { G[g.id] = g; ORDER.push(g.id); }
  const pad = n => String(n).padStart(2, '0');

  add({ id: 'hero', section: 'Home page', title: 'Hero carousel', spec: 'hero', route: '#/home', max: 10,
    labels: ['Slide 1', 'Slide 2', 'Slide 3', 'Slide 4'], extra: i => 'Slide ' + (i + 1),
    file: (i) => 'hero/hero-slide-' + (i + 1) });
  add({ id: 'categories', section: 'Home page', title: 'Shop by Category', spec: 'category', route: '#/home', max: 8,
    labels: ['Lip Gloss', 'Lip Tint', 'Tinted Lip Balm', 'Sunscreen'], extra: i => 'Collection ' + (i + 1),
    links: ['#/product/lip-gloss', '#/product/lip-tint', '#/product/tinted-lip-balm', '#/product/sunscreen'],
    file: (i, l) => 'categories/' + slug(l) });
  add({ id: 'genz', section: 'Home page', title: 'Made for Gen Z — portrait cards', spec: 'genz', route: '#/home', max: 6,
    labels: ['Sunscreen', 'Moisturiser', 'Mist'], extra: i => 'Card ' + (i + 1),
    file: (i, l) => 'genz/genz-' + slug(l) });
  add({ id: 'skincare', section: 'Home page', title: 'Skincare That Gets You — slides', spec: 'skincare', route: '#/home', max: 6,
    labels: ['Slide 1', 'Slide 2', 'Slide 3'], extra: i => 'Slide ' + (i + 1),
    file: (i) => 'skincare/skincare-slide-' + (i + 1) });
  add({ id: 'moodboard', section: 'Home page', title: 'Moodboard drag cards', spec: 'moodboard', route: '#/home', max: 10,
    labels: ['Card 1', 'Card 2', 'Card 3', 'Card 4', 'Card 5', 'Card 6'], extra: i => 'Card ' + (i + 1),
    file: (i) => 'moodboard/moodboard-' + (i + 1) });
  add({ id: 'testimonials', section: 'Home page', title: 'Testimonial photo cards', spec: 'testimonial', route: '#/home', max: 8,
    labels: ['Review 1', 'Review 2', 'Review 3'], extra: i => 'Review ' + (i + 1),
    file: (i) => 'testimonials/testimonial-' + (i + 1) });
  add({ id: 'instagram', section: 'Home page', title: 'Instagram / community feed', spec: 'instagram', route: '#/home', max: 16,
    labels: ['Post 1', 'Post 2', 'Post 3', 'Post 4', 'Post 5', 'Post 6', 'Post 7', 'Post 8'], extra: i => 'Post ' + (i + 1),
    file: (i) => 'instagram/instagram-' + (i + 1) });

  LS.BANNERS = [
    { key: 'products', label: 'Products', route: '#/shop', title: 'Shop all', sub: 'Lips, sun care and everything in between.' },
    { key: 'care', label: 'Care', route: '#/care', title: 'Care', sub: 'Everyday essentials for skin and lips.' },
    { key: 'collections', label: 'Collections', route: '#/collections', title: 'Collections', sub: 'Shop by what you reach for first.' },
    { key: 'new-arrivals', label: 'New Arrivals', route: '#/new-arrivals', title: 'New arrivals', sub: 'Fresh drops, just landed.' },
    { key: 'sunscreen', label: 'Sunscreen', route: '#/sunscreen', title: 'Sunscreen', sub: 'Vitamin C Dewy Glow & Aqua Hydrating Gel.' },
    { key: 'science-about', label: 'About / Science', route: '#/about', title: 'About Luerist', sub: 'Designed by students, for a generation that wants makeup to feel personal.' }
  ];
  add({ id: 'banners', section: 'Page banners', title: 'Page banners (6 masters)', spec: 'banner', fixed: true,
    keys: LS.BANNERS.map(b => b.key), labels: LS.BANNERS.map(b => b.label),
    routeFor: key => (LS.BANNERS.find(b => b.key === key) || {}).route,
    file: (i, l, key) => 'banners/' + key });

  LS.PRODUCTS.forEach(p => {
    p.shades.forEach(s => {
      add({ id: 'p.' + p.id + '.' + s.id, section: 'Product images', title: p.name + ' — ' + s.name, product: p.id, shade: s.id,
        spec: 'product', route: '#/product/' + p.id + '?shade=' + s.id, max: 12, labels: p.slots.slice(),
        extra: i => 'Extra image ' + (i + 1), hex: s.hex,
        file: (i, l) => 'products/' + p.id + '/' + p.id + '-' + s.id + '-' + pad(i + 1) + '-' + slug(l) });
    });
  });
  LS.PRODUCTS.forEach(p => {
    add({ id: 'ugc.' + p.id, section: 'Customer review photos', title: p.name + ' — customer photos', spec: 'ugc', product: p.id,
      route: '#/product/' + p.id, max: 12, labels: ['Customer photo 1', 'Customer photo 2', 'Customer photo 3', 'Customer photo 4'],
      extra: i => 'Customer photo ' + (i + 1), file: (i) => 'reviews/' + p.id + '-customer-' + (i + 1) });
  });
  add({ id: 'brand', section: 'Brand assets', title: 'Logo · app icon · OG image · QR', fixed: true, route: '#/brand',
    keys: ['logo', 'appicon', 'og', 'qr'], labels: ['Navbar logo', 'App icon / favicon', 'Social share (OG)', 'Payment QR code'],
    specs: { logo: 'logo', appicon: 'appicon', og: 'og', qr: 'qr' },
    file: (i, l, key) => 'brand/' + ({ logo: 'luerist-logo', appicon: 'luerist-app-icon-512', og: 'og-image-1200x630', qr: 'payment-qr' })[key] });

  LS.GROUPS = G;
  LS.GROUP_ORDER = ORDER;
  LS.product = id => LS.PRODUCTS.find(p => p.id === id);
})(window.LS);
