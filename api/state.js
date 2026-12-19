// GET /api/state — the team's saved images (everyone sees this)
import { configured, needsPass, readLatest, json } from './_studio.js';

export async function GET() {
  if (!configured()) return json({ configured: false });
  try {
    const state = await readLatest();
    return json({ configured: true, needsPass: needsPass(), app: (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 12), ...state });
  } catch (e) {
    console.error('state read failed', e);
    return json({ configured: true, error: 'Could not read the team images right now' }, 502);
  }
}
