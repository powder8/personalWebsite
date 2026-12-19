/**
 * What a workout did to the body: which system it trained, roughly what fuel
 * it used, and how long it usually takes to absorb. Pure.
 *
 * Everything here is general exercise physiology applied to this workout's
 * numbers. It's an estimate, and the copy says so; it is never a diagnosis.
 */
import type { ZoneBand } from '@/engine/streams/zones';
import type { EffortBlocks } from './shape';

export type Stimulus = 'recovery' | 'base' | 'long' | 'threshold' | 'vo2' | 'speed';

export interface IntensitySplit {
  /** Seconds that were comfortably aerobic, near threshold, and above it. */
  easy: number;
  threshold: number;
  high: number;
}

/**
 * Fold the display zones into three. Heart-rate zones are shares of maximum,
 * where threshold sits around 80 to 90%; power zones are shares of FTP.
 */
export function intensitySplit(zones: ZoneBand[], basis: 'hr' | 'power'): IntensitySplit {
  const at = (i: number) => zones[i]?.seconds ?? 0;
  return basis === 'hr'
    ? { easy: at(0) + at(1) + at(2), threshold: at(3), high: at(4) }
    : { easy: at(0) + at(1) + at(2), threshold: at(3), high: at(4) + at(5) };
}

export interface BodyEffect {
  stimulus: Stimulus;
  /** "Aerobic base", "Lactate threshold". */
  title: string;
  /** What was going on during the workout. */
  during: string;
  /** What the body does with it over the next days. */
  after: string;
  fuel: { kcal: number; carbsLow: number; carbsHigh: number } | null;
  /** Usual hours before the next hard session sits well. */
  recoveryHours: [number, number];
}

const COPY: Record<Stimulus, { title: string; during: string; after: string; hours: [number, number] }> = {
  recovery: {
    title: 'Recovery',
    during: 'The effort was low enough to keep blood moving through your muscles without adding much fatigue.',
    after: 'There is little to repair from this one. Its job is to help you absorb the harder days around it.',
    hours: [0, 12],
  },
  base: {
    title: 'Aerobic base',
    during: 'Your slow-twitch fibers did most of the work, fueled by a mix of fat and carbohydrate, with enough oxygen to meet the demand.',
    after: 'Repeated sessions like this prompt muscles to build more mitochondria, which turn fuel into energy, and more capillaries, which deliver oxygen. Your heart also learns to pump more blood with each beat.',
    hours: [12, 24],
  },
  long: {
    title: 'Endurance',
    during: 'As the session went on, your muscles drew down their stored carbohydrate (glycogen). As the first fibers tired, your body recruited others to share the load.',
    after: 'Your body responds by storing more glycogen and getting better at burning fat. That is what helps you hold on late in a long event.',
    hours: [24, 48],
  },
  threshold: {
    title: 'Lactate threshold',
    during: 'You worked near the point where your muscles make lactate about as fast as your body can clear it and reuse it as fuel.',
    after: 'This trains your body to clear and reuse lactate faster, so a hard pace starts to feel sustainable for longer.',
    hours: [24, 48],
  },
  vo2: {
    title: 'Aerobic power (VO2 max)',
    during: 'Your heart and lungs worked close to the most oxygen they can deliver.',
    after: 'This is a strong signal for your heart to pump more blood per beat and for your muscles to take in more oxygen. That raises your ceiling, and every easier pace sits a little lower beneath it.',
    hours: [48, 72],
  },
  speed: {
    title: 'Speed and power',
    during: 'Short, fast efforts called on your fast-twitch fibers and the small store of instant energy in your muscles, which refills during the rests.',
    after: 'Your nervous system learns to recruit more muscle at once, which makes every stride or pedal stroke more economical.',
    hours: [36, 60],
  },
};

/** Share of energy from carbohydrate at each intensity: rough, hence the range we show. */
const CARB_SHARE = { easy: 0.5, threshold: 0.8, high: 0.9 };

export interface BodyInput {
  sport: string;
  movingSeconds: number;
  split: IntensitySplit | null;
  basis: 'hr' | 'power' | null;
  blocks: EffortBlocks | null;
  distanceMeters: number | null;
  avgPower: number | null;
  weightKg: number | null;
}

export function classifyStimulus(i: BodyInput): Stimulus | null {
  const reps = i.blocks?.kind === 'reps' ? i.blocks.reps : [];
  const repMean = reps.length ? reps.reduce((a, r) => a + r.seconds, 0) / reps.length : 0;
  // Heart rate lags short reps, so judge those by their length instead.
  if (reps.length >= 4 && repMean <= 75) return 'speed';
  if (!i.split) return null;
  const min = (s: number) => s / 60;
  if (min(i.split.high) >= 8) return 'vo2';
  if (min(i.split.threshold + i.split.high) >= 12) return 'threshold';
  if (min(i.movingSeconds) >= 90) return 'long';
  if (min(i.movingSeconds) <= 35) return 'recovery';
  return 'base';
}

export function energy(i: BodyInput): BodyEffect['fuel'] {
  let kcal: number | null = null;
  // Riding: muscles are about a quarter efficient, so 1 kJ at the pedals costs about 1 kcal.
  if (i.sport === 'bike' && i.avgPower) kcal = (i.avgPower * i.movingSeconds) / 1000;
  // Running: about 1 kcal per kilogram per kilometer, whatever the pace.
  else if (i.sport === 'run' && i.distanceMeters && i.weightKg) kcal = (i.distanceMeters / 1000) * i.weightKg;
  if (!kcal || kcal < 50 || !i.split) return null;
  const total = i.split.easy + i.split.threshold + i.split.high;
  if (total < 300) return null;
  const share = (i.split.easy * CARB_SHARE.easy + i.split.threshold * CARB_SHARE.threshold + i.split.high * CARB_SHARE.high) / total;
  const grams = (kcal * share) / 4;
  const ten = (n: number) => Math.round(n / 10) * 10;
  return { kcal: ten(kcal), carbsLow: ten(grams * 0.8), carbsHigh: ten(grams * 1.2) };
}

export function bodyEffect(i: BodyInput): BodyEffect | null {
  const stimulus = classifyStimulus(i);
  if (!stimulus) return null;
  const c = COPY[stimulus];
  return { stimulus, title: c.title, during: c.during, after: c.after, fuel: energy(i), recoveryHours: c.hours };
}
