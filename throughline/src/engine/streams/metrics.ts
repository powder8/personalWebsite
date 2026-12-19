/**
 * What one activity's per-second data says: best efforts (the raw material
 * for personal records and the power curve), heart-rate and power histograms
 * (so zones can be drawn later with whatever thresholds apply then), and
 * efficiency. Pure.
 */
import { bestRollingAvgWatts } from '@/lib/ftpEstimate';
import type { Streams } from './types';

/** Durations (seconds) for the power curve and power records. */
export const POWER_DURATIONS = [5, 15, 30, 60, 120, 300, 600, 1200, 1800, 3600] as const;
/** Distances (metres) for running records. */
export const RUN_DISTANCES = [400, 1000, 1609.344, 3000, 5000, 10000, 21097.5, 42195] as const;
/** Distances (metres) for riding records. */
export const RIDE_DISTANCES = [10000, 20000, 40000, 100000] as const;

/** Histogram bucket widths. */
export const HR_BUCKET = 5;
export const POWER_BUCKET = 10;
/** A gap longer than this is a pause, not time at the last reading. */
const MAX_DT = 30;

export interface StreamMetrics {
  version: 1;
  /** Seconds covered by the streams, and how many of them were moving. */
  elapsedSeconds: number;
  movingSeconds: number;
  /** Seconds in each bucket: key = bucket floor (bpm or watts). */
  hrHist?: Record<string, number>;
  powerHist?: Record<string, number>;
  avgHr?: number;
  maxHr?: number;
  avgPower?: number;
  normalizedPower?: number;
  /** Best average watts for each duration (key: seconds). */
  bestPower?: Record<string, number>;
  /** Fastest time (seconds) for each distance (key: metres). */
  bestTime?: Record<string, number>;
  /**
   * Efficiency factor: output per heartbeat. Runs: metres per minute ÷ HR.
   * Rides: normalized power ÷ HR. Higher over weeks at similar effort = fitter.
   */
  efficiency?: number;
  /**
   * Aerobic decoupling, percent: how much efficiency fell from the first half
   * to the second. Under about 5% on a long steady session = good endurance.
   */
  decouplingPct?: number;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Seconds each sample stands for (time until the next, capped at a pause). */
export function weights(t: number[]): number[] {
  return t.map((x, i) => (i + 1 < t.length ? Math.min(MAX_DT, Math.max(0, t[i + 1] - x)) : 0));
}

export function moving(s: Streams, wt: number[]): boolean[] {
  return s.t.map((_, i) => (s.mov ? s.mov[i] === 1 : s.v ? s.v[i] > 0.5 : wt[i] > 0));
}

function histogram(values: number[], wt: number[], include: boolean[], bucket: number, min: number): Record<string, number> {
  const h: Record<string, number> = {};
  for (let i = 0; i < values.length; i++) {
    if (!include[i] || values[i] < min || wt[i] <= 0) continue;
    const k = String(Math.floor(values[i] / bucket) * bucket);
    h[k] = (h[k] ?? 0) + wt[i];
  }
  return h;
}

export function weightedMean(values: number[], wt: number[], include: boolean[], min = 1): number | undefined {
  let a = 0;
  let b = 0;
  for (let i = 0; i < values.length; i++) {
    if (!include[i] || values[i] < min) continue;
    a += values[i] * wt[i];
    b += wt[i];
  }
  return b > 0 ? a / b : undefined;
}

/** Resample to 1 Hz by holding the last value (gaps longer than a pause become 0). */
export function perSecond(t: number[], x: number[]): number[] {
  const end = t[t.length - 1];
  const out = new Array<number>(Math.max(0, Math.floor(end) + 1)).fill(0);
  for (let i = 0; i < t.length; i++) {
    const until = i + 1 < t.length ? Math.min(t[i + 1], t[i] + MAX_DT) : t[i] + 1;
    for (let s = Math.floor(t[i]); s < until && s < out.length; s++) out[s] = x[i];
  }
  return out;
}

/** Coggan normalized power: 30-second rolling average, raised to the 4th, mean, 4th root. */
export function normalizedPower(t: number[], w: number[]): number | undefined {
  const p = perSecond(t, w);
  if (p.length < 60) return undefined;
  let acc = 0;
  let run = 0;
  let n = 0;
  for (let i = 0; i < p.length; i++) {
    run += p[i];
    if (i >= 30) run -= p[i - 30];
    if (i >= 29) {
      acc += (run / 30) ** 4;
      n++;
    }
  }
  return n ? (acc / n) ** 0.25 : undefined;
}

/**
 * Fastest elapsed time to cover `meters` anywhere in the activity, with the
 * start and end interpolated between samples. Null if it never covers that far.
 */
export function bestTimeForDistance(t: number[], d: number[], meters: number): number | null {
  const n = Math.min(t.length, d.length);
  if (n < 2 || d[n - 1] - d[0] < meters) return null;
  let best = Infinity;
  let i = 0;
  for (let j = 1; j < n; j++) {
    // Largest i with d[j] - d[i] >= meters.
    while (i + 1 < j && d[j] - d[i + 1] >= meters) i++;
    if (d[j] - d[i] < meters) continue;
    // Interpolate the start inside [i, i+1] so the window is exactly `meters`.
    const target = d[j] - meters;
    const span = d[i + 1] - d[i];
    const frac = span > 0 ? Math.min(1, Math.max(0, (target - d[i]) / span)) : 0;
    const start = t[i] + frac * (t[i + 1] - t[i]);
    best = Math.min(best, t[j] - start);
  }
  return Number.isFinite(best) && best > 0 ? Math.round(best * 10) / 10 : null;
}

/** Efficiency over a slice of samples (see StreamMetrics.efficiency). */
function efficiencyOf(s: Streams, wt: number[], include: boolean[], sport: string): number | undefined {
  if (!s.hr) return undefined;
  const hr = weightedMean(s.hr, wt, include, 60);
  if (!hr) return undefined;
  if (sport === 'bike' && s.w) {
    const idx = s.t.map((_, i) => i).filter((i) => include[i]);
    if (idx.length < 60) return undefined;
    const np = normalizedPower(idx.map((i) => s.t[i] - s.t[idx[0]]), idx.map((i) => s.w![i]));
    return np ? np / hr : undefined;
  }
  if (s.v) {
    const v = weightedMean(s.v, wt, include, 0.5);
    return v ? (v * 60) / hr : undefined;
  }
  return undefined;
}

export function computeStreamMetrics(s: Streams, sport: string): StreamMetrics {
  const wt = weights(s.t);
  const mov = moving(s, wt);
  const all = s.t.map(() => true);
  const elapsed = s.t[s.t.length - 1] - s.t[0];
  const m: StreamMetrics = {
    version: 1,
    elapsedSeconds: elapsed,
    movingSeconds: Math.round(sum(wt.filter((_, i) => mov[i]))),
  };

  if (s.hr && s.hr.some((h) => h > 0)) {
    m.hrHist = histogram(s.hr, wt, mov, HR_BUCKET, 40);
    const avg = weightedMean(s.hr, wt, mov, 40);
    if (avg) m.avgHr = Math.round(avg);
    m.maxHr = Math.max(...s.hr);
  }

  if (s.w && s.w.some((x) => x > 0)) {
    m.powerHist = histogram(s.w, wt, all, POWER_BUCKET, 0);
    const avg = weightedMean(s.w, wt, all, 0);
    if (avg != null) m.avgPower = Math.round(avg);
    const np = normalizedPower(s.t, s.w);
    if (np) m.normalizedPower = Math.round(np);
    const best: Record<string, number> = {};
    for (const dur of POWER_DURATIONS) {
      if (elapsed < dur) break;
      const b = bestRollingAvgWatts(s.t, s.w, dur);
      if (b > 0) best[String(dur)] = Math.round(b);
    }
    if (Object.keys(best).length) m.bestPower = best;
  }

  if (s.d) {
    const dists = sport === 'run' ? RUN_DISTANCES : sport === 'bike' ? RIDE_DISTANCES : [];
    const best: Record<string, number> = {};
    for (const dist of dists) {
      const bt = bestTimeForDistance(s.t, s.d, dist);
      if (bt == null) break;
      best[String(dist)] = bt;
    }
    if (Object.keys(best).length) m.bestTime = best;
  }

  const eff = efficiencyOf(s, wt, mov, sport);
  if (eff) m.efficiency = Math.round(eff * 1000) / 1000;

  // Decoupling only means something on a long, steady effort.
  if (m.movingSeconds >= 40 * 60 && s.hr) {
    const half = s.t[0] + elapsed / 2;
    const first = s.t.map((x, i) => mov[i] && x < half);
    const second = s.t.map((x, i) => mov[i] && x >= half);
    const e1 = efficiencyOf(s, wt, first, sport);
    const e2 = efficiencyOf(s, wt, second, sport);
    if (e1 && e2) m.decouplingPct = Math.round(((e1 - e2) / e1) * 1000) / 10;
  }
  return m;
}
