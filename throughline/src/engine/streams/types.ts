/**
 * Per-second activity data, stored column-wise: one array per channel, all the
 * same length as `t`. Compact (no repeated keys) and easy to chart. Values are
 * rounded to what a sensor can actually resolve.
 */
export interface Streams {
  /** Seconds from the start (elapsed, so pauses show as gaps). */
  t: number[];
  /** Distance from the start, metres. */
  d?: number[];
  /** Heart rate, bpm. */
  hr?: number[];
  /** Speed, metres per second (smoothed by the device or Strava). */
  v?: number[];
  /** Power, watts. */
  w?: number[];
  /** Cadence: steps per minute for runs (both feet), rpm for rides. */
  cad?: number[];
  /** Altitude, metres. */
  alt?: number[];
  /** Position, [lat, lng] to 5 decimals (about 1 m). */
  ll?: [number, number][];
  /** 1 while moving, 0 while stopped (the device's own call). */
  mov?: (0 | 1)[];
}

export type StreamChannel = Exclude<keyof Streams, 't'>;

/** Strava's `key_by_type=true` streams response. */
export type StravaStreamSet = Partial<
  Record<
    'time' | 'distance' | 'heartrate' | 'velocity_smooth' | 'watts' | 'cadence' | 'altitude' | 'latlng' | 'moving',
    { data: unknown[] }
  >
>;

const r = (n: number, dp: number) => {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
};
const nums = (xs: unknown[] | undefined, dp: number): number[] | undefined =>
  xs && xs.length ? xs.map((x) => (typeof x === 'number' && Number.isFinite(x) ? r(x, dp) : 0)) : undefined;

/**
 * Strava streams → our stored shape. Strava reports run cadence per foot, so it
 * is doubled for runs to steps per minute.
 */
export function fromStrava(set: StravaStreamSet, sport: string): Streams | null {
  const t = set.time?.data;
  if (!Array.isArray(t) || t.length < 2) return null;
  const n = t.length;
  const fit = <T,>(xs: T[] | undefined): T[] | undefined => (xs && xs.length === n ? xs : undefined);
  const cad = nums(set.cadence?.data, 0);
  const out: Streams = {
    t: t.map((x) => (typeof x === 'number' ? Math.round(x) : 0)),
    d: fit(nums(set.distance?.data, 1)),
    hr: fit(nums(set.heartrate?.data, 0)),
    v: fit(nums(set.velocity_smooth?.data, 2)),
    w: fit(nums(set.watts?.data, 0)),
    cad: fit(cad && sport === 'run' ? cad.map((c) => c * 2) : cad),
    alt: fit(nums(set.altitude?.data, 1)),
    ll: fit(
      set.latlng?.data?.map((p) =>
        Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number'
          ? ([r(p[0], 5), r(p[1], 5)] as [number, number])
          : ([0, 0] as [number, number]),
      ),
    ),
    mov: fit(set.moving?.data?.map((m) => (m ? 1 : 0) as 0 | 1)),
  };
  for (const k of Object.keys(out) as (keyof Streams)[]) if (out[k] === undefined) delete out[k];
  return out;
}

/**
 * The Strava stream types we ask for. Not latlng: the route map already uses
 * the activity's polyline, and GPS points would be about 40% of the storage.
 */
export const STRAVA_STREAM_KEYS = 'time,distance,heartrate,velocity_smooth,watts,cadence,altitude,moving';
