/**
 * Personal records and recent achievements, from each activity's stored
 * stream metrics. Cheap: reads only the small metrics column.
 */
import 'server-only';
import { and, desc, eq, gte, isNotNull, lte, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { activities } from '@/db/schema';
import { achievements, currentRecords, effortsOf, type Achievement, type Effort, type RecordRow } from '@/engine/streams/records';
import type { StreamMetrics } from '@/engine/streams/metrics';

export interface RecordsSummary {
  records: RecordRow[];
  /** Top-three finishes in the last `recentDays`, newest first. */
  recent: Achievement[];
  /** Strava activities with per-second data, and those still to fetch. */
  withStreams: number;
  pending: number;
}

async function allEfforts(db: DB, athleteId: string): Promise<Effort[]> {
  const rows = await db
    .select({ id: activities.id, start: activities.startTime, sport: activities.sport, m: activities.streamMetrics })
    .from(activities)
    .where(and(eq(activities.athleteId, athleteId), isNotNull(activities.streamMetrics)));
  return rows.flatMap((r) => effortsOf(r.id, r.start.toISOString().slice(0, 10), r.sport, r.m as StreamMetrics));
}

export async function getRecordsSummary(db: DB, athleteId: string, today: string, recentDays = 30): Promise<RecordsSummary> {
  const efforts = await allEfforts(db, athleteId);
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - recentDays * 86400000).toISOString().slice(0, 10);
  // One line per record: if the 5K record fell twice this month, show the latest.
  const latest = new Map<string, Achievement>();
  for (const a of achievements(efforts)) {
    if (a.day < since) continue;
    const k = `${a.sport}:${a.kind}:${a.key}`;
    const prev = latest.get(k);
    if (!prev || a.day > prev.day || (a.day === prev.day && a.rank < prev.rank)) latest.set(k, a);
  }
  const recent = [...latest.values()].sort((a, b) => b.day.localeCompare(a.day) || a.rank - b.rank);
  const [counts] = await db
    .select({
      ok: sql<number>`count(*) filter (where ${activities.streamsStatus} = 'ok')`.mapWith(Number),
      pending: sql<number>`count(*) filter (where ${activities.streamsStatus} is null and ${activities.sourceRef} like 'strava:%' and ${activities.sport} in ('run','bike','swim','cross_train','other'))`.mapWith(Number),
    })
    .from(activities)
    .where(eq(activities.athleteId, athleteId));
  return { records: currentRecords(efforts), recent, withStreams: counts?.ok ?? 0, pending: counts?.pending ?? 0 };
}

/** Top-three finishes set in one activity (judged against everything before it). */
export async function getActivityAchievements(db: DB, athleteId: string, activityId: string): Promise<Achievement[]> {
  const efforts = await allEfforts(db, athleteId);
  return achievements(efforts)
    .filter((a) => a.activityId === activityId)
    .sort((a, b) => a.rank - b.rank || a.kind.localeCompare(b.kind) || a.key - b.key);
}

/**
 * Max heart rate for zones: the second-highest activity max in the last year,
 * so one sensor spike does not set it. Null with fewer than three readings.
 */
export async function estimateMaxHr(db: DB, athleteId: string, today: string): Promise<number | null> {
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - 365 * 86400000);
  const rows = await db
    .select({ hr: activities.maxHr })
    .from(activities)
    .where(and(eq(activities.athleteId, athleteId), gte(activities.startTime, since), isNotNull(activities.maxHr), lte(activities.maxHr, 220)))
    .orderBy(desc(activities.maxHr))
    .limit(3);
  if (rows.length < 3) return null;
  return rows[1].hr;
}

