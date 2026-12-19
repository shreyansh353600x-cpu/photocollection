// POST /api/save — merge one person's changed slots into the shared team state.
// Only the slots someone changed are written, so two people editing different slots never overwrite each other.
import { configured, passOk, readState, writeState, isConflict, cleanPatch, merge, json } from './_studio.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function POST(request) {
  if (!configured()) return json({ error: 'Team cloud storage is not connected' }, 503);
  if (!passOk(request)) return json({ error: 'Wrong team passcode' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  if (body && body.check) return json({ ok: true });
  const patch = cleanPatch(body);
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const { state, etag } = await readState(true);
      merge(state, patch, new Date().toISOString());
      await writeState(state, etag);
      return json({ ok: true, state });
    } catch (e) {
      if (!isConflict(e)) { console.error('save failed', e); return json({ error: 'Could not save right now' }, 502); }
      await sleep(80 + Math.random() * 250 * (attempt + 1));   // someone else saved at the same moment — re-read and merge again
    }
  }
  return json({ error: 'The studio is busy, please try again' }, 409);
}
