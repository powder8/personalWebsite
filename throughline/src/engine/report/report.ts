/**
 * The workout report: breakdown, coach's evaluation, what to think about next
 * time, progress, and what happened to the body. Pure.
 *
 * Every sentence comes from a number we hold. `facts` is the same content as a
 * flat list; the language model may only rephrase those, so it can't invent.
 *
 * Tone rules: never guilt the athlete, never tell them to make up missed work,
 * and offer extra training rather than prescribe it.
 */
import type { ZoneBand } from '@/engine/streams/zones';
import type { StreamMetrics } from '@/engine/streams/metrics';
import type { Achievement } from '@/engine/streams/records';
import { fmtClock, fmtRecordValue, improvement, rankLabel, recordTitle } from '@/lib/recordFormat';
import { fmtDistance, fmtPace, fmtSpeed, type Units } from '@/lib/units';
import { bodyEffect, intensitySplit, type BodyEffect } from './body';
import { compareWithSimilar, efficiencyTrend, NOISE_PCT, NOISE_PCT_RIDE_SPEED, type EfficiencyTrend, type PastSession, type SimilarComparison } from './compare';
import type { Quarter, Rep, WorkoutShape } from './shape';

export interface PlannedSession {
  sessionType: string;
  meters: number | null;
  seconds: number | null;
  paceFastSecPerKm: number | null;
  paceSlowSecPerKm: number | null;
  wattsLow: number | null;
  wattsHigh: number | null;
}

export interface ReportInput {
  activityId: string;
  day: string;
  sport: string;
  units: Units;
  distanceMeters: number | null;
  movingSeconds: number;
  climbMeters: number | null;
  /** Grade-adjusted pace, when the hills mattered. */
  gapSecPerKm: number | null;
  avgHr: number | null;
  metrics: StreamMetrics;
  shape: WorkoutShape;
  hr: { zones: ZoneBand[]; maxHr: number } | null;
  power: { zones: ZoneBand[]; ftp: number } | null;
  achievements: Achievement[];
  past: PastSession[];
  planned: PlannedSession | null;
  next: { day: string; sport: string; sessionType: string; meters: number | null; seconds: number | null } | null;
  weightKg: number | null;
  sleepHours: number | null;
  sleepUsualHours: number | null;
  energy: number | null;
  soreness: number | null;
  feel: 'strong' | 'fine' | 'rough' | null;
  unwell: boolean;
  /** Current body status says keep it easy. Only set for a recent workout. */
  holdBack: string | null;
}

export type Tone = 'good' | 'watch' | 'neutral';
export interface BreakdownItem {
  label: string;
  value: string;
  detail: string;
  tone: Tone;
}
export interface NextPoint {
  title: string;
  detail: string;
}
export interface ReportNarration {
  headline: string;
  evaluation: string;
  next: NextPoint[];
  progress: string;
  body: string;
}
export interface WorkoutReport extends ReportNarration {
  breakdown: BreakdownItem[];
  quarters: Quarter[];
  reps: Rep[];
  repBasis: 'power' | 'speed' | null;
  similar: SimilarComparison | null;
  trend: EfficiencyTrend | null;
  effect: BodyEffect | null;
  facts: string[];
}

export const NOUN: Record<string, string> = { run: 'run', bike: 'ride', swim: 'swim' };
const TYPE_LABEL: Record<string, string> = {
  recovery: 'recovery', easy: 'easy', maintenance: 'steady', marathon: 'marathon-pace', long: 'long', tempo: 'tempo',
  threshold: 'threshold', intervals: 'interval', race: 'race', cross_train: 'cross-training',
};
const EASY_TYPES = new Set(['recovery', 'easy', 'long']);
const HARD_TYPES = new Set(['tempo', 'threshold', 'intervals', 'marathon', 'race']);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower1 = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const pctOf = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const article = (s: string) => (/^[aeiou]/.test(s) ? 'an' : 'a');

/** "48 minutes", "1 h 20 min". */
export function words(seconds: number): string {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'}`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
}

/** Speed (m/s) the way this sport's athletes say it. */
export function fmtOutput(sport: string, mps: number, units: Units): string {
  if (!(mps > 0)) return '-';
  if (sport === 'bike') return fmtSpeed(1000 / mps, units);
  if (sport === 'swim') return `${fmtClock(100 / mps)}/100m`;
  return fmtPace(1000 / mps, units);
}

const weekday = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
const dayGap = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export function buildReport(i: ReportInput): WorkoutReport {
  const noun = NOUN[i.sport] ?? 'session';
  const { shape, metrics } = i;
  const type = i.planned ? (TYPE_LABEL[i.planned.sessionType] ?? i.planned.sessionType) : null;
  const plannedEasy = !!i.planned && EASY_TYPES.has(i.planned.sessionType);
  const plannedHard = !!i.planned && HARD_TYPES.has(i.planned.sessionType);
  const climbPerKm = i.climbMeters != null && i.distanceMeters ? i.climbMeters / (i.distanceMeters / 1000) : null;
  // Output follows the terrain on a hilly route unless it's measured in watts.
  const hilly = climbPerKm != null && climbPerKm > 12;
  const blocks = shape.blocks;
  const isReps = blocks?.kind === 'reps';

  const breakdown: BreakdownItem[] = [];
  const facts: string[] = [];
  const good: string[] = [];
  const watch: string[] = [];
  const next: NextPoint[] = [];
  const out = (r: { speed: number | null; watts: number | null }, basis: 'power' | 'speed') =>
    basis === 'power' && r.watts ? `${r.watts} W` : r.speed ? fmtOutput(i.sport, r.speed, i.units) : '-';

  // --- What it was -----------------------------------------------------------
  facts.push(
    `Session: a ${words(i.movingSeconds)} ${noun}${i.distanceMeters ? ` covering ${fmtDistance(i.distanceMeters, i.units)}` : ''}${i.avgHr ? `, average heart rate ${i.avgHr} bpm` : ''}.`,
  );
  if (type) facts.push(`The plan for the day was ${article(type)} ${type} ${noun}.`);

  // --- Against the plan ------------------------------------------------------
  if (i.planned) {
    const ratio =
      i.planned.seconds ? i.movingSeconds / i.planned.seconds
      : i.planned.meters && i.distanceMeters ? i.distanceMeters / i.planned.meters
      : null;
    if (ratio != null && ratio > 0) {
      const target = i.planned.seconds ? words(i.planned.seconds) : fmtDistance(i.planned.meters!, i.units);
      const did = i.planned.seconds ? words(i.movingSeconds) : fmtDistance(i.distanceMeters!, i.units);
      const tone: Tone = ratio >= 0.9 && ratio <= 1.15 ? 'good' : ratio > 1.3 ? 'watch' : 'neutral';
      breakdown.push({ label: 'Against the plan', value: `${Math.round(ratio * 100)}%`, detail: `${did} of ${target} planned`, tone });
      const f = `You did ${did} of the ${target} planned.`;
      facts.push(f);
      if (tone === 'good') good.push(`You did the ${type} ${noun} as planned: ${did}.`);
      else if (tone === 'watch') watch.push(`You went well past the plan: ${did} against ${target}.`);
    }
  }

  // --- The hard parts --------------------------------------------------------
  if (blocks && isReps) {
    const n = blocks.reps.length;
    const mean = blocks.reps.reduce((a, r) => a + r.seconds, 0) / n;
    const avg = {
      speed: blocks.reps.reduce((a, r) => a + (r.speed ?? 0) * r.seconds, 0) / blocks.reps.reduce((a, r) => a + r.seconds, 0),
      watts: Math.round(blocks.reps.reduce((a, r) => a + (r.watts ?? 0), 0) / n) || null,
    };
    const c = blocks.changePct ?? 0;
    const how = c <= -4 ? `faded ${Math.abs(c)}% from first to last` : c >= 4 ? `finished ${c}% stronger than you started` : 'held steady from first to last';
    breakdown.push({ label: 'Hard efforts', value: `${n} × ${fmtClock(mean)}`, detail: `Averaged ${out(avg, blocks.basis)}; ${how}`, tone: c <= -4 ? 'watch' : 'good' });
    facts.push(`The session held ${n} hard efforts averaging ${fmtClock(mean)} each at ${out(avg, blocks.basis)}. They ${how}.`);
    if (c <= -4) {
      watch.push(`Your ${n} hard efforts ${how}, which usually means the first one was too fast.`);
      next.push({ title: 'Start the first effort easier', detail: `Open at about ${out(avg, blocks.basis)}, your average across the set, instead of ${out(blocks.reps[0], blocks.basis)}. Even efforts add up to more good work.` });
    } else good.push(`Your ${n} hard efforts ${how}. That is well-judged pacing.`);
  } else if (blocks) {
    const b = blocks.reps[0];
    breakdown.push({ label: 'Sustained effort', value: words(b.seconds).replace(/ minutes?$/, ' min'), detail: `At ${out(b, blocks.basis)}${b.hr ? `, ${b.hr} bpm` : ''}`, tone: 'neutral' });
    facts.push(`The main work was one sustained block of ${words(b.seconds)} at ${out(b, blocks.basis)}${b.hr ? ` and ${b.hr} bpm` : ''}.`);
    const share = i.power && b.watts ? Math.round((b.watts / i.power.ftp) * 100) : i.hr && b.hr ? Math.round((b.hr / i.hr.maxHr) * 100) : null;
    const of = i.power && b.watts ? 'your FTP' : 'your max heart rate';
    good.push(`You held ${out(b, blocks.basis)} for ${words(b.seconds)}${share ? `, at ${share}% of ${of}` : ''}.`);
  }
  if (blocks?.hrDrop60) {
    breakdown.push({ label: 'Heart rate recovery', value: `${blocks.hrDrop60} bpm`, detail: 'Average drop in the first minute after a hard effort', tone: 'neutral' });
    facts.push(`Heart rate fell ${blocks.hrDrop60} bpm on average in the minute after each hard effort. A bigger drop over the months is a sign of fitness.`);
  }

  // --- Pacing ----------------------------------------------------------------
  const sh = shape.secondHalfPct;
  if (sh != null && !blocks && i.movingSeconds >= 20 * 60) {
    const readable = shape.secondHalfBasis === 'power' || !hilly;
    const what = shape.secondHalfBasis === 'power' ? 'power' : 'speed';
    const value = Math.abs(sh) < 2 ? 'Even' : sh > 0 ? `+${sh}%` : `${sh}%`;
    breakdown.push({
      label: 'Second half',
      value,
      detail: readable ? `Change in ${what} from the first half` : 'Hills account for much of this',
      tone: readable && sh <= -5 ? 'watch' : readable && sh >= -2 ? 'good' : 'neutral',
    });
    if (readable) {
      facts.push(Math.abs(sh) < 2 ? 'Pacing was even: both halves were within 2% of each other.' : `${cap(what)} in the second half was ${Math.abs(sh)}% ${sh > 0 ? 'higher' : 'lower'} than in the first.`);
      if (sh >= -2) good.push(sh < 2 ? 'You paced it evenly from start to finish.' : `You finished stronger than you started, with ${sh}% more ${what} in the second half.`);
      else if (sh <= -5) {
        watch.push(`You slowed by ${Math.abs(sh)}% in the second half.`);
        const q = shape.quarters[0];
        if (q) next.push({ title: 'Hold back in the first 10 minutes', detail: `Your first quarter averaged ${out(q, shape.secondHalfBasis ?? 'speed')}. Start a little easier than that and save the effort for the end.` });
      }
    }
  }

  // --- Intensity -------------------------------------------------------------
  const basis: 'power' | 'hr' | null = i.power ? 'power' : i.hr ? 'hr' : null;
  const split = i.power ? intensitySplit(i.power.zones, 'power') : i.hr ? intensitySplit(i.hr.zones, 'hr') : null;
  const splitTotal = split ? split.easy + split.threshold + split.high : 0;
  if (split && splitTotal >= 300) {
    const easyPct = pctOf(split.easy, splitTotal);
    const hardSeconds = split.threshold + split.high;
    const tooHard = plannedEasy && 100 - easyPct > 20;
    breakdown.push({
      label: 'Intensity',
      value: `${easyPct}% easy`,
      detail: hardSeconds >= 60 ? `${words(hardSeconds)} at threshold or above` : 'Nothing at threshold or above',
      tone: tooHard ? 'watch' : plannedEasy ? 'good' : 'neutral',
    });
    facts.push(`${easyPct}% of the time was easy to moderate; ${words(split.threshold)} was near threshold and ${words(split.high)} above it${basis === 'hr' ? ' (by heart rate)' : ' (by power)'}.`);
    if (tooHard) {
      watch.push(`It was meant to be ${type}, but ${100 - easyPct}% of it was at threshold or above.`);
      const ceiling = i.hr ? Math.round((i.hr.maxHr * 0.78) / 5) * 5 : null;
      next.unshift(
        i.power
          ? { title: 'Keep easy days easy', detail: `Stay under about ${Math.round((i.power.ftp * 0.75) / 5) * 5} W on your next easy ride. You get the same aerobic benefit and more energy for the hard days.` }
          : { title: 'Keep easy days easy', detail: `Keep your heart rate under about ${ceiling} bpm on your next easy ${noun}, even if that means slowing down on hills. You get the same aerobic benefit and more energy for the hard days.` },
      );
    } else if (plannedEasy) good.push(`You kept it easy: ${easyPct}% of the ${noun} stayed below threshold.`);
    else if (plannedHard && hardSeconds >= 10 * 60) good.push(`You put in ${words(hardSeconds)} at threshold or above, which is the point of ${article(type!)} ${type} day.`);
    else if (!i.planned && hardSeconds >= 10 * 60) good.push(`With ${words(hardSeconds)} at threshold or above, this was a hard session, so count it as one when you plan the next few days.`);
    else if (!i.planned && easyPct >= 85) good.push(`${easyPct}% of it stayed below threshold, which is the kind of easy volume that builds endurance.`);
  }

  // --- Drift -----------------------------------------------------------------
  const drift = metrics.decouplingPct;
  if (drift != null && !isReps) {
    const tone: Tone = drift < 5 ? 'good' : drift > 8 ? 'watch' : 'neutral';
    breakdown.push({ label: 'Heart rate drift', value: `${Math.max(0, drift)}%`, detail: 'Extra heartbeats needed late on. Under 5% is strong', tone });
    facts.push(`Heart rate drift was ${Math.max(0, drift)}%: how much more your heart worked for the same output in the second half. Under 5% shows good endurance.`);
    if (drift < 5) good.push(`Your heart rate barely drifted (${Math.max(0, drift)}%) over ${words(i.movingSeconds)}, which suggests you had the endurance for this effort.`);
    else if (drift > 8) {
      watch.push(`Your heart worked ${drift}% harder for the same output in the second half. Heat, low fluids, and a fast start all do this.`);
      next.push({ title: 'Drink earlier', detail: `Heart rate climbed ${drift}% relative to your output. Start drinking in the first 20 minutes, especially on warm days, and see whether the drift comes down.` });
    }
  }

  if (i.climbMeters != null && hilly) {
    const climb = i.units === 'km' ? `${Math.round(i.climbMeters)} m` : `${Math.round(i.climbMeters * 3.28084).toLocaleString('en-US')} ft`;
    breakdown.push({ label: 'Climbing', value: climb, detail: i.gapSecPerKm ? `Worth ${fmtPace(i.gapSecPerKm, i.units)} on the flat` : 'A hilly route', tone: 'neutral' });
    facts.push(`The route climbed ${climb}${i.gapSecPerKm ? `; the effort was worth ${fmtPace(i.gapSecPerKm, i.units)} on flat ground` : ''}.`);
  }
  if (shape.heartbeats) {
    const steps = shape.steps ? `, over ${(Math.round(shape.steps / 100) * 100).toLocaleString('en-US')} steps` : '';
    breakdown.push({ label: 'Heartbeats', value: (Math.round(shape.heartbeats / 100) * 100).toLocaleString('en-US'), detail: `While moving${steps}`, tone: 'neutral' });
  }

  // --- How the athlete was that day ------------------------------------------
  const shortSleep = i.sleepHours != null && i.sleepHours < (i.sleepUsualHours != null ? i.sleepUsualHours - 1.5 : 6);
  if (shortSleep) facts.push(`Sleep the night before was ${i.sleepHours!.toFixed(1)} hours${i.sleepUsualHours ? `, against a usual ${i.sleepUsualHours.toFixed(1)}` : ''}.`);
  if (i.energy != null && i.energy <= 4) facts.push(`Energy at check-in was low: ${i.energy} out of 10.`);
  if (i.soreness != null && i.soreness >= 6) facts.push(`Soreness at check-in was high: ${i.soreness} out of 10.`);
  if (i.feel) facts.push(`You said it felt ${i.feel}.`);
  if (i.unwell) facts.push('You said you felt unwell.');

  // --- Progress --------------------------------------------------------------
  const current: PastSession = {
    activityId: i.activityId, day: i.day, movingSeconds: i.movingSeconds, avgHr: metrics.avgHr ?? i.avgHr,
    efficiency: metrics.efficiency ?? null, decouplingPct: drift ?? null, climbPerKm,
  };
  const ridePower = i.sport === 'bike' && metrics.normalizedPower != null;
  const noise = i.sport === 'bike' && !ridePower ? NOISE_PCT_RIDE_SPEED : NOISE_PCT;
  const similar = compareWithSimilar(current, i.past, noise);
  const trend = efficiencyTrend([...i.past.filter((p) => p.activityId !== i.activityId), current], i.day, noise);
  const progress: string[] = [];

  const prs = i.achievements.filter((a) => a.rank === 1);
  const podium = i.achievements.filter((a) => a.rank !== 1);
  if (prs.length) {
    const top = prs[prs.length - 1];
    const gain = improvement(top);
    progress.push(`You set ${prs.length === 1 ? 'a personal record' : `${prs.length} personal records`}, including ${lower1(recordTitle(top.kind, top.key, top.sport))} at ${fmtRecordValue(top.kind, top.value)}${gain ? `, ${gain} than before` : ''}.`);
  } else if (podium.length) {
    const top = podium[0];
    progress.push(`You logged your ${rankLabel(top.rank).toLowerCase()} for ${lower1(recordTitle(top.kind, top.key, top.sport))}: ${fmtRecordValue(top.kind, top.value)}.`);
  }

  if (similar && current.avgHr) {
    const hr = Math.round(current.avgHr);
    const show = (eff: number) => (ridePower ? `${Math.round(eff * hr)} W` : fmtOutput(i.sport, (eff * hr) / 60, i.units));
    const now = show(current.efficiency!);
    const usual = show(similar.usualEfficiency);
    progress.push(
      similar.direction === 'better'
        ? `At ${hr} bpm you produced ${now}, against ${usual} in your last ${similar.count} similar ${noun}s. More output for the same heart rate is what getting fitter looks like.`
        : similar.direction === 'same'
          ? `At ${hr} bpm you produced ${now}, in line with the ${usual} of your last ${similar.count} similar ${noun}s.`
          : `At ${hr} bpm you produced ${now}, against ${usual} in your last ${similar.count} similar ${noun}s. One session below your usual is normal; heat, tiredness, or poor sleep can each explain it.`,
    );
  }
  if (trend) {
    progress.push(
      trend.direction === 'up'
        ? `Over the last four weeks your efficiency is up ${trend.pct}% on the eight weeks before.`
        : trend.direction === 'flat'
          ? 'Over the last four weeks your efficiency has held level with the eight weeks before.'
          : `Over the last four weeks your efficiency is down ${Math.abs(trend.pct)}% on the eight weeks before. That often happens in a heavy block or after illness, and it usually returns with recovery.`,
    );
  }
  if (!similar && !trend) {
    progress.push(
      metrics.efficiency != null
        ? `This ${noun} is now a reference point. After a few more at a similar effort, you'll see here whether you're getting faster for the same heart rate.`
        : `A heart rate reading would show whether you're getting fitter: wear a chest strap or watch on your next ${noun} to start the comparison.`,
    );
  }
  facts.push(...progress);

  // --- Body ------------------------------------------------------------------
  const effect = bodyEffect({
    sport: i.sport, movingSeconds: i.movingSeconds, split, basis, blocks,
    distanceMeters: i.distanceMeters, avgPower: metrics.avgPower ?? null, weightKg: i.weightKg,
  });
  const body = effect ? `${effect.during} ${effect.after}` : '';
  if (effect) {
    facts.push(`Main training effect: ${effect.title}. During: ${effect.during} Afterward: ${effect.after}`);
    if (effect.fuel) facts.push(`Estimated energy use: about ${effect.fuel.kcal} kcal, including ${effect.fuel.carbsLow} to ${effect.fuel.carbsHigh} g of carbohydrate.`);
    facts.push(`Usual time to absorb a session like this before the next hard one: ${effect.recoveryHours[0]} to ${effect.recoveryHours[1]} hours.`);
  }

  // --- Next time -------------------------------------------------------------
  if (i.movingSeconds >= 90 * 60 && next.length < 3 && (i.sport === 'bike' || i.sport === 'run')) {
    next.push({ title: 'Fuel during the session', detail: `For sessions of 90 minutes or more, take 30 to 60 g of carbohydrate an hour, starting in the first half hour. Practice it in training so it's routine on race day.` });
  }
  const nextLine = nextSession(i, effect);
  let points = next.slice(0, nextLine ? 2 : 3);
  if (nextLine) points.push(nextLine);
  // Always leave the athlete one concrete thing to look for.
  if (points.length < 2 && metrics.efficiency != null) {
    points.push({ title: 'Repeat it and compare', detail: `Do a similar ${noun} in the next two weeks at about ${Math.round(current.avgHr ?? 0)} bpm. Check here whether you ${ridePower ? 'produce more power' : 'go faster'} for the same heart rate.` });
  }
  if (i.unwell || i.holdBack) {
    points = [{ title: 'Recover first', detail: i.holdBack ?? 'You said you felt unwell. Keep the next few days easy, or rest, until you feel like yourself again.' }];
  }
  facts.push(...points.map((p) => `Next time: ${p.title}. ${p.detail}`));

  // --- Evaluation ------------------------------------------------------------
  facts.push(...good.map((g) => `Went well: ${g}`), ...watch.map((w) => `To improve: ${w}`));
  const evaluation: string[] = [];
  if (good.length) evaluation.push(...good.slice(0, 3));
  if (watch.length) evaluation.push(...watch.slice(0, 2));
  if (shortSleep && (watch.length || i.feel === 'rough')) evaluation.push(`You slept ${i.sleepHours!.toFixed(1)} hours the night before, so expect it to have felt harder than usual.`);
  if (i.feel === 'rough' && !shortSleep) evaluation.push('You said it felt rough. Getting through a session like that still counts.');
  if (!evaluation.length) evaluation.push(`You logged ${words(i.movingSeconds)}${i.distanceMeters ? ` and ${fmtDistance(i.distanceMeters, i.units)}` : ''}. Steady, regular sessions like this are what fitness is built from.`);

  return {
    headline: headlineFor(i, { prs: prs.length, good: good.length, watch: watch.length, similar, effect, noun, plannedEasy, hardOnEasy: next[0]?.title === 'Keep easy days easy' }),
    evaluation: evaluation.join(' '),
    next: points,
    progress: progress.join(' '),
    body,
    breakdown,
    quarters: shape.quarters,
    reps: blocks?.reps ?? [],
    repBasis: blocks?.basis ?? null,
    similar,
    trend,
    effect,
    facts,
  };
}

function nextSession(i: ReportInput, effect: BodyEffect | null): NextPoint | null {
  const n = i.next;
  if (!n) return null;
  const gap = dayGap(i.day, n.day);
  if (gap < 1 || gap > 6) return null;
  const type = TYPE_LABEL[n.sessionType] ?? n.sessionType;
  const noun = NOUN[n.sport] ?? (n.sport === 'strength' ? 'strength session' : 'session');
  const size = n.seconds ? words(n.seconds) : n.meters ? fmtDistance(n.meters, i.units) : null;
  const what = `${cap(type)} ${noun}${size ? `, ${size}` : ''}`;
  const tight = HARD_TYPES.has(n.sessionType) && effect != null && gap * 24 < effect.recoveryHours[1];
  return {
    title: `${gap === 1 ? 'Tomorrow' : weekday(n.day)}: ${what}`,
    detail: tight
      ? `That is close to the recovery this session usually needs. If your legs still feel heavy in the warm-up, take it easy that day instead.`
      : HARD_TYPES.has(n.sessionType)
        ? `You have enough time to recover first. Sleep and carbohydrate in the next 24 hours help the most.`
        : 'Let it feel easy. It helps you absorb this session.',
  };
}

function headlineFor(
  i: ReportInput,
  c: { prs: number; good: number; watch: number; similar: SimilarComparison | null; effect: BodyEffect | null; noun: string; plannedEasy: boolean; hardOnEasy: boolean },
): string {
  if (i.unwell) return 'Done on a tough day';
  if (c.prs) return c.prs === 1 ? 'A personal record' : `${c.prs} personal records in one ${c.noun}`;
  if (c.similar?.direction === 'better') return 'More from every heartbeat';
  if (c.hardOnEasy) return 'Strong, but harder than planned';
  if (i.shape.blocks?.kind === 'reps') return (i.shape.blocks.changePct ?? 0) <= -4 ? 'Hard work, quick start' : 'Well-paced hard efforts';
  if (c.plannedEasy && !c.watch) return 'An easy day done right';
  if (c.effect?.stimulus === 'long') return 'Endurance in the bank';
  if (c.effect?.stimulus === 'threshold') return 'Solid threshold work';
  if (c.effect?.stimulus === 'vo2') return 'A big aerobic push';
  return c.watch && !c.good ? 'A useful session to learn from' : `A solid ${c.noun}`;
}
