/**
 * Strava push webhook.
 *
 *  GET  — subscription validation handshake: echo hub.challenge when the
 *         hub.verify_token matches our configured token.
 *  POST — event notification (object_type/object_id/aspect_type/owner_id). The
 *         body carries only ids, so we map owner → athlete and pull the
 *         activity, running it through the same normalize path as backfill.
 *
 * Returns 200 fast; Strava retries on non-2xx and disables slow endpoints.
 */
import { NextResponse, after } from 'next/server';
import { getDb } from '@/db';
import { getProvider } from '@/providers';
import { stravaEnv } from '@/providers/strava/env';
import { athleteIdForStravaOwner, fetchAndIngestActivityById } from '@/server/strava';
import { ensureAutoFtp } from '@/server/autoFtp';
import { fetchStreamsForSourceRef } from '@/server/activityStreams';
import { reportNewActivity } from '@/server/workoutReport';
import { athleteToday } from '@/server/athleteToday';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge');
  if (mode === 'subscribe' && token === stravaEnv().verifyToken && challenge) {
    return NextResponse.json({ 'hub.challenge': challenge });
  }
  return NextResponse.json({ error: 'verification failed' }, { status: 403 });
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const strava = getProvider('strava');

  if (!(await strava.verifyWebhook(req, rawBody))) {
    return NextResponse.json({ error: 'invalid' }, { status: 401 });
  }

  let inbound;
  try {
    inbound = strava.parseWebhook(rawBody);
  } catch {
    return NextResponse.json({ error: 'malformed body' }, { status: 400 });
  }

  const db = await getDb();
  let handled = 0;
  const touched = new Set<string>();
  const newStreams: { athleteId: string; sourceRef: string }[] = [];
  for (const item of inbound) {
    const e = item.payload as { object_id?: number; aspect_type?: string };
    if (e.aspect_type === 'delete') continue; // we keep history; ignore deletes for now
    if (!item.providerUserId || e.object_id == null) continue;
    const athleteId = await athleteIdForStravaOwner(db, item.providerUserId);
    if (!athleteId) continue; // unmapped owner, nothing to attribute yet
    try {
      await fetchAndIngestActivityById(db, athleteId, e.object_id);
      handled++;
      touched.add(athleteId);
      newStreams.push({ athleteId, sourceRef: `strava:${e.object_id}` });
    } catch {
      /* swallow: respond 200 so Strava doesn't disable the endpoint */
    }
  }
  // A new ride may move the FTP. That costs a few Strava calls, so it runs
  // after the response (Strava wants a fast 200); throttled inside.
  if (touched.size) {
    after(async () => {
      // Per-second data first: the workout page and records need it.
      for (const n of newStreams) {
        try {
          await fetchStreamsForSourceRef(db, n.athleteId, n.sourceRef);
          // Then the report, so it's already written when the athlete opens it.
          await reportNewActivity(db, n.athleteId, n.sourceRef);
        } catch {
          /* best-effort: the backfill retries untried activities, and the page builds the report on view */
        }
      }
      for (const athleteId of touched) {
        try {
          await ensureAutoFtp(db, athleteId, { today: await athleteToday(athleteId) });
        } catch {
          /* best-effort */
        }
      }
    });
  }
  return NextResponse.json({ handled }, { status: 200 });
}
