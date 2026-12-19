// GET /api/state — the team's saved images (everyone sees this)
import { configured, needsPass, readState, json } from './_studio.js';

export async function GET(request) {
  if (!configured()) return json({ configured: false });
  const fresh = new URL(request.url).searchParams.get('fresh') === '1';
  try {
    const { state } = await readState(fresh);
    return json({ configured: true, needsPass: needsPass(), ...state });
  } catch (e) {
    console.error('state read failed', e);
    return json({ configured: true, error: 'Could not read the team images right now' }, 502);
  }
}
