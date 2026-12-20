/* Hazard perception clips and video case studies, drawn by scene.js.
   Each hazard has a scoring window [start, end] in seconds. As in the real
   test, the earlier you respond inside the window, the more you score:
   the window is split into five equal bands worth 5, 4, 3, 2 and 1. */
(function () {
  'use strict';

  /* Keys relative to the camera: [[t, x, gap], ...] -> absolute keys,
     sampled every 0.25 s so motion stays smooth. */
  function rel(h, pts) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      for (var t = a[0]; t < b[0]; t += 0.25) {
        var f = (t - a[0]) / (b[0] - a[0]);
        out.push([t, a[1] + (b[1] - a[1]) * f, h.z(t) + a[2] + (b[2] - a[2]) * f]);
      }
    }
    var l = pts[pts.length - 1];
    out.push([l[0], l[1], h.z(l[0]) + l[2]]);
    return out;
  }
  /* Constant-speed traffic: z = z0 + v t */
  function steady(x, z0, v, dur) { return [[0, x, z0], [dur, x, z0 + v * dur]]; }

  var people = [
    { top: '#6a1b9a', legs: '#263238', hair: '#3e2723' },
    { top: '#00897b', legs: '#37474f', hair: '#212121' },
    { top: '#f4511e', legs: '#1a237e', hair: '#795548' },
    { top: '#5d4037', legs: '#212121', hair: '#9e9e9e' },
    { top: '#1565c0', legs: '#424242', hair: '#ffcc80' }
  ];
  function ped(id, keys, style, extra) {
    var o = { id: id, type: 'ped', keys: keys, facing: 'toward' };
    var s = people[style % people.length];
    for (var k in s) o[k] = s[k];
    for (var e in extra || {}) o[e] = extra[e];
    return o;
  }

  var HP = [];

  /* 1. Child steps out between parked cars */
  HP.push({
    id: 'hp1', title: 'Residential street with parked cars', road: 'urban', dur: 26, seed: 11, camX: [[0, -0.6]],
    speed: [[0, 11.5], [14.5, 11.5], [17, 1.2], [19.5, 1.2], [22, 9], [26, 11]],
    scenery: function () { return {}; },
    build: function (h) {
      var S = h.z(17.5), zc = S + 9;
      this.scenery = { parked: [['left', -10, zc - 3.2, 0.1], ['left', zc + 2.6, 700, 0.1], ['right', 40, 700, 0.35]], trees: true };
      return [
        { id: 'kid', type: 'child', top: '#e53935', legs: '#1a237e', hair: '#5d4037', facing: 'right', keys: [[0, -5.2, zc + 0.6], [12.4, -5.2, zc + 0.6], [13.2, -3.7, zc + 0.6], [13.6, -3.6, zc + 0.6], [15.4, -1.6, zc + 0.6], [18.5, 0.8, zc + 0.6], [20.5, 4.3, zc + 0.6], [24, 5.4, zc + 0.6]] },
        ped('walker', [[0, 5.2, S + 60], [26, 5.2, S + 25]], 3),
        { id: 'onc1', type: 'car', color: '#90a4ae', facing: 'toward', keys: steady(1.75, S + 260, -11, 26) }
      ];
    },
    hazards: [{ start: 12.4, end: 16.4, actors: ['kid'], label: 'A child walks out between parked cars', explain: 'The first clue is the child moving towards the kerb in the gap between the parked cars. Respond when they start to move, not when they are already in the road. Parked cars hide children (Rule 207).' }]
  });

  /* 2. Car pulls out of a side road on the left */
  HP.push({
    id: 'hp2', title: 'Side road on the left', road: 'urban', dur: 25, seed: 21, camX: [[0, -1.6]],
    speed: [[0, 12], [12.8, 12], [15.5, 1], [18.5, 1], [21, 10], [25, 12]],
    build: function (h) {
      var zj = h.z(15.5) + 14;
      this.junctions = [{ side: 'left', z: zj, w: 8 }];
      this.scenery = { parked: [['right', 30, zj - 10, 0.3], ['right', zj + 10, 700, 0.3]], signs: [['w-side', zj - 70]] };
      return [
        { id: 'emerge', type: 'car', color: '#1e88e5', facing: 'right', keys: [[0, -90, zj + 1.75], [13, -9, zj + 1.75], [14.6, -2.8, zj + 1.75], [17.5, -2.6, zj + 1.75], [19, 0.5, zj + 1.75], [20, 1.75, zj + 1.75], [21, 1.75, zj - 6], [25, 1.75, zj - 60]], state: [[20, { facing: 'toward' }]] },
        { id: 'onc', type: 'van', color: '#eeeeee', w: 2, h: 2.2, facing: 'toward', keys: steady(1.75, zj + 120, -12, 25) },
        ped('p1', [[0, -5, zj - 40], [25, -5, zj + 10]], 1, { facing: 'away' })
      ];
    },
    hazards: [{ start: 12.5, end: 16.5, actors: ['emerge'], label: 'A car comes out of the side road without stopping', explain: 'The blue car is approaching the junction too fast to stop at the give-way lines. Respond as soon as you see it is not slowing down. Watch side roads on both sides as you pass them.' }]
  });

  /* 3. Cyclist ahead with an oncoming lorry */
  HP.push({
    id: 'hp3', title: 'Country road with a cyclist', road: 'rural', dur: 30, seed: 31,
    speed: [[0, 21], [9, 21], [13, 6], [19, 6], [21, 10], [25, 18], [30, 20]],
    camX: [[0, -1.7], [18.5, -1.7], [21, 0.7], [25, 0.7], [27, -1.7]],
    build: function (h) {
      return [
        { id: 'bike', type: 'cyclist', top: '#43a047', facing: 'away', keys: [[0, -2.3, 175], [10, -2.3, 235], [11.2, -1.6, 242.2], [13.5, -1.6, 256], [14.5, -2.3, 262], [30, -2.3, 355]] },
        { id: 'lorry', type: 'lorry', color: '#ef6c00', w: 2.5, h: 3.6, facing: 'toward', keys: steady(1.75, 659, -20, 30) },
        { id: 'onc', type: 'car', color: '#fdd835', facing: 'toward', keys: steady(1.75, 260, -22, 30) }
      ];
    },
    hazards: [{ start: 9.5, end: 13.5, actors: ['bike', 'lorry'], label: 'You catch up with a cyclist as a lorry approaches', explain: 'You are closing quickly on the cyclist, who moves out to avoid a rough patch, and the oncoming lorry means you cannot overtake. Slow down and wait. When it is clear, leave at least 1.5 metres (Rule 163).' }]
  });

  /* 4. Horse riders round a bend on a narrow lane */
  function bendRight(z) {
    if (z < 90) return 0;
    if (z < 190) return 0.004 * (z - 90) * (z - 90);
    if (z < 290) { var d = z - 190; return 40 + 0.8 * d - 0.004 * d * d; }
    return 80;
  }
  HP.push({
    id: 'hp4', title: 'Narrow country lane with a bend', road: 'lane', dur: 28, seed: 41, curve: bendRight,
    speed: [[0, 14], [9.5, 14], [12.5, 4.2], [28, 4.4]],
    scenery: { hedgeH: 2.3 },
    build: function (h) {
      this.scenery = { hedgeH: 2.3, signs: [['w-bendr', 40, -3.2]] };
      return [
        { id: 'horse', type: 'horse', color: '#5d4037', facing: 'away', keys: [[0, -0.9, 149], [28, -0.9, 149 + 2 * 28]] },
        { id: 'onc', type: 'car', color: '#c62828', facing: 'toward', keys: [[0, 0.9, 210], [6, 0.9, 120], [9, 0.9, 50]] }
      ];
    },
    hazards: [{ start: 9, end: 13, actors: ['horse'], label: 'A horse rider is around the bend', explain: 'On a narrow lane with high hedges you cannot see round the bend, so be ready to stop. When you see the rider, slow right down: no faster than 10 mph when passing, with at least 2 metres of space (Rule 215).' }]
  });

  /* 5. Ball then child near a school */
  HP.push({
    id: 'hp5', title: 'Street near a school', road: 'urban', dur: 24, seed: 51, camX: [[0, -0.6]],
    speed: [[0, 11], [11.5, 11], [14, 1.5], [17, 1.5], [19.5, 8], [24, 10]],
    build: function (h) {
      var zb = h.z(14.5) + 10;
      this.scenery = { parked: [['right', 20, zb - 2.5, 0.1], ['right', zb + 2.8, 700, 0.1], ['left', 20, zb - 30, 0.3], ['left', zb + 15, 700, 0.2]], signs: [['w-children', zb - 80]] };
      this.surface = [{ type: 'text', x: -1.75, z: zb - 45, text: 'SCHOOL', color: '#f2c400' }];
      return [
        { id: 'ball', type: 'ball', from: 10.4, color: '#e53935', keys: [[10.4, 4.6, zb, 0], [11, 3.2, zb, 0.4], [11.4, 2, zb, 0], [11.8, 0.8, zb, 0.3], [12.3, -0.6, zb, 0], [13.2, -2.4, zb, 0.1], [14, -3.1, zb, 0]] },
        { id: 'kid', type: 'child', top: '#1e88e5', legs: '#263238', hair: '#212121', facing: 'left', keys: [[0, 6.4, zb + 1], [11.6, 6.4, zb + 1], [12.6, 3.6, zb + 1], [14.2, 0.6, zb + 1], [15.6, -1.4, zb + 1], [16.4, -1.4, zb + 1], [18, 2.0, zb + 1], [19, 4.8, zb + 1], [24, 5.6, zb + 1]], state: [[16.4, { facing: 'right' }]] },
        ped('mum', [[0, 5.6, zb + 40], [24, 5.6, zb + 8]], 0)
      ];
    },
    hazards: [{ start: 10.6, end: 14.6, actors: ['ball', 'kid'], label: 'A ball rolls into the road and a child follows', explain: 'A ball in the road near a school is a strong clue that a child will follow. Respond when the ball appears, then be ready to stop (Rules 207 and 208).' }]
  });

  /* 6. Queue forming on a dual carriageway */
  HP.push({
    id: 'hp6', title: 'Dual carriageway', road: 'dual', dur: 26, seed: 61,
    speed: [[0, 29], [11.5, 29], [16, 8], [19, 3], [22, 2], [26, 2]],
    build: function (h) {
      return [
        { id: 'a', type: 'car', color: '#c62828', facing: 'away', keys: rel(h, [[0, -5.25, 80], [10, -5.25, 80], [13, -5.25, 62], [16, -5.25, 40], [19, -5.25, 26], [22, -5.25, 20], [26, -5.25, 18]]), state: [[10, { brake: true }]] },
        { id: 'b', type: 'car', color: '#eeeeee', facing: 'away', keys: rel(h, [[0, -1.75, 125], [10.3, -1.75, 125], [13, -1.75, 104], [16, -1.75, 72], [19, -1.75, 58], [22, -1.75, 51], [26, -1.75, 49]]), state: [[10.3, { brake: true }]] },
        { id: 'c', type: 'van', color: '#1565c0', w: 2, h: 2.3, facing: 'away', keys: rel(h, [[0, -5.25, 170], [9.5, -5.25, 170], [13, -5.25, 130], [16, -5.25, 95], [19, -5.25, 80], [22, -5.25, 74], [26, -5.25, 72]]), state: [[9.5, { brake: true }], [14, { hazards: true }]] },
        { id: 'd', type: 'lorry', color: '#78909c', w: 2.5, h: 3.6, facing: 'away', keys: rel(h, [[0, -5.25, 220], [9, -5.25, 220], [14, -5.25, 160], [19, -5.25, 128], [26, -5.25, 120]]), state: [[9, { brake: true }]] },
        { id: 'o1', type: 'car', color: '#fdd835', facing: 'toward', keys: steady(4.3, 400, -30, 26) },
        { id: 'o2', type: 'car', color: '#424242', facing: 'toward', keys: steady(7.8, 700, -28, 26) }
      ];
    },
    hazards: [{ start: 9.6, end: 13.6, actors: ['a', 'b', 'c'], label: 'Traffic ahead is braking and a queue is forming', explain: 'Brake lights coming on far ahead, then a vehicle using hazard warning lights, mean a queue. Respond to the first brake lights. Drivers may use hazard lights briefly on a dual carriageway to warn of a hazard ahead (Rule 116).' }]
  });

  /* 7. Lorry joining a motorway */
  HP.push({
    id: 'hp7', title: 'Motorway junction', road: 'motorway', dur: 26, seed: 71,
    speed: [[0, 30], [11, 30], [13.5, 26], [26, 29]],
    camX: [[0, -8.75], [13.5, -8.75], [15.5, -5.25]],
    build: function (h) {
      var z0 = h.z(0) - 40, z1 = h.z(16) + 30;
      this.surface = [{ type: 'stripe', x0: -16.5, x1: -10.5, z: z0, len: z1 - z0, color: '#505359' }];
      for (var z = z0; z < z1; z += 6) this.surface.push({ type: 'stripe', x0: -10.68, x1: -10.52, z: z, len: 2.5 });
      this.scenery = { extra: [{ type: 'gantry', z: h.z(6) + 20, panels: [{ x: -8.75, text: '' }] }], signs: [['i-countdown', h.z(0) + 120, -17]] };
      return [
        { id: 'lorry', type: 'lorry', color: '#2e7d32', w: 2.5, h: 3.7, facing: 'away', keys: rel(h, [[0, -14.2, 90], [8, -13.6, 60], [11, -12.8, 40], [12.5, -11.4, 32], [14, -9.6, 26], [15, -8.75, 25], [16, -8.75, 24], [26, -8.75, 40]]), state: [[8.6, { indicator: 'right' }], [15.5, { indicator: null }]] },
        { id: 'm1', type: 'car', color: '#eeeeee', facing: 'away', keys: rel(h, [[0, -5.25, -30], [26, -5.25, 140]]) },
        { id: 'm2', type: 'car', color: '#212121', facing: 'away', keys: rel(h, [[0, -1.75, 60], [26, -1.75, 230]]) },
        { id: 'o1', type: 'lorry', color: '#b0bec5', w: 2.5, h: 3.6, facing: 'toward', keys: steady(8.3, 600, -25, 26) }
      ];
    },
    hazards: [{ start: 9.5, end: 13.5, actors: ['lorry'], label: 'A lorry joining from the slip road moves into your lane', explain: 'Traffic joining should give priority to traffic on the motorway (Rule 259), but be ready for it to move across. The lorry is indicating and closing on your lane. Ease off, check mirrors and move to lane 2 if it is safe.' }]
  });

  /* 8. Bus pulling out from a stop */
  HP.push({
    id: 'hp8', title: 'High street bus stop', road: 'urban', dur: 24, seed: 81, camX: [[0, -1.2]],
    speed: [[0, 11], [11.8, 11], [14.5, 2], [17, 2], [19, 7], [24, 8]],
    build: function (h) {
      var zb = h.z(14.5) + 14;
      this.scenery = { parked: [['right', 20, 700, 0.3]], extra: [{ type: 'sign', id: 'm-bus', z: zb + 7, x: -4.1 }] };
      this.surface = [{ type: 'text', x: -2.3, z: zb + 9, text: 'BUS STOP', color: '#f2c400' }];
      return [
        { id: 'bus', type: 'bus', color: '#c62828', w: 2.5, h: 3.2, dest: true, facing: 'away', keys: [[0, -2.4, zb], [12.2, -2.4, zb], [14.5, -1.6, zb + 5], [17, -1.4, zb + 16], [24, -1.4, zb + 72]], state: [[10.8, { indicator: 'right' }], [15, { indicator: null }]] },
        ped('q1', [[0, -5, zb + 4]], 2, { facing: 'right' }),
        ped('q2', [[0, -5.6, zb + 6]], 4, { facing: 'right' }),
        { id: 'onc', type: 'car', color: '#3949ab', facing: 'toward', keys: steady(1.75, zb + 150, -11, 24) }
      ];
    },
    hazards: [{ start: 10.8, end: 14.8, actors: ['bus'], label: 'The bus signals and pulls out', explain: 'A bus at a stop with its right indicator on is about to move off. Give way to it if you can do so safely (Rule 223). Respond when the indicator starts.' }]
  });

  /* 9. Car reversing out of a driveway */
  HP.push({
    id: 'hp9', title: 'Houses with driveways', road: 'urban', dur: 22, seed: 91, camX: [[0, -1.5]],
    speed: [[0, 11], [10.8, 11], [13.2, 1], [16, 1], [18, 8], [22, 10]],
    build: function (h) {
      var zd = h.z(13.4) + 11;
      this.scenery = { gaps: [[zd - 4, zd + 4, 'left']], parked: [['right', 20, 700, 0.4]], trees: true };
      return [
        { id: 'rev', type: 'car', color: '#8e24aa', facing: 'left', reversing: true, keys: [[0, -9.5, zd], [9.5, -9.5, zd], [12.5, -5, zd], [14, -3.4, zd], [22, -3.4, zd]] },
        ped('p', [[0, 5.2, zd + 30], [22, 5.2, zd - 2]], 1)
      ];
    },
    hazards: [{ start: 9.5, end: 13.5, actors: ['rev'], label: 'A car reverses out of a driveway', explain: 'Reversing lights and slow backwards movement in a driveway mean a car may come out across your path, and the driver may not see you. Respond when it starts to move.' }]
  });

  /* 10. Tractor from a field gateway */
  HP.push({
    id: 'hp10', title: 'Farm gateway', road: 'rural', dur: 26, seed: 101,
    speed: [[0, 20], [10, 20], [13.5, 5], [26, 5.5]],
    build: function (h) {
      var zg = h.z(13.5) + 28;
      this.scenery = { gaps: [[zg - 5, zg + 5, 'right']] };
      this.surface = [{ type: 'stripe', x0: 3.3, x1: 30, z: zg - 3, len: 6, color: '#6d5a3b' }];
      return [
        { id: 'tractor', type: 'tractor', color: '#2e7d32', w: 2.4, facing: 'left', keys: [[0, 16, zg], [10.5, 16, zg], [13, 4.5, zg], [15.5, -1.5, zg + 2], [26, -1.7, zg + 2 + 55]], state: [[15.5, { facing: 'away' }]] },
        { id: 'onc', type: 'car', color: '#eeeeee', facing: 'toward', keys: steady(1.75, 300, -22, 26) }
      ];
    },
    hazards: [{ start: 10.5, end: 14.5, actors: ['tractor'], label: 'A tractor pulls out of a field', explain: 'Gaps in hedges and mud on the road are clues that farm vehicles may emerge. Respond when the tractor starts to move towards the road. Farm vehicles are slow, so expect to follow at its speed.' }]
  });

  /* 11. Oncoming car overtakes a parked van */
  HP.push({
    id: 'hp11', title: 'Delivery van on the other side', road: 'urban', dur: 22, seed: 111, camX: [[0, -1.5]],
    speed: [[0, 11], [9.8, 11], [12.3, 1.5], [15.5, 1.5], [17.5, 9], [22, 11]],
    build: function (h) {
      var zv = h.z(12.3) + 20;
      this.scenery = { parked: [['right', 20, zv - 8, 0.3], ['right', zv + 10, 700, 0.3]] };
      return [
        { id: 'van', type: 'van', color: '#f5f5f5', w: 2, h: 2.4, facing: 'toward', x: 2.4, z: zv, hazards: true },
        { id: 'over', type: 'car', color: '#d84315', facing: 'toward', keys: [[0, 1.75, zv + 150], [8.5, 1.75, zv + 30], [10.5, 0.9, zv + 6], [12, 0.2, zv - 8], [13, 1.4, zv - 16], [14.5, 1.75, zv - 30], [22, 1.75, zv - 130]] },
        ped('dl', [[0, 4.6, zv + 1], [22, 4.6, zv + 1]], 2, { facing: 'left' })
      ];
    },
    hazards: [{ start: 9, end: 13, actors: ['over'], label: 'An oncoming car pulls out round the parked van', explain: 'The van blocks the other side of the road, so the oncoming driver must pull out to pass it. Expect them to move into your path and be ready to slow or stop (Rule 163).' }]
  });

  /* 12. Car from the right at a crossroads */
  HP.push({
    id: 'hp12', title: 'Country crossroads', road: 'rural', dur: 24, seed: 121,
    speed: [[0, 19], [11, 19], [14, 2], [16.5, 2], [19, 12], [24, 18]],
    build: function (h) {
      var zx = h.z(14) + 12;
      this.junctions = [{ side: 'left', z: zx, w: 7 }, { side: 'right', z: zx, w: 7 }];
      this.scenery = { signs: [['w-cross', zx - 120]] };
      return [
        { id: 'cross', type: 'car', color: '#1565c0', facing: 'left', keys: [[0, 60, zx - 1.75], [11, 15, zx - 1.75], [12.8, 4, zx - 1.75], [13.8, -1, zx - 1.75], [15, -9, zx - 1.75], [17, -30, zx - 1.75]] },
        { id: 'onc', type: 'car', color: '#eeeeee', facing: 'toward', keys: steady(1.75, 220, -20, 24) }
      ];
    },
    hazards: [{ start: 11, end: 15, actors: ['cross'], label: 'A car from the right does not stop at the crossroads', explain: 'The crossroads sign warns you before you get there. The car on the right is approaching too fast to stop. Respond as soon as you see that, and be ready to stop.' }]
  });

  /* 13. Deer at dusk */
  HP.push({
    id: 'hp13', title: 'Country road at dusk', road: 'rural', dur: 24, seed: 131, dusk: true, sky: ['#3b4a6b', '#b07a63'], hills: '#3f5a45',
    speed: [[0, 20], [12, 20], [15, 3], [19, 2], [21, 10], [24, 16]],
    build: function (h) {
      var zd = h.z(15) + 18;
      return [
        { id: 'deer1', type: 'deer', l: 1.4, h: 1.3, color: '#8d5a3c', facing: 'right', keys: [[0, -9, zd], [11.5, -8, zd], [13, -4, zd], [14.5, -1.5, zd], [16.5, 2, zd], [18, 6, zd], [24, 12, zd]] },
        { id: 'deer2', type: 'deer', l: 1.3, h: 1.2, color: '#7a4b30', facing: 'right', keys: [[0, -10, zd + 2], [15.5, -9, zd + 2], [17, -4, zd + 2], [18.5, 0, zd + 2], [20, 5, zd + 2], [24, 10, zd + 2]] }
      ];
    },
    hazards: [{ start: 11.5, end: 15.5, actors: ['deer1', 'deer2'], label: 'A deer crosses, and another follows', explain: 'Deer are most active around dawn and dusk and often move in groups, so after one crosses, expect more. Respond as soon as the first deer moves towards the road.' }]
  });

  /* 14. Two hazards: a car door, then a pedestrian at a zebra crossing */
  HP.push({
    id: 'hp14', title: 'Town street with a zebra crossing', road: 'urban', dur: 34, seed: 141,
    speed: [[0, 11], [8.8, 11], [10.5, 4], [12, 4], [13.5, 10], [17.5, 11], [19.8, 11], [22.5, 1], [25.5, 1], [27.5, 8], [34, 10]],
    camX: [[0, -0.6], [9.8, -0.6], [11.5, 0.5], [13.5, 0.5], [14.5, -0.6]],
    build: function (h) {
      var zdoor = h.z(10.5) + 14, zz = h.z(22.5) + 10;
      this.surface = [{ type: 'zebra', z: zz }];
      this.scenery = { parked: [['left', -10, zdoor - 3, 0.1], ['left', zdoor + 3, zz - 20, 0.1], ['left', zz + 6, 800, 0.1]], extra: [{ type: 'beacon', x: -3.9, z: zz - 0.3 }, { type: 'beacon', x: 3.9, z: zz - 0.3 }] };
      return [
        { id: 'door', type: 'car', color: '#00695c', facing: 'away', x: -2.5, z: zdoor, state: [[7.4, { doorOpen: true }], [14, { doorOpen: false }]] },
        ped('zp', [[0, 5, zz + 30], [17, 5, zz + 8], [19.5, 4.6, zz + 1.5], [20.3, 3.8, zz + 1.5], [21.2, 2.5, zz + 1.5], [25, -4, zz + 1.5], [34, -5, zz - 5]], 0, { state: [[19.5, { facing: 'left' }]] }),
        ped('other', [[0, -5, zdoor + 40], [34, -5, zdoor + 5]], 4),
        { id: 'onc', type: 'car', color: '#fbc02d', facing: 'toward', keys: steady(1.75, zdoor + 200, -10, 34) }
      ];
    },
    hazards: [
      { start: 7.4, end: 11.4, actors: ['door'], label: 'A car door opens into the road', explain: 'Someone opens the door of a parked car. Give parked cars a door\'s width where you can and respond as soon as the door starts to open.' },
      { start: 18.6, end: 22.6, actors: ['zp'], label: 'A pedestrian goes to cross at the zebra', explain: 'The pedestrian is heading for the zebra crossing. Since 2022 you should give way to people waiting to cross at a zebra, and you MUST give way once they have stepped on (Rule 195).' }
    ]
  });

  /* ---------- video case studies (multiple-choice part) ---------- */
  var CASES = [
    {
      id: 'cs1', title: 'Driving through a town', road: 'urban', dur: 30, seed: 201, camX: [[0, -1.6], [17, -1.6], [19, -0.2], [22.5, -0.2], [24, -1.6]],
      speed: [[0, 12], [9, 12], [11.5, 0], [14.5, 0], [16.5, 9], [30, 11]],
      build: function (h) {
        var zz = h.z(11.5) + 6;
        this.surface = [{ type: 'zebra', z: zz }];
        this.scenery = { parked: [['right', 30, zz - 25, 0.3], ['right', zz + 10, 900, 0.3]], signs: [['o-30', h.z(0) + 25, -4.2], ['w-zebra', zz - 60]], extra: [{ type: 'beacon', x: -3.9, z: zz - 0.3 }, { type: 'beacon', x: 3.9, z: zz - 0.3 }] };
        return [
          ped('w', [[0, -4.4, zz + 1.5], [10.8, -4.4, zz + 1.5], [11.6, -3.4, zz + 1.5], [14.4, 3.6, zz + 1.5], [30, 4.8, zz + 20]], 1, { facing: 'right' }),
          { id: 'cyc', type: 'cyclist', top: '#1e88e5', facing: 'away', keys: [[0, -2.4, zz + 60], [30, -2.4, zz + 60 + 5 * 30]] },
          { id: 'onc', type: 'car', color: '#eeeeee', facing: 'toward', keys: steady(1.75, zz + 300, -11, 30) }
        ];
      },
      questions: [
        { id: 'cs1a', q: 'At the start of the clip you pass a sign. What speed limit does it show?', opts: [
          { t: '30 mph', why: 'Correct. The red-ringed circle shows 30. In England and Scotland 30 mph is the usual limit on roads with street lights (Rule 124).' },
          { t: '20 mph', why: 'No. A 20 mph limit would show 20 in the red ring. It is the default in built-up areas in Wales.' },
          { t: '40 mph', why: 'No. Look again at the number in the red ring.' },
          { t: 'National speed limit', why: 'No. That is a white disc with a black diagonal band, not a number.' }], ans: [0], rule: 'Rule 124' },
        { id: 'cs1b', q: 'Why did the driver stop before the zebra crossing?', opts: [
          { t: 'A pedestrian was waiting to cross', why: 'Correct. You should give way to people waiting to cross at a zebra crossing, and you MUST give way once they are on it (Rule 195).' },
          { t: 'The traffic lights were red', why: 'No. Zebra crossings have flashing amber beacons, not traffic lights.' },
          { t: 'The beacons had stopped flashing', why: 'No. Belisha beacons flash all the time. They do not tell you to stop.' },
          { t: 'To let the cyclist ahead get further away', why: 'No. The driver stopped for the pedestrian at the crossing.' }], ans: [0], rule: 'Rule 195' },
        { id: 'cs1c', q: 'The driver later overtakes the cyclist at about 25 mph. What is the minimum space they should leave?', opts: [
          { t: '1.5 metres', why: 'Correct. Leave at least 1.5 metres when overtaking a cyclist at speeds up to 30 mph, and more at higher speeds (Rule 163).' },
          { t: '0.5 metres', why: 'No. That is far too close. 0.5 metres is the distance cyclists are advised to keep from the kerb.' },
          { t: '1 metre', why: 'No. The Highway Code gives at least 1.5 metres at up to 30 mph.' },
          { t: '2 metres', why: 'No. 2 metres is the guide for horse riders and for pedestrians walking in the road. For a cyclist at up to 30 mph it is at least 1.5 metres.' }], ans: [0], rule: 'Rule 163' }
      ]
    },
    {
      id: 'cs2', title: 'Driving on a country road', road: 'rural', dur: 30, seed: 211,
      speed: [[0, 22], [10, 22], [13, 4.2], [24, 4.2], [26, 9], [30, 14]],
      camX: [[0, -1.7], [23.5, -1.7], [25.5, 1.4], [30, 1.4]],
      build: function (h) {
        this.scenery = { signs: [['o-nsl', h.z(0) + 30, -4.2], ['w-bendr', h.z(0) + 150]] };
        return [
          { id: 'horse', type: 'horse', color: '#4e342e', facing: 'away', keys: [[0, -2.0, h.z(13) + 14 - 13 * 3.6], [30, -2.0, h.z(13) + 14 + 17 * 3.6]] },
          { id: 'onc', type: 'van', color: '#eeeeee', w: 2, h: 2.3, facing: 'toward', keys: steady(1.75, 737, -20, 30) }
        ];
      },
      questions: [
        { id: 'cs2a', q: 'The clip starts with a national speed limit sign on a single carriageway. What is the speed limit for a car?', opts: [
          { t: '60 mph', why: 'Correct. For cars, the national speed limit is 60 mph on a single carriageway (Rule 124).' },
          { t: '70 mph', why: 'No. 70 mph is the national limit on dual carriageways and motorways.' },
          { t: '50 mph', why: 'No. 50 mph is the limit for a car towing a caravan or trailer on a single carriageway.' },
          { t: '40 mph', why: 'No. The national speed limit for cars on a single carriageway is 60 mph.' }], ans: [0], rule: 'Rule 124' },
        { id: 'cs2b', q: 'What is the highest speed you should pass the horse rider at?', opts: [
          { t: '10 mph', why: 'Correct. Slow down to a maximum of 10 mph when you see a horse on the road, and pass wide (Rule 215).' },
          { t: '20 mph', why: 'No. That is too fast to pass a horse safely. The guide is a maximum of 10 mph.' },
          { t: '5 mph', why: 'Not the figure in the Code. You may need to go this slowly, but the maximum given is 10 mph.' },
          { t: 'Any speed, if you leave 2 metres', why: 'No. You need both: no more than 10 mph and at least 2 metres of space.' }], ans: [0], rule: 'Rule 215' },
        { id: 'cs2c', q: 'Why did the driver wait behind the horse before overtaking?', opts: [
          { t: 'A van was coming the other way', why: 'Correct. Only overtake when you can leave at least 2 metres and the road ahead is clear (Rules 163 and 215).' },
          { t: 'Overtaking horses is not allowed', why: 'No. You may overtake a horse when it is safe, slowly and with plenty of room.' },
          { t: 'The rider gave a signal to stop', why: 'No. The rider did not signal in this clip.' },
          { t: 'There was a solid white line', why: 'No. The driver waited because of the oncoming van.' }], ans: [0], rule: 'Rule 215' }
      ]
    },
    {
      id: 'cs3', title: 'Driving on a smart motorway', road: 'motorway', dur: 28, seed: 221,
      speed: [[0, 30], [8, 30], [12, 22], [28, 22]],
      camX: [[0, -8.75], [14, -8.75], [16.5, -5.25]],
      build: function (h) {
        var g1 = h.z(4) + 120, g2 = h.z(12) + 140;
        this.scenery = { extra: [
          { type: 'gantry', z: g1, panels: [{ x: -8.75, id: 's-50ring' }, { x: -5.25, id: 's-50ring' }, { x: -1.75, id: 's-50ring' }] },
          { type: 'gantry', z: g2, panels: [{ x: -8.75, id: 's-redx' }, { x: -5.25, id: 's-50ring' }, { x: -1.75, id: 's-50ring' }] }
        ] };
        return [
          { id: 'car', type: 'car', color: '#c62828', facing: 'away', keys: rel(h, [[0, -5.25, 50], [28, -5.25, 70]]) },
          { id: 'broke', type: 'car', color: '#9e9e9e', facing: 'away', hazards: true, x: -8.75, z: g2 + 220 },
          { id: 'onc', type: 'lorry', color: '#b0bec5', w: 2.5, h: 3.6, facing: 'toward', keys: steady(8.3, 700, -25, 28) }
        ];
      },
      questions: [
        { id: 'cs3a', q: 'The overhead signs show 50 inside a red ring. What does this mean?', opts: [
          { t: 'A mandatory speed limit of 50 mph', why: 'Correct. A speed shown inside a red ring is a legal limit that you MUST NOT exceed (Rule 261).' },
          { t: 'An advisory speed of 50 mph', why: 'No. An advisory speed is shown without a red ring.' },
          { t: 'A minimum speed of 50 mph', why: 'No. Minimum speeds are shown in a blue circle.' },
          { t: 'Lane 1 is closed to vehicles over 50 feet long', why: 'No. The sign is a speed limit.' }], ans: [0], rule: 'Rule 261' },
        { id: 'cs3b', q: 'A red X appears above the left lane. What must the driver do?', opts: [
          { t: 'Move out of that lane and not drive in it', why: 'Correct. You MUST NOT drive in a lane closed by a red X (Rule 258). Move into an open lane in good time.' },
          { t: 'Use the lane only to overtake', why: 'No. The lane is closed. You must not use it at all beyond the sign.' },
          { t: 'Stop on the hard shoulder', why: 'No. Only use the hard shoulder in an emergency or when signs direct you to.' },
          { t: 'Turn on hazard warning lights and continue', why: 'No. Leave the closed lane. Hazard lights do not make it legal to continue.' }], ans: [0], rule: 'Rule 258' },
        { id: 'cs3c', q: 'Why might a lane be closed with a red X on a smart motorway?', opts: [
          { t: 'A vehicle has broken down or there is an incident ahead', why: 'Correct. Red X signals protect people and vehicles in a live lane, such as a breakdown or road works.' },
          { t: 'The lane is reserved for buses', why: 'No. Bus lanes have their own signs and markings.' },
          { t: 'Traffic is light so the lane is not needed', why: 'No. A red X shows the lane is closed for safety.' },
          { t: 'The speed limit has ended', why: 'No. A red X closes a lane. It does not show a speed limit.' }], ans: [0], rule: 'Rule 258' }
      ]
    }
  ];

  /* Turn a definition into a TTScene.Clip. build() may set junctions,
     scenery and surface on the definition before the clip is created. */
  function make(def) {
    var d = {};
    for (var k in def) d[k] = def[k];
    var holder = { junctions: def.junctions, scenery: def.scenery, surface: null };
    // The camera table must exist before build() can ask for h.z(t), so
    // build a throwaway clip first to get the helper.
    var probe = new TTScene.Clip({ dur: d.dur, speed: d.speed, z0: d.z0, road: d.road, camX: d.camX });
    var actors = def.build ? def.build.call(holder, probe.helper) : [];
    d.junctions = holder.junctions || [];
    d.scenery = holder.scenery || {};
    var surf = holder.surface || [];
    d.surface = function () { return surf; };
    d.actors = function () { return actors; };
    return new TTScene.Clip(d);
  }

  window.TTClips = { HP: HP, CASES: CASES, make: make };
})();
