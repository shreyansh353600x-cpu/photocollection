# Luerist · Image Studio

A preview copy of the Luerist storefront for **choosing website images**. Every image box uses the exact frame from *Luerist – Image Production Specs v1.0*, so you see each photo the way it will appear on the live site (mobile, tablet and desktop) before it goes to the main website.

No build step and no server — it's plain HTML/CSS/JS. Open it on GitHub Pages or Vercel, or run any static server locally (`python3 -m http.server`, then open http://localhost:8000).

## What's inside

| Placement | Frame on the site | Upload size |
|---|---|---|
| Hero carousel (swipe, arrows, dots, autoplay) | 16:9 mobile → 2.25:1 desktop, cover | 2560 × 1138 (min 1920 × 853) |
| Page banners ×6 (products, care, collections, new-arrivals, sunscreen, science-about) | full width × 250 / 300 / 340 px, compact 1280 × 120 | 1920 × 1080 |
| Product galleries — every shade / variant, 7 named images each | square, contain, ~550 px · lightbox ~768 px · cards ~308 px | 1500 × 1500 (min 1200) |
| Shop by Category | 232 × 243 mobile · 296 × 262 desktop | 1000 × 885 |
| Made for Gen Z cards | 4:5, 215–275 px | 600 × 750 |
| Skincare That Gets You slides + next preview | ~429 px square | 1000 × 1000 |
| Moodboard drag cards | 4:5 photo in a 128–256 px card | 600 × 750 |
| Testimonial photo cards | ~331 × 400, face anchored top | 900 × 900 |
| Instagram / community feed | 4:5, ~304 × 380 | 800 × 1000 |
| Customer review photos | 80–96 px thumbs, 512 px lightbox | 1000 px long edge |
| Logo, app icon, OG image, payment QR | with navbar / browser tab / WhatsApp / POS previews | see Brand assets page |

Product slots (per shade):

- **Lip Gloss** — Caramel / Cocoa Nude, Velvet Fig, Milky Pink, Sheer Mauve Rose (signature)
- **Lip Tint** — Raspberry Berry, Dusty Rose, Deep Reddish-Brown
- **Tinted Lip Balm** — Rose Nude, Cherry Wine
- **Sunscreen** — Vitamin C Dewy Glow, Aqua Hydrating Gel

## How to use

1. **Edit mode** — click any dashed box (or drag files onto it). Each dark bar above a section shows the upload size, crop type and tips, plus:
   - **− / +** to change how many images are in that set (e.g. add an 8th image to a shade, up to 12)
   - **Upload multiple** to fill the empty boxes of a set in order
2. On a filled image: **↑** replace · **+** add an alternative to compare (‹ 1/3 › switches between them) · **copy** use it for the same slot in every shade · **bin** remove.
3. The badge on each image is checked against the spec: green = right size, amber = smaller than recommended or a different ratio, red = too small or wrong format.
4. **Preview** (or press **P**) hides all the editing tools, so the page looks exactly like the live site. Switch between **Mobile / Tablet / Desktop**.
5. **Safe zones** shows the crop guides from the spec (hero centre 79%, banner right half, product central 85%, outer 10% on cover crops).
6. **All images** lists every slot with its status — filter by Empty / To check / Perfect, and jump straight to any slot.
7. **Export** downloads a ZIP of the selected images with drop-in file names (optionally converted to WebP, quality 82) and a `manifest.csv`.

### Crop & zoom

Every image has an **Adjust** (crop) button: drag to move, scroll / pinch / slider to zoom, straighten, rotate 90°, flip, pick the frame ratio from the spec and the fill colour for empty space. Safe zones and a grid are shown on top. The original is kept — the cropped copy is saved at the spec upload size (never upscaled), and **Use original** undoes it.

### Final check for new images (Arnav / Adarsh)

Images that were already in the studio are fine as they are. Every **new** upload or crop gets a purple **Needs final** tag. Arnav or Adarsh resize + enhance it, then tap **Mark final** (the badge, the ✓ button on the image, or the row in All images → *Needs final*), tick *Resized to the exact size* and *Quality enhanced*, and pick their name. Everyone then sees **Final · Arnav**. Replacing or re-cropping an image makes it *Needs final* again. Export can skip images that aren't final yet, and `manifest.csv` lists who marked each one and when. Names are in `LS.FINALIZERS` (`assets/js/config.js`).

### Save for the whole team

On the live Vercel site there is a **Save** button. Uploads, crops and changes stay on your device until you press **Save** (or Ctrl/⌘ + S); then everyone who opens the link sees them. The studio refreshes itself every ~45 s and whenever you come back to the tab.

- Saving asks once per device for the **team passcode** (Vercel → project `photocollection` → Settings → Environment Variables → `STUDIO_PASSCODE`; change it there and redeploy).
- Only the slots you changed are written, so two people working on different images at the same time never overwrite each other.
- Files over ~4 MB are re-encoded (same pixel size) before upload.
- Images live in the Vercel Blob store `luerist-photocollection` (connected as `BLOB_READ_WRITE_TOKEN`).

**Backup / Restore** in All images still downloads everything as a ZIP. When the site is opened from disk or another host (no `/api`), the studio keeps images in that browser only.

## Project layout

- `index.html`, `assets/` — the studio (plain HTML/CSS/JS, no build)
- `api/state.js` · `api/upload.js` · `api/save.js` — Vercel Functions for the team cloud
- `vercel.json` — `/media/*` serves the Blob images from the same site so crop/export can read them

## Changing products

Shades, prices, slot names and sizes live in `assets/js/config.js`.
