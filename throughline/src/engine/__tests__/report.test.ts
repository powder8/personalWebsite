import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStreamMetrics } from '../streams/metrics';
import { hrZones } from '../streams/zones';
import type { Streams } from '../streams/types';
import { findBlocks, shapeOf } from '../report/shape';
import { bodyEffect, classifyStimulus, energy } from '../report/body';
import { compareWithSimilar, efficiencyTrend, type PastSession } from '../report/compare';
import { buildReport, type ReportInput } from '../report/report';
import { ungrounded } from '../report/grounding';

/** Build a run from [seconds, m/s, bpm] pieces, one sample a second. */
function run(pieces: [number, number, number][]): Streams {
  const s = { t: [] as number[], d: [] as number[], v: [] as number[], hr: [] as number[], cad: [] as number[] };
  let d = 0;
  for (const [secs, v, hr] of pieces)
    for (let i = 0; i < secs; i++) {
      s.t.push(s.t.length);
      s.d.push(d);
      s.v.push(v);
      s.hr.push(hr);
      s.cad.push(170);
      d += v;
    }
  return s;
}
const reps = (speeds: number[]): [number, number, number][] => [
  [600, 2.8, 135],
  ...speeds.flatMap((v): [number, number, number][] => [[180, v, 172], [120, 2.2, 140]]),
  [600, 2.6, 135],
];

function input(s: Streams, over: Partial<ReportInput> = {}): ReportInput {
  const metrics = computeStreamMetrics(s, 'run');
  return {
    activityId: 'now', day: '2026-12-18', sport: 'run', units: 'mi', distanceMeters: s.d![s.d!.length - 1], movingSeconds: metrics.movingSeconds,
    climbMeters: 20, gapSecPerKm: null, avgHr: metrics.avgHr ?? null, metrics, shape: shapeOf(s, 'run'),
    hr: { zones: hrZones(metrics.hrHist, 190), maxHr: 190 }, power: null, achievements: [], past: [], planned: null, next: null, weightKg: 70,
    sleepHours: null, sleepUsualHours: null, energy: null, soreness: null, feel: null, unwell: false, holdBack: null, ...over,
  };
}
const plan = (sessionType: string, seconds: number) => ({ sessionType, seconds, meters: null, paceFastSecPerKm: null, paceSlowSecPerKm: null, wattsLow: null, wattsHigh: null });
const past = (n: number, efficiency: number, over: Partial<PastSession> = {}): PastSession[] =>
  Array.from({ length: n }, (_, i) => ({
    activityId: `p${efficiency}-${i}`, day: new Date(Date.UTC(2026, 11, 10 - i * 3)).toISOString().slice(0, 10),
    movingSeconds: 2700, avgHr: 140, efficiency, decouplingPct: null, climbPerKm: 3, ...over,
  }));

test('finds the reps in an interval session, and their fade', () => {
  const b = findBlocks(run(reps([4.6, 4.5, 4.4, 4.2, 4.1])));
  assert.equal(b?.kind, 'reps');
  assert.equal(b!.reps.length, 5);
  for (const r of b!.reps) assert.ok(Math.abs(r.seconds - 180) <= 15, `rep ${r.seconds}`);
  assert.ok(b!.changePct! < -8 && b!.changePct! > -13);
  assert.ok(b!.hrDrop60! > 25);
});

test('a steady run has no hard blocks', () => {
  assert.equal(findBlocks(run([[3000, 3, 140]])), null);
});

test('irregular surges are not called intervals', () => {
  assert.equal(findBlocks(run([[400, 2.6, 130], [60, 4.4, 160], [500, 2.6, 135], [400, 3.9, 165], [700, 2.6, 138], [130, 5.2, 170], [500, 2.6, 140]])), null);
});

test('one sustained tempo is a block', () => {
  const b = findBlocks(run([[900, 2.7, 135], [1200, 3.8, 168], [900, 2.6, 140]]));
  assert.equal(b?.kind, 'block');
  assert.ok(Math.abs(b!.reps[0].seconds - 1200) < 30);
});

test('second half is compared in moving time', () => {
  const s = shapeOf(run([[1500, 3.2, 140], [1500, 2.88, 150]]), 'run');
  assert.ok(Math.abs(s.secondHalfPct! + 10) < 0.5);
  assert.equal(s.quarters.length, 4);
  assert.ok(Math.abs(s.heartbeats! - (25 * 140 + 25 * 150)) < 20);
});

const bodyIn = { sport: 'run', movingSeconds: 3000, basis: 'hr' as const, blocks: null, distanceMeters: 10000, avgPower: null, weightKg: 70 };
test('training effect follows time at intensity', () => {
  const c = (easy: number, threshold: number, high: number, movingSeconds = 3000) => classifyStimulus({ ...bodyIn, movingSeconds, split: { easy, threshold, high } });
  assert.equal(c(3000, 0, 0), 'base');
  assert.equal(c(1800, 0, 0, 1800), 'recovery');
  assert.equal(c(6000, 0, 0, 6000), 'long');
  assert.equal(c(1800, 1200, 0), 'threshold');
  assert.equal(c(1800, 600, 600), 'vo2');
  assert.equal(bodyEffect({ ...bodyIn, split: null }), null);
});

test('energy: a kilocalorie per kilogram per kilometer running, kilojoules riding, nothing without weight', () => {
  const split = { easy: 3000, threshold: 0, high: 0 };
  assert.equal(energy({ ...bodyIn, split })!.kcal, 700);
  assert.equal(energy({ ...bodyIn, weightKg: null, split }), null);
  assert.equal(energy({ ...bodyIn, sport: 'bike', avgPower: 200, movingSeconds: 3600, split })!.kcal, 720);
});

test('comparison needs three similar sessions and ignores noise', () => {
  const cur: PastSession = { activityId: 'now', day: '2026-12-18', movingSeconds: 2700, avgHr: 142, efficiency: 1.3, decouplingPct: null, climbPerKm: 3 };
  assert.equal(compareWithSimilar(cur, past(2, 1.2)), null);
  assert.equal(compareWithSimilar(cur, past(4, 1.2, { avgHr: 165 })), null);
  assert.equal(compareWithSimilar(cur, past(4, 1.2, { climbPerKm: 25 })), null);
  assert.equal(compareWithSimilar(cur, past(4, 1.2))!.direction, 'better');
  assert.equal(compareWithSimilar(cur, past(4, 1.29))!.direction, 'same');
  assert.equal(compareWithSimilar(cur, past(4, 1.4))!.direction, 'worse');
});

test('trend compares the last four weeks with the eight before', () => {
  const recent = past(4, 1.3);
  const older = past(5, 1.2).map((p, i) => ({ ...p, day: `2026-11-0${i + 1}` }));
  assert.equal(efficiencyTrend([...recent, ...older], '2026-12-18')!.direction, 'up');
  assert.equal(efficiencyTrend(recent, '2026-12-18'), null);
});

test('an easy run that went too hard says so and gives a heart-rate ceiling', () => {
  const r = buildReport(input(run([[2700, 3.6, 165]]), { planned: plan('easy', 2700) }));
  assert.match(r.evaluation, /meant to be easy/);
  assert.equal(r.next[0].title, 'Keep easy days easy');
  assert.match(r.next[0].detail, /under about 150 bpm/);
  assert.match(r.headline, /harder than planned/);
});

test('an easy run done easy gets credit and no correction', () => {
  const r = buildReport(input(run([[2700, 2.8, 130]]), { planned: plan('easy', 2700), past: past(5, 1.295, { avgHr: 130 }) }));
  assert.equal(r.headline, 'An easy day done right');
  assert.doesNotMatch(r.evaluation, /but/);
  assert.equal(r.effect!.stimulus, 'base');
});

test('fading reps advise a steadier start', () => {
  const r = buildReport(input(run(reps([4.6, 4.5, 4.4, 4.2, 4.1]))));
  assert.equal(r.next[0].title, 'Start the first effort easier');
  assert.equal(r.reps.length, 5);
});

test('illness or a body-status hold replaces every other suggestion', () => {
  const s = run([[6000, 3.2, 165]]);
  for (const over of [{ unwell: true }, { holdBack: 'Your signals suggest illness. Rest today.' }]) {
    const r = buildReport(input(s, over));
    assert.deepEqual(r.next.map((p) => p.title), ['Recover first']);
  }
});

test('a short session is stated without guilt or make-up advice', () => {
  const r = buildReport(input(run([[1200, 2.8, 130]]), { planned: plan('long', 6000) }));
  const prose = [r.headline, r.evaluation, r.progress, ...r.next.map((n) => n.detail)].join(' ');
  assert.doesNotMatch(prose, /make up|missed|should have|only|failed/i);
});

test('a hard session planned too soon is flagged', () => {
  const r = buildReport(input(run(reps([4.4, 4.4, 4.4, 4.4, 4.4])), { next: { day: '2026-12-19', sport: 'run', sessionType: 'threshold', meters: null, seconds: 3000 } }));
  const last = r.next.find((n) => n.title.startsWith('Tomorrow'))!;
  assert.match(last.title, /^Tomorrow: Threshold run, 50 minutes/);
  assert.match(last.detail, /take it easy that day instead/);
});

test('grounding: our own wording passes, invented numbers do not', () => {
  const r = buildReport(input(run(reps([4.6, 4.5, 4.4, 4.2, 4.1])), { planned: plan('intervals', 2700) }));
  const own = [r.evaluation, r.progress, r.body, ...r.next.flatMap((n) => [n.title, n.detail])].join(' ');
  assert.deepEqual(ungrounded(own, r.facts), []);
  assert.deepEqual(ungrounded('You averaged 7:12/mi at 151 bpm', ['Pace 7:12/mi', 'Heart rate 148 bpm']), ['151']);
  assert.deepEqual(ungrounded('about 7%, 1,200 steps', ['7.4% drift', '1200 steps']), []);
});
