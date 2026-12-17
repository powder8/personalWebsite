/**
 * Per-second activity data: fetch from Strava, store, and derive metrics.
 *
 * New activities are fetched as their webhook arrives. Older ones are
 * backfilled newest first in small batches (daily cron and on opening the
 * progress page), so a long history fills in without hitting Strava's rate
 * limits. Each activity is tried once; its `streams_status` records the result.
 */
import 'server-only';
import { and, desc, eq, inArray, isNull, like } from 'drizzle-orm';
import type { DB } from '@/db';
import { activities, activityStreams, connectedAccounts } from '@/db/schema';
import { stravaEnv } from '@/providers/strava/env';
import { ensureStravaAccessToken, getStravaAccount, type StravaAccount } from './strava';
import { fromStrava, STRAVA_STREAM_KEYS, type StravaStreamSet, type Streams } from '@/engine/streams/types';
import { computeStreamMetrics } from '@/engine/streams/metrics';

/** Sports whose streams we fetch. Strength, yoga and the like have nothing to chart. */
const STREAM_SPORTS = ['run', 'bike', 'swim', 'cross_train', 'other'] as const;

export class StravaRateLimited extends Error {}

interface Target {
  id: string;
  athleteId: string;
  sport: string;
  sourceRef: string | null;
}

async function fetchStravaStreams(token: string, stravaId: string): Promise<StravaStreamSet | null> {
  const { apiBaseUrl } = stravaEnv();
  const res = await fetch(`${apiBaseUrl}/activities/${stravaId}/streams?keys=${STRAVA_STREAM_KEYS}&key_by_type=true`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 429) throw new StravaRateLimited('Strava rate limit');
  if (res.status === 404) return null; // manual entry or deleted: no streams
  if (!res.ok) throw new Error(`Strava streams HTTP ${res.status}`);
  return (await res.json()) as StravaStreamSet;
}

/** Store streams and their metrics for one activity, replacing any earlier copy. */
export async function saveStreams(db: DB, t: Target, source: string, s: Streams): Promise<void> {
  const metrics = computeStreamMetrics(s, t.sport);
  await db
    .insert(activityStreams)
    .values({ activityId: t.id, athleteId: t.athleteId, source, sampleCount: s.t.length, data: s })
    .onConflictDoUpdate({
      target: activityStreams.activityId,
      set: { source, sampleCount: s.t.length, data: s, fetchedAt: new Date() },
    });
  await db
    .update(activities)
    .set({ streamsStatus: 'ok', streamsCheckedAt: new Date(), streamMetrics: metrics })
    .where(eq(activities.id, t.id));
}

async function mark(db: DB, id: string, status: 'none' | 'error') {
  await db.update(activities).set({ streamsStatus: status, streamsCheckedAt: new Date() }).where(eq(activities.id, id));
}

async function fetchOne(db: DB, token: string, t: Target): Promise<'ok' | 'none' | 'error'> {
  const stravaId = t.sourceRef?.startsWith('strava:') ? t.sourceRef.slice(7) : null;
  if (!stravaId) {
    await mark(db, t.id, 'none');
    return 'none';
  }
  try {
    const set = await fetchStravaStreams(token, stravaId);
    const s = set ? fromStrava(set, t.sport) : null;
    if (!s) {
      await mark(db, t.id, 'none');
      return 'none';
    }
    await saveStreams(db, t, 'strava', s);
    return 'ok';
  } catch (e) {
    if (e instanceof StravaRateLimited) throw e;
    await mark(db, t.id, 'error');
    return 'error';
  }
}

/** Fetch streams for one activity by its Strava source ref (webhook path). */
export async function fetchStreamsForSourceRef(db: DB, athleteId: string, sourceRef: string): Promise<void> {
  const [t] = await db
    .select({ id: activities.id, athleteId: activities.athleteId, sport: activities.sport, sourceRef: activities.sourceRef })
    .from(activities)
    .where(and(eq(activities.athleteId, athleteId), eq(activities.sourceRef, sourceRef)))
    .limit(1);
  if (!t || !(STREAM_SPORTS as readonly string[]).includes(t.sport)) return;
  const acct = await getStravaAccount(db, athleteId);
  if (!acct) return;
  await fetchOne(db, await ensureStravaAccessToken(db, acct), t);
}

export interface BackfillResult {
  fetched: number;
  none: number;
  errors: number;
  remaining: number;
  rateLimited: boolean;
}

/**
 * Fill in streams for up to `max` not-yet-tried Strava activities, newest
 * first. Stops early at a rate limit; the next run carries on.
 */
export async function backfillStreams(db: DB, athleteId: string, max = 25, acct?: StravaAccount | null): Promise<BackfillResult> {
  const out: BackfillResult = { fetched: 0, none: 0, errors: 0, remaining: 0, rateLimited: false };
  const account = acct === undefined ? await getStravaAccount(db, athleteId) : acct;
  const pending = await db
    .select({ id: activities.id, athleteId: activities.athleteId, sport: activities.sport, sourceRef: activities.sourceRef })
    .from(activities)
    .where(
      and(
        eq(activities.athleteId, athleteId),
        isNull(activities.streamsStatus),
        like(activities.sourceRef, 'strava:%'),
        inArray(activities.sport, [...STREAM_SPORTS]),
      ),
    )
    .orderBy(desc(activities.startTime))
    .limit(max + 1);
  if (!account || pending.length === 0) return { ...out, remaining: pending.length };
  const token = await ensureStravaAccessToken(db, account);
  const batch = pending.slice(0, max);
  let done = 0;
  for (const t of batch) {
    try {
      const r = await fetchOne(db, token, t);
      if (r === 'ok') out.fetched++;
      else if (r === 'none') out.none++;
      else out.errors++;
      done++;
    } catch {
      out.rateLimited = true;
      break;
    }
  }
  out.remaining = pending.length - done;
  return out;
}

/** Stored streams for one activity, or null. */
export async function getStreams(db: DB, athleteId: string, activityId: string): Promise<Streams | null> {
  const [row] = await db
    .select({ data: activityStreams.data })
    .from(activityStreams)
    .where(and(eq(activityStreams.activityId, activityId), eq(activityStreams.athleteId, athleteId)))
    .limit(1);
  return (row?.data as Streams | undefined) ?? null;
}

/**
 * Cron: backfill every Strava-connected athlete within one shared budget.
 * Strava allows 100 reads per 15 minutes per app, so stay well under it.
 */
export async function backfillAllStreams(db: DB, budget = 60): Promise<{ athletes: number; fetched: number; rateLimited: boolean }> {
  const rows = await db
    .select({ athleteId: connectedAccounts.athleteId })
    .from(connectedAccounts)
    .where(eq(connectedAccounts.provider, 'strava'));
  let left = budget;
  let fetched = 0;
  for (const { athleteId } of rows) {
    if (left <= 0) break;
    const r = await backfillStreams(db, athleteId, Math.min(left, 30)).catch(() => null);
    if (!r) continue;
    left -= r.fetched + r.none + r.errors;
    fetched += r.fetched;
    if (r.rateLimited) return { athletes: rows.length, fetched, rateLimited: true };
  }
  return { athletes: rows.length, fetched, rateLimited: false };
}
