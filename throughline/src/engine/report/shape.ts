/**
 * The shape of one workout, from its per-second data: how it was paced, whether
 * it held intervals or one sustained block, and how the heart recovered. Pure.
 */
import { moving, perSecond, weightedMean, weights } from '@/engine/streams/metrics';
import type { Streams } from '@/engine/streams/types';

export interface Quarter {
  seconds: number;
  meters: number | null;
  /** Metres per second. */
  speed: number | null;
  hr: number | null;
  watts: number | null;
  cadence: number | null;
}

export interface Rep {
  startSeconds: number;
  seconds: number;
  meters: number | null;
  speed: number | null;
  watts: number | null;
  hr: number | null;
}

export interface EffortBlocks {
  /** 'reps': a repeated structure. 'block': one sustained harder stretch. */
  kind: 'reps' | 'block';
  /** What the blocks were found in, and so what "fade" is measured in. */
  basis: 'power' | 'speed';
  reps: Rep[];
  /** Change from the first rep to the last, percent of output. Negative = faded. Null for a single block. */
  changePct: number | null;
  /** Average beats the heart fell in the 60 seconds after a rep. */
  hrDrop60: number | null;
}

export interface WorkoutShape {
  quarters: Quarter[];
  /** Output in the second half against the first, percent. Negative = slowed down. */
  secondHalfPct: number | null;
  secondHalfBasis: 'power' | 'speed' | null;
  blocks: EffortBlocks | null;
  heartbeats: number | null;
  steps: number | null;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const cv = (xs: number[]) => {
  const m = mean(xs);
  return m > 0 ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) / m : 0;
};

function pieceOf(s: Streams, wt: number[], include: boolean[]): Quarter {
  let seconds = 0;
  let meters = 0;
  for (let i = 0; i < s.t.length; i++) {
    if (!include[i]) continue;
    seconds += wt[i];
    if (s.d && i + 1 < s.d.length) meters += Math.max(0, s.d[i + 1] - s.d[i]);
  }
  const hr = s.hr ? weightedMean(s.hr, wt, include, 40) : undefined;
  const w = s.w ? weightedMean(s.w, wt, include, 0) : undefined;
  const cad = s.cad ? weightedMean(s.cad, wt, include, 20) : undefined;
  return {
    seconds: Math.round(seconds),
    meters: s.d ? Math.round(meters) : null,
    speed: s.d && seconds > 0 ? meters / seconds : null,
    hr: hr ? Math.round(hr) : null,
    watts: w != null ? Math.round(w) : null,
    cadence: cad ? Math.round(cad) : null,
  };
}

/** Split the moving part into `n` equal pieces of moving time. */
function pieces(s: Streams, n: number): Quarter[] {
  const wt = weights(s.t);
  const mov = moving(s, wt);
  const total = wt.reduce((a, w, i) => a + (mov[i] ? w : 0), 0);
  if (total < 60 * n) return [];
  let acc = 0;
  const bucket = s.t.map((_, i) => {
    const b = Math.min(n - 1, Math.floor((acc / total) * n));
    if (mov[i]) acc += wt[i];
    return b;
  });
  return Array.from({ length: n }, (_, k) => pieceOf(s, wt, bucket.map((b, i) => b === k && mov[i])));
}

function rollingMean(x: number[], window: number): number[] {
  const half = Math.floor(window / 2);
  const cum = [0];
  for (const v of x) cum.push(cum[cum.length - 1] + v);
  return x.map((_, i) => {
    const a = Math.max(0, i - half);
    const b = Math.min(x.length, i + half + 1);
    return (cum[b] - cum[a]) / (b - a);
  });
}

const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];

/**
 * Find the hard parts. Smooth the output, put a line halfway between the easy
 * and hard levels, and keep the stretches above it. They only count as reps
 * when they are alike in length and output; rolling terrain is not a workout.
 */
export function findBlocks(s: Streams): EffortBlocks | null {
  const basis: 'power' | 'speed' | null = s.w?.some((x) => x > 0) ? 'power' : s.v?.some((x) => x > 0.5) ? 'speed' : null;
  if (!basis) return null;
  const raw = perSecond(s.t, basis === 'power' ? s.w! : s.v!);
  if (raw.length < 10 * 60) return null;
  const smooth = rollingMean(raw, basis === 'power' ? 25 : 15);
  const live = smooth.filter((x) => x > (basis === 'power' ? 20 : 0.8)).sort((a, b) => a - b);
  if (live.length < 5 * 60) return null;
  const easy = percentile(live, 0.15);
  const hard = percentile(live, 0.9);
  if (hard / easy < (basis === 'power' ? 1.3 : 1.15)) return null;
  const line = (easy + hard) / 2;

  let spans: [number, number][] = [];
  for (let i = 0; i < smooth.length; i++) {
    if (smooth[i] < line) continue;
    const last = spans[spans.length - 1];
    if (last && i - last[1] <= 12) last[1] = i + 1;
    else spans.push([i, i + 1]);
  }
  spans = spans.filter(([a, b]) => b - a >= 25);
  if (spans.length === 0) return null;

  const hr = s.hr ? perSecond(s.t, s.hr) : null;
  const speed = s.v ? perSecond(s.t, s.v) : null;
  const watts = s.w ? perSecond(s.t, s.w) : null;
  const avg = (x: number[] | null, a: number, b: number) => {
    const xs = x?.slice(a, b).filter((v) => v > 0) ?? [];
    return xs.length ? mean(xs) : null;
  };
  const reps: Rep[] = spans.map(([a, b]) => {
    const v = avg(speed, a, b);
    const h = avg(hr, a, b);
    const w = avg(watts, a, b);
    return {
      startSeconds: a,
      seconds: b - a,
      meters: v ? Math.round(v * (b - a)) : null,
      speed: v,
      watts: w ? Math.round(w) : null,
      hr: h ? Math.round(h) : null,
    };
  });
  const out = (r: Rep) => (basis === 'power' ? r.watts : r.speed) ?? 0;

  if (reps.length === 1) {
    const only = reps[0];
    // Most of the session above the line means a short stop or slow start, not a block.
    if (only.seconds < 8 * 60 || only.seconds > raw.length * 0.85) return null;
    return { kind: 'block', basis, reps, changePct: null, hrDrop60: hrDropAfter(hr, spans) };
  }
  const enough = reps.length >= 3 || reps.every((r) => r.seconds >= 8 * 60);
  if (!enough || reps.length > 40) return null;
  if (cv(reps.map((r) => r.seconds)) > 0.35 || cv(reps.map(out)) > 0.12) return null;
  const first = out(reps[0]);
  const last = out(reps[reps.length - 1]);
  return {
    kind: 'reps',
    basis,
    reps,
    changePct: first > 0 ? r1(((last - first) / first) * 100) : null,
    hrDrop60: hrDropAfter(hr, spans),
  };
}

/** Mean fall in heart rate over the minute after each span, where a full easy minute follows. */
function hrDropAfter(hr: number[] | null, spans: [number, number][]): number | null {
  if (!hr) return null;
  const drops: number[] = [];
  spans.forEach(([, end], i) => {
    const next = spans[i + 1]?.[0] ?? hr.length;
    if (next - end < 60 || end + 62 > hr.length) return;
    const atEnd = Math.max(...hr.slice(Math.max(0, end - 10), end + 5));
    const later = mean(hr.slice(end + 57, end + 62).filter((x) => x > 0));
    if (atEnd > 0 && later > 0) drops.push(atEnd - later);
  });
  const d = drops.length ? Math.round(mean(drops)) : null;
  return d != null && d > 0 ? d : null;
}

export function shapeOf(s: Streams, sport: string): WorkoutShape {
  const wt = weights(s.t);
  const mov = moving(s, wt);
  const halves = pieces(s, 2);
  const basis: 'power' | 'speed' | null = halves[0]?.watts ? 'power' : halves[0]?.speed ? 'speed' : null;
  let secondHalfPct: number | null = null;
  if (basis && halves.length === 2) {
    const a = (basis === 'power' ? halves[0].watts : halves[0].speed) ?? 0;
    const b = (basis === 'power' ? halves[1].watts : halves[1].speed) ?? 0;
    if (a > 0 && b > 0) secondHalfPct = r1(((b - a) / a) * 100);
  }
  const count = (xs: number[] | undefined, min: number) =>
    xs ? Math.round(xs.reduce((a, x, i) => a + (mov[i] && x >= min ? (x * wt[i]) / 60 : 0), 0)) : null;
  return {
    quarters: pieces(s, 4),
    secondHalfPct,
    secondHalfBasis: basis,
    blocks: findBlocks(s),
    heartbeats: count(s.hr, 40),
    steps: sport === 'run' ? count(s.cad, 60) : null,
  };
}
