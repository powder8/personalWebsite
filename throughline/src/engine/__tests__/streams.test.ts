import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromStrava } from '@/engine/streams/types';
import { bestTimeForDistance, computeStreamMetrics, normalizedPower } from '@/engine/streams/metrics';
import { achievements, currentRecords, effortsOf, recordLabel, type Effort } from '@/engine/streams/records';

/** A 1 Hz run: `secs` seconds at a pace profile (m/s per second). */
function run(secs: number, speedAt: (s: number) => number, hrAt: (s: number) => number = () => 150) {
  const t: number[] = [];
  const d: number[] = [];
  const v: number[] = [];
  const hr: number[] = [];
  let dist = 0;
  for (let s = 0; s <= secs; s++) {
    t.push(s);
    d.push(Math.round(dist * 10) / 10);
    v.push(speedAt(s));
    hr.push(hrAt(s));
    dist += speedAt(s);
  }
  return { t, d, v, hr };
}

test('Strava streams convert: per-foot run cadence doubled, mismatched channels dropped', () => {
  const s = fromStrava(
    {
      time: { data: [0, 1, 2] },
      distance: { data: [0, 3.24, 6.51] },
      heartrate: { data: [120, 121, 122] },
      cadence: { data: [85, 86, 87] },
      watts: { data: [200, 210] }, // wrong length: dropped
      latlng: { data: [[37.123456, -122.123456], [37.12346, -122.12346], [37.12347, -122.12347]] },
      moving: { data: [true, true, false] },
    },
    'run',
  )!;
  assert.deepEqual(s.cad, [170, 172, 174]);
  assert.equal(s.w, undefined);
  assert.deepEqual(s.ll![0], [37.12346, -122.12346]);
  assert.deepEqual(s.mov, [1, 1, 0]);
  assert.equal(fromStrava({ time: { data: [0] } }, 'run'), null, 'too short');
});

test('best time for a distance finds the fast stretch inside a longer run, interpolated', () => {
  // 10 min easy at 3 m/s, then 5K at 4 m/s (1250 s), then 10 min easy.
  const r = run(600 + 1250 + 600, (s) => (s >= 600 && s < 1850 ? 4 : 3));
  assert.equal(bestTimeForDistance(r.t, r.d, 5000), 1250);
  assert.equal(bestTimeForDistance(r.t, r.d, 1000), 250);
  assert.equal(bestTimeForDistance(r.t, r.d, 100000), null, 'never ran that far');
});

test('run metrics: records, zones histogram, efficiency, decoupling', () => {
  // 60 minutes steady at 3.33 m/s; HR drifts from 145 to 155 in the second half.
  const r = run(3600, () => 3.33, (s) => (s < 1800 ? 145 : 155));
  const m = computeStreamMetrics({ t: r.t, d: r.d, v: r.v, hr: r.hr }, 'run');
  assert.equal(m.movingSeconds, 3600);
  assert.ok(m.bestTime!['5000'] > 1495 && m.bestTime!['5000'] < 1505, `${m.bestTime!['5000']}`);
  assert.ok(m.bestTime!['10000']);
  assert.equal(m.bestTime!['21097.5'], undefined, 'did not run a half');
  assert.equal(m.hrHist!['145'], 1800);
  assert.equal(m.hrHist!['155'], 1800);
  assert.equal(m.avgHr, 150);
  assert.ok(Math.abs(m.efficiency! - (3.33 * 60) / 150) < 0.01);
  assert.ok(m.decouplingPct! > 5 && m.decouplingPct! < 8, `decoupling ${m.decouplingPct}`);
});

test('ride metrics: power curve and normalized power', () => {
  const t = Array.from({ length: 3601 }, (_, i) => i);
  // 20 minutes at 280 W inside an hour at 180 W.
  const w = t.map((s) => (s >= 1200 && s < 2400 ? 280 : 180));
  const m = computeStreamMetrics({ t, w, hr: t.map(() => 140) }, 'bike');
  assert.equal(m.bestPower!['1200'], 280);
  assert.equal(m.bestPower!['60'], 280);
  assert.ok(m.bestPower!['3600'] >= 212 && m.bestPower!['3600'] <= 215, `${m.bestPower!['3600']}`);
  assert.equal(m.avgPower, 213);
  assert.ok(m.normalizedPower! > m.avgPower!, 'variable power → NP above average');
  assert.equal(m.powerHist!['280'], 1200);
  // Constant power: NP equals it.
  assert.equal(Math.round(normalizedPower(t, t.map(() => 200))!), 200);
});

test('pauses do not count as time at the last reading', () => {
  const m = computeStreamMetrics({ t: [0, 1, 2, 600, 601], hr: [150, 150, 150, 150, 150], mov: [1, 1, 1, 1, 1] }, 'run');
  assert.ok(m.hrHist!['150'] <= 33, `${m.hrHist!['150']} seconds counted`);
});

const e = (activityId: string, day: string, value: number, kind: 'time' | 'power' = 'time', key = 5000): Effort => ({ activityId, day, sport: 'run', kind, key, value });

test('records are judged at the time, and first attempts are not celebrated', () => {
  const list = [e('a', '2026-01-01', 1500), e('b', '2026-02-01', 1480), e('c', '2026-03-01', 1470), e('d', '2026-04-01', 1490), e('f', '2026-05-01', 1460)];
  const got = achievements(list);
  // a, b: fewer than 2 prior efforts → not celebrated.
  assert.deepEqual(got.map((x) => [x.activityId, x.rank, x.previousBest]), [['c', 1, 1480], ['d', 3, null], ['f', 1, 1470]]);
  // Backfilled out of order: same answer.
  assert.deepEqual(achievements([...list].reverse()).map((x) => [x.activityId, x.rank]), [['c', 1], ['d', 3], ['f', 1]]);
});

test('power records: higher is better; current records list is ordered for display', () => {
  const p = [e('a', '2026-01-01', 250, 'power', 1200), e('b', '2026-02-01', 260, 'power', 1200), e('c', '2026-03-01', 270, 'power', 1200)];
  assert.deepEqual(achievements(p).map((x) => [x.activityId, x.rank]), [['c', 1]]);
  const rows = currentRecords([...p, e('r', '2026-01-01', 1500), e('m', '2026-01-02', 300, 'time', 1000)]);
  assert.deepEqual(rows.map((r) => recordLabel(r.kind, r.key)), ['1K', '5K', '20 min']);
  assert.equal(rows[2].best.activityId, 'c');
  assert.equal(rows[2].attempts, 3);
});

test('effortsOf flattens metrics; labels read naturally', () => {
  const list = effortsOf('x', '2026-01-01', 'run', { version: 1, elapsedSeconds: 1, movingSeconds: 1, bestTime: { '5000': 1500, '1609.344': 420 } });
  assert.equal(list.length, 2);
  assert.equal(recordLabel('time', 1609.344), 'Mile');
  assert.equal(recordLabel('time', 21097.5), 'Half marathon');
  assert.equal(recordLabel('power', 5), '5 s');
  assert.equal(recordLabel('power', 3600), '1 h');
});

import { downsample, hrZones, powerZones } from '@/engine/streams/zones';

test('time in zones splits straddling buckets; downsample keeps shape and drops dropouts', () => {
  // max HR 190 → bounds 0,114,133,152,171. Bucket 150–155 straddles 152.
  const z = hrZones({ '150': 100, '120': 60 }, 190);
  assert.deepEqual(z.map((b) => b.seconds), [0, 60, 40, 60, 0]);
  const p = powerZones({ '200': 600 }, 250); // 200–210 W at FTP 250: 80–84% → tempo
  assert.equal(p[2].name, 'Tempo');
  assert.equal(p[2].seconds, 600);
  const s = { t: Array.from({ length: 1000 }, (_, i) => i), hr: Array.from({ length: 1000 }, (_, i) => (i % 2 ? 0 : 150)) };
  const d = downsample(s, 100);
  assert.equal(d.t.length, 100);
  assert.ok(d.hr!.every((h) => h === 150), 'zeros are dropouts');
});
