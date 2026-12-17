/**
 * Personal records from best efforts. Pure.
 *
 * Records are judged in date order, so "a PR" means the best ever AT THE TIME
 * of that activity, which is what an athlete remembers. Recomputed from all
 * efforts on read, so a late backfill of old workouts never leaves a stale
 * record behind.
 */
import { POWER_DURATIONS, RIDE_DISTANCES, RUN_DISTANCES, type StreamMetrics } from './metrics';

export type RecordKind = 'time' | 'power';

export interface Effort {
  activityId: string;
  day: string; // YYYY-MM-DD
  sport: string;
  kind: RecordKind;
  /** Metres for a time record, seconds for a power record. */
  key: number;
  /** Seconds for a time record (lower is better), watts for power (higher is better). */
  value: number;
}

export interface Achievement extends Effort {
  /** 1 = a personal record at the time, 2 and 3 = second and third best. */
  rank: 1 | 2 | 3;
  /** How many earlier efforts it was judged against. */
  prior: number;
  /** The record it beat (rank 1 only). */
  previousBest: number | null;
}

/** All best efforts in one activity's metrics. */
export function effortsOf(activityId: string, day: string, sport: string, m: StreamMetrics | null | undefined): Effort[] {
  if (!m) return [];
  const out: Effort[] = [];
  for (const [k, v] of Object.entries(m.bestTime ?? {})) out.push({ activityId, day, sport, kind: 'time', key: Number(k), value: v });
  for (const [k, v] of Object.entries(m.bestPower ?? {})) out.push({ activityId, day, sport, kind: 'power', key: Number(k), value: v });
  return out;
}

const better = (kind: RecordKind, a: number, b: number) => (kind === 'time' ? a < b : a > b);
const slot = (e: Pick<Effort, 'sport' | 'kind' | 'key'>) => `${e.sport}:${e.kind}:${e.key}`;

/** Fewer earlier efforts than this and a "record" is just a first attempt, not worth celebrating. */
export const MIN_PRIOR_FOR_PR = 2;

/** Every top-three finish at the time it happened, oldest first. */
export function achievements(efforts: Effort[]): Achievement[] {
  const sorted = [...efforts].sort((a, b) => a.day.localeCompare(b.day) || a.activityId.localeCompare(b.activityId));
  const top = new Map<string, Effort[]>();
  const count = new Map<string, number>();
  const out: Achievement[] = [];
  for (const e of sorted) {
    const k = slot(e);
    const list = top.get(k) ?? [];
    const prior = count.get(k) ?? 0;
    const rank = list.filter((x) => better(e.kind, x.value, e.value) || x.value === e.value).length + 1;
    if (rank <= 3 && prior >= MIN_PRIOR_FOR_PR) {
      out.push({ ...e, rank: rank as 1 | 2 | 3, prior, previousBest: rank === 1 && list.length ? list[0].value : null });
    }
    list.push(e);
    list.sort((a, b) => (better(e.kind, a.value, b.value) ? -1 : better(e.kind, b.value, a.value) ? 1 : 0));
    top.set(k, list.slice(0, 3));
    count.set(k, prior + 1);
  }
  return out;
}

export interface RecordRow {
  sport: string;
  kind: RecordKind;
  key: number;
  best: Effort;
  /** Efforts on file for this record. */
  attempts: number;
}

/** The current best for every record slot that has an effort, in a sensible display order. */
export function currentRecords(efforts: Effort[]): RecordRow[] {
  const by = new Map<string, RecordRow>();
  for (const e of efforts) {
    const k = slot(e);
    const row = by.get(k);
    if (!row) by.set(k, { sport: e.sport, kind: e.kind, key: e.key, best: e, attempts: 1 });
    else {
      row.attempts++;
      if (better(e.kind, e.value, row.best.value) || (e.value === row.best.value && e.day < row.best.day)) row.best = e;
    }
  }
  const order = (r: RecordRow) =>
    r.kind === 'time'
      ? (r.sport === 'run' ? 0 : 1000) + [...RUN_DISTANCES, ...RIDE_DISTANCES].indexOf(r.key as never)
      : 2000 + POWER_DURATIONS.indexOf(r.key as never);
  return [...by.values()].sort((a, b) => order(a) - order(b));
}

/** Human labels: "5K", "Half marathon", "20 min". */
export function recordLabel(kind: RecordKind, key: number): string {
  if (kind === 'power') return key < 60 ? `${key} s` : key < 3600 ? `${key / 60} min` : `${key / 3600} h`;
  const named: Record<string, string> = { '1609.344': 'Mile', '21097.5': 'Half marathon', '42195': 'Marathon' };
  if (named[String(key)]) return named[String(key)];
  return key >= 1000 ? `${key / 1000}K` : `${key} m`;
}
