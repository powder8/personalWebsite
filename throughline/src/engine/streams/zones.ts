/**
 * Time in zones from stored histograms, and chart-sized series. Pure.
 *
 * Histograms are stored in fixed buckets (metrics.ts) so zones can be drawn
 * with today's thresholds even for a workout from last year.
 */
import { HR_BUCKET, POWER_BUCKET } from './metrics';
import type { Streams } from './types';

export interface ZoneBand {
  name: string;
  /** Lower bound (inclusive); the top zone has no upper bound. */
  lo: number;
  seconds: number;
}

/** Five heart-rate zones as a share of max heart rate: 60/70/80/90%. */
export function hrZoneBounds(maxHr: number): number[] {
  return [0, 0.6, 0.7, 0.8, 0.9].map((f) => Math.round(maxHr * f));
}
export const HR_ZONE_NAMES = ['Recovery', 'Endurance', 'Tempo', 'Threshold', 'Max'];

/** Coggan's power zones as a share of FTP: 55/75/90/105/120%. */
export function powerZoneBounds(ftp: number): number[] {
  return [0, 0.55, 0.75, 0.9, 1.05, 1.2].map((f) => Math.round(ftp * f));
}
export const POWER_ZONE_NAMES = ['Recovery', 'Endurance', 'Tempo', 'Threshold', 'VO2 max', 'Anaerobic'];

/**
 * Seconds per zone. A bucket that straddles a boundary is split in proportion,
 * which is exact enough at 5 bpm / 10 W buckets.
 */
export function timeInZones(hist: Record<string, number> | undefined, bounds: number[], names: string[], bucket: number): ZoneBand[] {
  const out = bounds.map((lo, i) => ({ name: names[i] ?? `Zone ${i + 1}`, lo, seconds: 0 }));
  for (const [k, secs] of Object.entries(hist ?? {})) {
    const lo = Number(k);
    const hi = lo + bucket;
    for (let z = 0; z < bounds.length; z++) {
      const zlo = bounds[z];
      const zhi = z + 1 < bounds.length ? bounds[z + 1] : Infinity;
      const overlap = Math.max(0, Math.min(hi, zhi) - Math.max(lo, zlo));
      if (overlap > 0) out[z].seconds += (secs * overlap) / bucket;
    }
  }
  for (const b of out) b.seconds = Math.round(b.seconds);
  return out;
}

export const hrZones = (hist: Record<string, number> | undefined, maxHr: number) =>
  timeInZones(hist, hrZoneBounds(maxHr), HR_ZONE_NAMES, HR_BUCKET);
export const powerZones = (hist: Record<string, number> | undefined, ftp: number) =>
  timeInZones(hist, powerZoneBounds(ftp), POWER_ZONE_NAMES, POWER_BUCKET);

/** A chart-sized copy of the streams: about `target` points, each the mean of its slice. */
export interface ChartSeries {
  /** Seconds from the start. */
  t: number[];
  /** Kilometres from the start. */
  km?: number[];
  hr?: (number | null)[];
  /** Metres per second. */
  v?: (number | null)[];
  w?: (number | null)[];
  alt?: (number | null)[];
  cad?: (number | null)[];
}

export function downsample(s: Streams, target = 500): ChartSeries {
  const n = s.t.length;
  const step = Math.max(1, Math.ceil(n / target));
  const out: ChartSeries = { t: [] };
  const chans = ['hr', 'v', 'w', 'alt', 'cad'] as const;
  for (const c of chans) if (s[c]) out[c] = [];
  if (s.d) out.km = [];
  for (let i = 0; i < n; i += step) {
    const end = Math.min(n, i + step);
    out.t.push(s.t[i]);
    if (s.d) out.km!.push(Math.round(s.d[end - 1] / 10) / 100);
    for (const c of chans) {
      const xs = s[c];
      if (!xs) continue;
      let a = 0;
      let k = 0;
      for (let j = i; j < end; j++) {
        // A zero heart rate or cadence is a dropout, not a reading.
        if ((c === 'hr' || c === 'cad') && xs[j] <= 0) continue;
        a += xs[j];
        k++;
      }
      out[c]!.push(k ? Math.round((a / k) * 100) / 100 : null);
    }
  }
  return out;
}
