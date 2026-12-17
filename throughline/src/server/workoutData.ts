/**
 * Everything the workout page shows from per-second data, in one call.
 */
import 'server-only';
import type { DB } from '@/db';
import { getStreams } from './activityStreams';
import { estimateMaxHr, getActivityAchievements } from './records';
import { getAthleteFtp } from '@/db/powerConfig';
import { downsample, hrZones, powerZones, type ChartSeries, type ZoneBand } from '@/engine/streams/zones';
import type { StreamMetrics } from '@/engine/streams/metrics';
import type { Achievement } from '@/engine/streams/records';

export interface WorkoutData {
  series: ChartSeries | null;
  metrics: StreamMetrics | null;
  hr: { zones: ZoneBand[]; maxHr: number } | null;
  power: { zones: ZoneBand[]; ftp: number } | null;
  achievements: Achievement[];
  /** 'ok' | 'none' | 'error' | null (not fetched yet). */
  status: string | null;
}

export async function getWorkoutData(
  db: DB,
  athleteId: string,
  activity: { id: string; streamsStatus: string | null; streamMetrics: unknown },
  today: string,
): Promise<WorkoutData> {
  const metrics = (activity.streamMetrics as StreamMetrics | null) ?? null;
  const [streams, achievements, maxHr, ftp] = await Promise.all([
    activity.streamsStatus === 'ok' ? getStreams(db, athleteId, activity.id) : Promise.resolve(null),
    metrics ? getActivityAchievements(db, athleteId, activity.id) : Promise.resolve([]),
    metrics?.hrHist ? estimateMaxHr(db, athleteId, today) : Promise.resolve(null),
    metrics?.powerHist ? getAthleteFtp(db, athleteId) : Promise.resolve(null),
  ]);
  return {
    series: streams ? downsample(streams, 500) : null,
    metrics,
    hr: metrics?.hrHist && maxHr ? { zones: hrZones(metrics.hrHist, maxHr), maxHr } : null,
    power: metrics?.powerHist && ftp ? { zones: powerZones(metrics.powerHist, ftp), ftp } : null,
    achievements,
    status: activity.streamsStatus,
  };
}
