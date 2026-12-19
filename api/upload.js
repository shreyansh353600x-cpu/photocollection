// POST /api/upload?id=<imageId> — body is the raw image file (max ~4.4 MB; the browser re-encodes bigger files)
import { put } from '@vercel/blob';
import { configured, passOk, extFor, validId, json } from './_studio.js';

const MAX = 4.4 * 1024 * 1024;

export async function POST(request) {
  if (!configured()) return json({ error: 'Team cloud storage is not connected' }, 503);
  if (!passOk(request)) return json({ error: 'Wrong team passcode' }, 401);
  const id = new URL(request.url).searchParams.get('id');
  if (!validId(id)) return json({ error: 'Bad image id' }, 400);
  const type = String(request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = extFor(type);
  if (!ext) return json({ error: 'Only JPG, PNG, WebP, AVIF, GIF or SVG images' }, 415);
  const buf = Buffer.from(await request.arrayBuffer());
  if (!buf.length) return json({ error: 'Empty file' }, 400);
  if (buf.length > MAX) return json({ error: 'File is larger than 4.4 MB' }, 413);
  try {
    const res = await put('img/' + id + '.' + ext, buf, { access: 'public', contentType: type, addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 31536000 });
    return json({ url: res.url, pathname: res.pathname });
  } catch (e) {
    console.error('upload failed', e);
    return json({ error: 'Upload to storage failed' }, 502);
  }
}
