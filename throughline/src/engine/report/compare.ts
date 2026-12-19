/**
 * Progress, read from one workout: how it compares with the athlete's own
 * similar sessions, and where their efficiency is heading. Pure.
 *
 * Efficiency (output per heartbeat) is only comparable between sessions done at
 * a similar effort, length and terrain, so the filters here are strict. With too
 * few matches the answer is "not enough yet", never a guess.
 */

export interface PastSession {
  activityId: string;
  day: string; // YYYY-MM-DD
  movingSeconds: number;
  avgHr: number | null;
  efficiency: number | null;
  decouplingPct: number | null;
  /** Meters climbed per kilometer. */
  climbPerKm: number | null;
}

export const MIN_SIMILAR = 3;
/**
 * Day-to-day noise (heat, wind, sleep) moves efficiency about this much.
 * Riding speed also swings with wind and drafting, so it needs a bigger change.
 */
export const NOISE_PCT = 2;
export const NOISE_PCT_RIDE_SPEED = 4;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
const r1 = (n: number) => Math.round(n * 10) / 10;

export interface SimilarComparison {
  count: number;
  /** This session's efficiency against the median of the similar ones, percent. */
  pct: number;
  direction: 'better' | 'same' | 'worse';
  usualEfficiency: number;
  /** Rank by efficiency among this session and the similar ones; 1 = most efficient. */
  rank: number;
}

export function similarSessions(current: PastSession, past: PastSession[]): PastSession[] {
  if (!current.avgHr || !current.efficiency) return [];
  return past.filter((p) => {
    if (p.activityId === current.activityId || !p.avgHr || !p.efficiency) return false;
    const age = daysBetween(p.day, current.day);
    if (age <= 0 || age > 180) return false;
    const ratio = p.movingSeconds / current.movingSeconds;
    if (ratio < 0.6 || ratio > 1.6) return false;
    if (Math.abs(p.avgHr - current.avgHr!) > 7) return false;
    return !(p.climbPerKm != null && current.climbPerKm != null && Math.abs(p.climbPerKm - current.climbPerKm) > 8);
  });
}

export function compareWithSimilar(current: PastSession, past: PastSession[], noise = NOISE_PCT): SimilarComparison | null {
  const same = similarSessions(current, past).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 10);
  if (same.length < MIN_SIMILAR) return null;
  const usual = median(same.map((p) => p.efficiency!));
  const pct = r1(((current.efficiency! - usual) / usual) * 100);
  return {
    count: same.length,
    pct,
    direction: pct >= noise ? 'better' : pct <= -noise ? 'worse' : 'same',
    usualEfficiency: usual,
    rank: 1 + same.filter((p) => p.efficiency! > current.efficiency!).length,
  };
}

export interface EfficiencyTrend {
  points: { day: string; value: number }[];
  /** Last four weeks against the eight before, percent. */
  pct: number;
  direction: 'up' | 'flat' | 'down';
}

/** Where efficiency is heading, from sessions near the athlete's usual heart rate. */
export function efficiencyTrend(sessions: PastSession[], asOf: string, noise = NOISE_PCT): EfficiencyTrend | null {
  const usable = sessions.filter((s) => {
    const age = daysBetween(s.day, asOf);
    return s.avgHr && s.efficiency && s.movingSeconds >= 20 * 60 && age >= 0 && age < 84;
  });
  if (usable.length < 6) return null;
  const hr = median(usable.map((s) => s.avgHr!));
  const steady = usable.filter((s) => Math.abs(s.avgHr! - hr) <= 10).sort((a, b) => a.day.localeCompare(b.day));
  const recent = steady.filter((s) => daysBetween(s.day, asOf) < 28);
  const before = steady.filter((s) => daysBetween(s.day, asOf) >= 28);
  if (recent.length < MIN_SIMILAR || before.length < MIN_SIMILAR) return null;
  const a = median(before.map((s) => s.efficiency!));
  const pct = r1(((median(recent.map((s) => s.efficiency!)) - a) / a) * 100);
  return {
    points: steady.map((s) => ({ day: s.day, value: s.efficiency! })),
    pct,
    direction: pct >= noise ? 'up' : pct <= -noise ? 'down' : 'flat',
  };
}
