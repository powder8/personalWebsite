/* A small pseudo-3D driving renderer for the hazard perception clips, the
   video case studies and the animated lessons. Everything is drawn on a
   canvas from a clip definition, so the clips are deterministic: time t
   always produces the same frame, which makes scoring and replays exact.

   World units are metres. z runs forward along the road, x is lateral
   (negative = left, where we drive in GB), y is up. */
(function () {
  'use strict';
  var W = 960, H = 540, HZ = Math.round(H * 0.43), F = 760, CAMH = 1.3, NEAR = 1.2, FAR = 260;

  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  /* Piecewise-linear lookup in [[t, v], ...]. */
  function keyed(keys, t) {
    if (!keys || !keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (var i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        var a = keys[i - 1], b = keys[i];
        return lerp(a[1], b[1], (t - a[0]) / ((b[0] - a[0]) || 1));
      }
    }
    return keys[keys.length - 1][1];
  }

  /* ---------- road layouts ---------- */
  var ROADS = {
    urban: { ground: '#6f8f5a', cam: -1.75, strips: [[-7.5, -3.6, '#b9b9b4'], [-3.6, -3.45, '#d8d8d2'], [-3.45, 3.45, '#55585f'], [3.45, 3.6, '#d8d8d2'], [3.6, 7.5, '#b9b9b4']],
      lines: [{ x: 0, w: 0.12, dash: [3, 6] }], edge: 3.45 },
    rural: { ground: '#5f8a43', cam: -1.7, strips: [[-5.5, -3.3, '#7c9a55'], [-3.3, 3.3, '#5a5d63'], [3.3, 5.5, '#7c9a55']],
      lines: [{ x: 0, w: 0.12, dash: [3, 9] }, { x: -3.1, w: 0.1 }, { x: 3.1, w: 0.1 }], edge: 3.3 },
    lane: { ground: '#5f8a43', cam: -0.7, strips: [[-4, -2.3, '#7a8f4e'], [-2.3, 2.3, '#64666a'], [2.3, 4, '#7a8f4e']], lines: [], edge: 2.3 },
    dual: { ground: '#64894a', cam: -5.25, strips: [[-9.5, -7.3, '#7c9a55'], [-7.3, 0, '#55585f'], [0, 2.5, '#6f8f4f'], [2.5, 9.8, '#55585f'], [9.8, 12, '#7c9a55']],
      lines: [{ x: -3.5, w: 0.12, dash: [2, 7] }, { x: -7.1, w: 0.15 }, { x: -0.2, w: 0.15 }, { x: 6.15, w: 0.12, dash: [2, 7] }], edge: 7.3, barrier: 1.25 },
    motorway: { ground: '#64894a', cam: -8.75, strips: [[-17, -13.8, '#7c9a55'], [-13.8, -10.6, '#62656b'], [-10.6, 0, '#505359'], [0, 3, '#6f8f4f'], [3, 13.6, '#505359'], [13.6, 16.8, '#62656b'], [16.8, 20, '#7c9a55']],
      lines: [{ x: -3.5, w: 0.15, dash: [2, 7] }, { x: -7, w: 0.15, dash: [2, 7] }, { x: -10.6, w: 0.2 }, { x: -0.2, w: 0.15, color: '#e8c33a' }, { x: 6.5, w: 0.15, dash: [2, 7] }, { x: 10, w: 0.15, dash: [2, 7] }], edge: 13.8, barrier: 1.5 }
  };

  /* ---------- sign images (drawn on posts) ---------- */
  var signImgs = {};
  function signImg(id) {
    if (signImgs[id]) return signImgs[id];
    if (!window.TTSigns || !TTSigns.byId[id]) return null;
    var img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TTSigns.byId[id].svg.replace('<svg ', '<svg width="200" height="200" '));
    signImgs[id] = img;
    return img;
  }

  /* ---------- clip ---------- */
  function Clip(def) {
    this.def = def;
    this.road = ROADS[def.road || 'urban'];
    this.dur = def.dur;
    var dt = 1 / 30, n = Math.ceil(def.dur / dt) + 2, z = def.z0 || 0;
    this.camTable = new Float32Array(n);
    for (var i = 0; i < n; i++) { this.camTable[i] = z; z += keyed(def.speed, i * dt) * dt; }
    this.dt = dt;
    var self = this;
    var helper = {
      z: function (t) { return self.camZ(t); },
      ahead: function (t, d) { return self.camZ(t) + d; },
      rng: rng(def.seed || 7)
    };
    this.helper = helper;
    this.actors = (def.actors ? def.actors(helper) : []).map(normaliseActor);
    this.scenery = buildScenery(def, this.road, helper);
    this.surface = def.surface ? def.surface(helper) : [];
  }
  Clip.prototype.camZ = function (t) {
    var i = clamp(t / this.dt, 0, this.camTable.length - 2), i0 = Math.floor(i);
    return lerp(this.camTable[i0], this.camTable[i0 + 1], i - i0);
  };
  Clip.prototype.camX = function (t) { return this.def.camX ? keyed(this.def.camX, t) : this.road.cam; };
  Clip.prototype.curve = function (z) { return this.def.curve ? this.def.curve(z) : 0; };
  Clip.prototype.speedAt = function (t) { return keyed(this.def.speed, t); };

  function normaliseActor(a) {
    // keys: [[t, x, z], ...] or a.x / a.z static
    a.state = a.state || [];
    return a;
  }
  function actorPos(a, t) {
    var x = a.x || 0, z = a.z || 0, y = a.y || 0;
    if (a.keys && a.keys.length) {
      var k = a.keys;
      if (t <= k[0][0]) { x = k[0][1]; z = k[0][2]; y = k[0][3] || 0; }
      else if (t >= k[k.length - 1][0]) { var l = k[k.length - 1]; x = l[1]; z = l[2]; y = l[3] || 0; }
      else for (var i = 1; i < k.length; i++) if (t <= k[i][0]) {
        var p = k[i - 1], q = k[i], f = (t - p[0]) / ((q[0] - p[0]) || 1);
        x = lerp(p[1], q[1], f); z = lerp(p[2], q[2], f); y = lerp(p[3] || 0, q[3] || 0, f);
        break;
      }
    }
    // state: [[t, {props}], ...] step changes (brake lights, indicators, doors, facing)
    var st = {};
    for (var k2 in a) if (k2 !== 'keys' && k2 !== 'state') st[k2] = a[k2];
    (a.state || []).forEach(function (s) { if (t >= s[0]) for (var p2 in s[1]) st[p2] = s[1][p2]; });
    // moving? used for walking animation
    var moving = false;
    if (a.keys && a.keys.length > 1) {
      var x2 = actorPosRaw(a, t + 0.05);
      moving = Math.abs(x2[0] - x) + Math.abs(x2[1] - z) > 0.01;
    }
    st.px = x; st.pz = z; st.py = y; st.moving = moving;
    return st;
  }
  function actorPosRaw(a, t) {
    var k = a.keys;
    if (t <= k[0][0]) return [k[0][1], k[0][2]];
    if (t >= k[k.length - 1][0]) return [k[k.length - 1][1], k[k.length - 1][2]];
    for (var i = 1; i < k.length; i++) if (t <= k[i][0]) {
      var p = k[i - 1], q = k[i], f = (t - p[0]) / ((q[0] - p[0]) || 1);
      return [lerp(p[1], q[1], f), lerp(p[2], q[2], f)];
    }
  }

  /* Scenery: houses, hedges, trees, lamps, parked cars. Deterministic. */
  function buildScenery(def, road, h) {
    var out = [], r = rng((def.seed || 7) * 31 + 5), sc = def.scenery || {};
    var zEnd = h.z(def.dur) + FAR + 20, zStart = (def.z0 || 0) - 10;
    var gaps = (sc.gaps || []).slice();
    (def.junctions || []).forEach(function (j) { gaps.push([j.z - j.w / 2 - 3, j.z + j.w / 2 + 3, j.side]); });
    function inGap(z0, z1, side) {
      return gaps.some(function (g) { return (!g[2] || g[2] === side) && z1 > g[0] && z0 < g[1]; });
    }
    var kind = def.road || 'urban';
    ['left', 'right'].forEach(function (side) {
      var m = side === 'left' ? -1 : 1;
      if (kind === 'urban' && sc.houses !== false) {
        var palette = sc.housePalette || ['#b5654a', '#c9a27c', '#9a5a44', '#d6c7a8', '#8d6e5a', '#c4846a'];
        for (var z = zStart; z < zEnd;) {
          var len = 8 + r() * 5;
          if (!inGap(z, z + len, side)) out.push({ type: 'house', side: side, x: m * (9 + r() * 2), z0: z, z1: z + len, h: 6 + r() * 2, color: palette[Math.floor(r() * palette.length)], roof: r() > 0.5 ? '#4b4a4f' : '#6b3f33' });
          z += len + 1.5 + r() * 3;
        }
        for (var zl = zStart + 10; zl < zEnd; zl += 32) if (!inGap(zl - 1, zl + 1, side)) out.push({ type: 'lamp', x: m * 3.9, z: zl + (side === 'left' ? 0 : 16) });
        if (sc.trees) for (var zt = zStart; zt < zEnd; zt += 14 + r() * 20) if (!inGap(zt - 2, zt + 2, side)) out.push({ type: 'tree', x: m * (5.6 + r()), z: zt, s: 0.7 + r() * 0.3 });
      }
      if (kind === 'rural' || kind === 'lane') {
        var hx = m * (road.edge + 1.2);
        for (var zh = zStart; zh < zEnd; zh += 14) if (!inGap(zh, zh + 14, side) && sc.hedges !== false) out.push({ type: 'hedge', x: hx, z0: zh, z1: zh + 14, h: sc.hedgeH || 1.9 });
        for (var zt2 = zStart; zt2 < zEnd; zt2 += 12 + r() * 30) if (!inGap(zt2 - 3, zt2 + 3, side)) out.push({ type: 'tree', x: m * (road.edge + 3 + r() * 6), z: zt2, s: 0.9 + r() * 0.6 });
      }
      if (kind === 'dual' || kind === 'motorway') {
        for (var zt3 = zStart; zt3 < zEnd; zt3 += 10 + r() * 25) out.push({ type: 'tree', x: side === 'left' ? -(road.edge + 6 + r() * 10) : (road.edge + (kind === 'motorway' ? 10 : 6) + r() * 10), z: zt3, s: 1 + r() * 0.6 });
      }
    });
    if (road.barrier) for (var zb = zStart; zb < zEnd; zb += 12) out.push({ type: 'barrier', x: road.barrier, z0: zb, z1: zb + 12 });
    (sc.parked || []).forEach(function (p) {
      // p: [side, zFrom, zTo] - a row of parked cars along the kerb
      var cols = ['#c62828', '#1e88e5', '#eeeeee', '#424242', '#7cb342', '#8e24aa', '#fdd835', '#90a4ae', '#3949ab'];
      for (var zp = p[1]; zp < p[2]; zp += 5.2 + r() * 2.5) {
        if (r() < (p[3] || 0.12)) continue;
        out.push({ type: 'car', x: (p[0] === 'left' ? -1 : 1) * (road.edge - 1.05), z: zp, color: cols[Math.floor(r() * cols.length)], facing: p[0] === 'left' ? 'away' : 'toward', parked: true });
      }
    });
    (sc.signs || []).forEach(function (s) { out.push({ type: 'sign', id: s[0], z: s[1], x: s[2] || -(road.edge + 0.8), plate: s[3] }); });
    (sc.extra || []).forEach(function (e) { out.push(e); });
    return out;
  }

  /* ---------- projection ---------- */
  function Cam(clip, t) {
    this.z = clip.camZ(t);
    this.lane = clip.camX(t);
    this.clip = clip;
    this.c0 = clip.curve(this.z);
    this.slope = (clip.curve(this.z + 1) - clip.curve(this.z - 1)) / 2;
  }
  Cam.prototype.p = function (x, y, z) {
    var dz = z - this.z;
    if (dz < 0.05) dz = 0.05;
    var rel = x + this.clip.curve(z) - this.c0 - this.slope * dz - this.lane;
    var s = F / dz;
    return { x: W / 2 + rel * s, y: HZ + (CAMH - y) * s, s: s, dz: dz };
  };

  /* ---------- drawing helpers ---------- */
  function poly(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function groundQuad(ctx, cam, x0, x1, z0, z1, fill) {
    var n = cam.z + NEAR;
    if (z1 <= n) return;
    if (z0 < n) z0 = n;
    if (z0 > cam.z + FAR) return;
    poly(ctx, [cam.p(x0, 0, z0), cam.p(x1, 0, z0), cam.p(x1, 0, z1), cam.p(x0, 0, z1)], fill);
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = clamp(Math.round(r * f), 0, 255); g = clamp(Math.round(g * f), 0, 255); b = clamp(Math.round(b * f), 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---------- road surface ---------- */
  function drawRoad(ctx, clip, cam) {
    var road = clip.road;
    // Segment boundaries, denser near the camera.
    var zs = [], d = NEAR;
    while (d < FAR) { zs.push(cam.z + d); d += Math.max(0.8, d * 0.07); }
    zs.push(cam.z + FAR);
    for (var i = zs.length - 2; i >= 0; i--) {
      road.strips.forEach(function (s) { groundQuad(ctx, cam, s[0], s[1], zs[i], zs[i + 1], s[2]); });
    }
    // Junction mouths cut across pavements and verges.
    (clip.def.junctions || []).forEach(function (j) {
      var m = j.side === 'left' ? -1 : 1, e = road.edge;
      var col = road.strips.filter(function (s) { return s[0] < 0.5 && s[1] > -0.5; })[0];
      groundQuad(ctx, cam, m > 0 ? e - 0.2 : -e - 60, m > 0 ? e + 60 : -e + 0.2, j.z - j.w / 2, j.z + j.w / 2, col ? col[2] : '#55585f');
      if (j.lines !== false) {
        // Give-way lines across the mouth of the side road.
        var gx = m * (e + 0.6);
        for (var k = j.z - j.w / 2 + 0.3; k < j.z - 0.3; k += 0.9) {
          groundQuad(ctx, cam, gx - 0.15, gx + 0.15, k, k + 0.5, '#e8e8e8');
          groundQuad(ctx, cam, gx + m * 0.5 - 0.15, gx + m * 0.5 + 0.15, k, k + 0.5, '#e8e8e8');
        }
      }
    });
    // Lane markings
    road.lines.forEach(function (ln) {
      var col = ln.color || '#e8e8e8';
      if (!ln.dash) {
        for (var i = zs.length - 2; i >= 0; i--) groundQuad(ctx, cam, ln.x - ln.w / 2, ln.x + ln.w / 2, zs[i], zs[i + 1], col);
        return;
      }
      var P = ln.dash[0] + ln.dash[1];
      var k0 = Math.floor((cam.z + NEAR) / P), k1 = Math.ceil((cam.z + 140) / P);
      for (var k = k1; k >= k0; k--) {
        var z0 = k * P;
        if (clip.def.noCentre && ln.x === 0 && clip.def.noCentre.some(function (r) { return z0 > r[0] && z0 < r[1]; })) continue;
        groundQuad(ctx, cam, ln.x - ln.w / 2, ln.x + ln.w / 2, z0, z0 + ln.dash[0], col);
      }
    });
    // Extra surface markings (zebra stripes, zig-zags, text)
    clip.surface.forEach(function (s) { drawSurface(ctx, cam, s, road); });
  }
  function drawSurface(ctx, cam, s, road) {
    if (s.type === 'zebra') {
      for (var x = -road.edge + 0.1; x < road.edge - 0.4; x += 1.0) groundQuad(ctx, cam, x, x + 0.5, s.z, s.z + 3, '#f2f2f2');
      // zig-zags on both sides
      [-1, 1].forEach(function (m) {
        for (var z = s.z - 18; z < s.z - 1; z += 2) groundQuad(ctx, cam, m * (road.edge - 0.35) - 0.08, m * (road.edge - 0.35) + 0.08, z, z + 1.6, s.yellow ? '#f2c400' : '#f2f2f2');
      });
    } else if (s.type === 'stripe') {
      groundQuad(ctx, cam, s.x0, s.x1, s.z, s.z + (s.len || 0.3), s.color || '#f2f2f2');
    } else if (s.type === 'yellowlines') {
      var m = s.side === 'left' ? -1 : 1, e = road.edge - 0.25;
      groundQuad(ctx, cam, m * e - 0.06, m * e + 0.06, s.z0, s.z1, '#f2c400');
      groundQuad(ctx, cam, m * (e - 0.22) - 0.06, m * (e - 0.22) + 0.06, s.z0, s.z1, '#f2c400');
    } else if (s.type === 'text') {
      var p = cam.p(s.x, 0, s.z);
      if (p.dz < NEAR || p.dz > 120) return;
      ctx.save();
      ctx.fillStyle = s.color || '#f2f2f2';
      ctx.translate(p.x, p.y);
      ctx.scale(1, 0.28);
      ctx.font = '700 ' + Math.max(4, p.s * 1.1) + 'px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.text, 0, 0);
      ctx.restore();
    }
  }

  /* ---------- objects ---------- */
  function drawVehicleRear(ctx, p, o, t, front) {
    var s = p.s, w = (o.w || 1.8) * s, h = (o.h || 1.45) * s, x = p.x, y = p.y;
    var body = o.color || '#c62828';
    var kind = o.type;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x - w * 0.55, y - 0.06 * s, w * 1.1, 0.12 * s);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(x - w / 2 + 0.05 * s, y - 0.4 * s, 0.32 * s, 0.4 * s);
    ctx.fillRect(x + w / 2 - 0.37 * s, y - 0.4 * s, 0.32 * s, 0.4 * s);
    if (kind === 'bus' || kind === 'lorry' || kind === 'van') {
      ctx.fillStyle = body;
      rr(ctx, x - w / 2, y - h, w, h - 0.3 * s, 0.15 * s); ctx.fill();
      ctx.fillStyle = front ? '#2b3440' : (kind === 'lorry' ? shade(body, 0.85) : '#2b3440');
      if (kind === 'bus' || front) ctx.fillRect(x - w * 0.42, y - h * 0.92, w * 0.84, h * 0.38);
      else if (kind === 'van') ctx.fillRect(x - w * 0.45, y - h * 0.9, w * 0.9, h * 0.3);
      if (kind === 'lorry' && !front) { ctx.strokeStyle = shade(body, 0.7); ctx.lineWidth = Math.max(1, 0.05 * s); ctx.strokeRect(x - w * 0.46, y - h * 0.95, w * 0.92, h * 0.75); }
      if (kind === 'bus' && o.dest) { ctx.fillStyle = '#ffb300'; ctx.fillRect(x - w * 0.3, y - h * 0.98, w * 0.6, h * 0.05); }
    } else if (kind === 'tractor') {
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(x - w / 2, y - 1.5 * s, 0.5 * s, 1.5 * s); ctx.fillRect(x + w / 2 - 0.5 * s, y - 1.5 * s, 0.5 * s, 1.5 * s);
      ctx.fillStyle = body; ctx.fillRect(x - w * 0.3, y - 1.4 * s, w * 0.6, 1.0 * s);
      ctx.fillStyle = 'rgba(40,50,60,0.8)'; ctx.fillRect(x - w * 0.28, y - 2.6 * s, w * 0.56, 1.2 * s);
      ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(1, 0.06 * s); ctx.strokeRect(x - w * 0.28, y - 2.6 * s, w * 0.56, 1.2 * s);
      ctx.fillStyle = '#ffb300'; ctx.fillRect(x - 0.1 * s, y - 2.75 * s, 0.2 * s, 0.15 * s);
      return;
    } else {
      ctx.fillStyle = body;
      rr(ctx, x - w / 2, y - 0.9 * s, w, 0.62 * s, 0.12 * s); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - w * 0.44, y - 0.88 * s); ctx.lineTo(x - w * 0.34, y - h); ctx.lineTo(x + w * 0.34, y - h); ctx.lineTo(x + w * 0.44, y - 0.88 * s); ctx.closePath();
      ctx.fillStyle = shade(body, 0.9); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - w * 0.38, y - 0.92 * s); ctx.lineTo(x - w * 0.31, y - h + 0.08 * s); ctx.lineTo(x + w * 0.31, y - h + 0.08 * s); ctx.lineTo(x + w * 0.38, y - 0.92 * s); ctx.closePath();
      ctx.fillStyle = front ? '#5b6b7c' : '#2b3440'; ctx.fill();
    }
    // lights
    var ly = y - 0.72 * s, lw = 0.32 * s, lh = 0.14 * s;
    if (front) {
      ctx.fillStyle = o.lights ? '#fffbe0' : '#e8e8e0';
      ctx.fillRect(x - w / 2 + 0.08 * s, ly, lw, lh); ctx.fillRect(x + w / 2 - 0.08 * s - lw, ly, lw, lh);
      ctx.fillStyle = '#f5f5f5'; ctx.fillRect(x - 0.25 * s, y - 0.5 * s, 0.5 * s, 0.11 * s);
    } else {
      var braking = o.brake;
      ctx.fillStyle = braking ? '#ff1a1a' : '#8a1010';
      ctx.fillRect(x - w / 2 + 0.06 * s, ly, lw, lh); ctx.fillRect(x + w / 2 - 0.06 * s - lw, ly, lw, lh);
      if (braking) {
        ctx.fillStyle = 'rgba(255,40,40,0.35)';
        ctx.beginPath(); ctx.arc(x - w / 2 + 0.2 * s, ly + lh / 2, 0.3 * s, 0, 7); ctx.arc(x + w / 2 - 0.2 * s, ly + lh / 2, 0.3 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff1a1a'; ctx.fillRect(x - 0.2 * s, y - h + 0.02 * s, 0.4 * s, 0.05 * s);
      }
      ctx.fillStyle = '#f2c400'; ctx.fillRect(x - 0.26 * s, y - 0.5 * s, 0.52 * s, 0.11 * s);
    }
    blinkers(ctx, o, t, x - w / 2 + 0.06 * s, x + w / 2 - 0.06 * s - lw * 0.6, ly + lh + 0.02 * s, lw * 0.6, lh * 0.8, front);
    if (o.reversing && !front) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w / 2 + 0.4 * s, ly, 0.12 * s, lh); }
  }
  function blinkers(ctx, o, t, xl, xr, y, w, h, front) {
    var on = (o.indicator || o.hazards) && Math.floor(t * 3) % 2 === 0;
    if (!on) return;
    ctx.fillStyle = '#ffa000';
    var left = o.hazards || o.indicator === 'left', right = o.hazards || o.indicator === 'right';
    if (front) { var tmp = left; left = right; right = tmp; } // facing us, their left is on our right
    if (left) { ctx.fillRect(xl, y, w, h); ctx.fillStyle = 'rgba(255,160,0,0.4)'; ctx.beginPath(); ctx.arc(xl + w / 2, y + h / 2, h * 2.2, 0, 7); ctx.fill(); ctx.fillStyle = '#ffa000'; }
    if (right) { ctx.fillRect(xr, y, w, h); ctx.fillStyle = 'rgba(255,160,0,0.4)'; ctx.beginPath(); ctx.arc(xr + w / 2, y + h / 2, h * 2.2, 0, 7); ctx.fill(); }
  }
  function drawVehicleSide(ctx, p, o, t) {
    var s = p.s, L = (o.l || 4.2) * s, h = (o.h || 1.45) * s, x = p.x, y = p.y;
    var dir = o.facing === 'left' ? -1 : 1, body = o.color || '#1e88e5';
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - L / 2, y - 0.05 * s, L, 0.1 * s);
    if (o.type === 'bus' || o.type === 'lorry' || o.type === 'van') {
      ctx.fillStyle = body; rr(ctx, x - L / 2, y - h, L, h - 0.3 * s, 0.2 * s); ctx.fill();
      ctx.fillStyle = '#2b3440';
      if (o.type === 'bus') ctx.fillRect(x - L * 0.45, y - h * 0.9, L * 0.9, h * 0.32);
      else ctx.fillRect(x + dir * L * 0.32 - L * 0.08, y - h * 0.9, L * 0.16, h * 0.3);
    } else {
      ctx.fillStyle = body; rr(ctx, x - L / 2, y - 0.9 * s, L, 0.62 * s, 0.15 * s); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - L * 0.3, y - 0.88 * s); ctx.lineTo(x - L * 0.18, y - h); ctx.lineTo(x + L * 0.16, y - h); ctx.lineTo(x + L * 0.32, y - 0.88 * s); ctx.closePath();
      ctx.fillStyle = shade(body, 0.9); ctx.fill();
      ctx.fillStyle = '#2b3440'; ctx.fillRect(x - L * 0.2, y - h + 0.08 * s, L * 0.17, 0.4 * s); ctx.fillRect(x + L * 0.0, y - h + 0.08 * s, L * 0.15, 0.4 * s);
    }
    ctx.fillStyle = '#1b1b1b';
    [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.arc(x + k * (L / 2 - 0.75 * s), y - 0.33 * s, 0.33 * s, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#fffbe0'; ctx.fillRect(x + dir * (L / 2 - 0.05 * s) - (dir > 0 ? 0.12 * s : 0), y - 0.75 * s, 0.12 * s, 0.14 * s);
    if ((o.indicator || o.hazards) && Math.floor(t * 3) % 2 === 0) { ctx.fillStyle = '#ffa000'; ctx.beginPath(); ctx.arc(x + dir * (L / 2 - 0.15 * s), y - 0.6 * s, 0.14 * s, 0, 7); ctx.fill(); }
    if (o.doorOpen) { ctx.fillStyle = shade(body, 0.75); ctx.fillRect(x - L * 0.05, y - 0.95 * s, 0.12 * s, 0.7 * s); }
  }
  function drawDoor(ctx, p, o) {
    // An opened driver's door on a parked car facing away, opening into the road.
    var s = p.s;
    ctx.fillStyle = shade(o.color || '#888888', 0.8);
    ctx.beginPath();
    ctx.moveTo(p.x + 0.9 * s, p.y - 0.3 * s); ctx.lineTo(p.x + 1.9 * s, p.y - 0.35 * s); ctx.lineTo(p.x + 1.9 * s, p.y - 1.2 * s); ctx.lineTo(p.x + 0.9 * s, p.y - 1.3 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b3440'; ctx.fillRect(p.x + 1.0 * s, p.y - 1.25 * s, 0.8 * s, 0.35 * s);
  }
  function drawPerson(ctx, p, o, t) {
    var s = p.s, h = (o.h || 1.75) * s, x = p.x, y = p.y;
    var top = o.top || '#3949ab', legs = o.legs || '#263238', skin = o.skin || '#e0b48e';
    var phase = o.moving ? Math.sin(t * 8 + (o.seed || 0)) : 0;
    var side = o.facing === 'left' || o.facing === 'right';
    var lw = Math.max(1, 0.13 * s);
    ctx.lineCap = 'round';
    ctx.strokeStyle = legs; ctx.lineWidth = lw;
    var hip = y - h * 0.5;
    ctx.beginPath();
    if (side) { ctx.moveTo(x, hip); ctx.lineTo(x + phase * 0.25 * s, y); ctx.moveTo(x, hip); ctx.lineTo(x - phase * 0.25 * s, y); }
    else { ctx.moveTo(x - 0.1 * s, hip); ctx.lineTo(x - 0.12 * s, y - Math.max(0, phase) * 0.08 * s); ctx.moveTo(x + 0.1 * s, hip); ctx.lineTo(x + 0.12 * s, y - Math.max(0, -phase) * 0.08 * s); }
    ctx.stroke();
    ctx.fillStyle = top;
    rr(ctx, x - 0.22 * s, y - h * 0.82, 0.44 * s, h * 0.36, 0.08 * s); ctx.fill();
    if (o.hivis) { ctx.fillStyle = '#d8ff3a'; ctx.fillRect(x - 0.22 * s, y - h * 0.7, 0.44 * s, 0.07 * s); }
    ctx.strokeStyle = top; ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    if (side) { ctx.moveTo(x, y - h * 0.78); ctx.lineTo(x - phase * 0.22 * s, y - h * 0.52); }
    else { ctx.moveTo(x - 0.2 * s, y - h * 0.78); ctx.lineTo(x - 0.26 * s, y - h * 0.52); ctx.moveTo(x + 0.2 * s, y - h * 0.78); ctx.lineTo(x + 0.26 * s, y - h * 0.52 + (o.wave ? -0.5 * s : 0)); }
    ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(x, y - h * 0.9, 0.12 * s * (h / (1.75 * s)) + 0.02 * s, 0, 7); ctx.fill();
    if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(x, y - h * 0.92, 0.12 * s, Math.PI, 0); ctx.fill(); }
    if (o.dogLead) { ctx.strokeStyle = '#222'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 0.25 * s, y - h * 0.52); ctx.lineTo(x + 0.8 * s, y - 0.4 * s); ctx.stroke(); }
  }
  function drawCyclist(ctx, p, o, t) {
    var s = p.s, x = p.x, y = p.y, side = o.facing === 'left' || o.facing === 'right';
    var top = o.top || '#e53935';
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = Math.max(1, 0.06 * s);
    if (side) {
      [-0.55, 0.55].forEach(function (k) { ctx.beginPath(); ctx.arc(x + k * s, y - 0.34 * s, 0.34 * s, 0, 7); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(x - 0.55 * s, y - 0.34 * s); ctx.lineTo(x - 0.1 * s, y - 0.85 * s); ctx.lineTo(x + 0.45 * s, y - 0.85 * s); ctx.lineTo(x + 0.55 * s, y - 0.34 * s); ctx.stroke();
      ctx.fillStyle = top; rr(ctx, x - 0.25 * s, y - 1.55 * s, 0.4 * s, 0.6 * s, 0.1 * s); ctx.fill();
    } else {
      ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x - 0.04 * s, y - 0.7 * s, 0.08 * s, 0.7 * s);
      ctx.fillStyle = '#d21'; ctx.fillRect(x - 0.06 * s, y - 0.85 * s, 0.12 * s, 0.08 * s);
      ctx.fillStyle = '#263238'; ctx.fillRect(x - 0.18 * s, y - 1.0 * s, 0.12 * s, 0.4 * s); ctx.fillRect(x + 0.06 * s, y - 1.0 * s, 0.12 * s, 0.4 * s);
      ctx.fillStyle = top; rr(ctx, x - 0.24 * s, y - 1.55 * s, 0.48 * s, 0.6 * s, 0.1 * s); ctx.fill();
      if (o.armOut) { ctx.fillRect(o.armOut === 'right' ? x + 0.2 * s : x - 0.75 * s, y - 1.45 * s, 0.55 * s, 0.1 * s); }
    }
    ctx.fillStyle = o.helmet || '#fdd835'; ctx.beginPath(); ctx.arc(x, y - 1.7 * s, 0.14 * s, 0, 7); ctx.fill();
  }
  function drawHorse(ctx, p, o, t) {
    var s = p.s, x = p.x, y = p.y, side = o.facing === 'left' || o.facing === 'right', c = o.color || '#6d4c41';
    ctx.fillStyle = c;
    if (side) {
      var d = o.facing === 'left' ? -1 : 1;
      rr(ctx, x - 1.0 * s, y - 1.6 * s, 2.0 * s, 0.7 * s, 0.3 * s); ctx.fill();
      ctx.fillRect(x - 0.9 * s, y - 1.0 * s, 0.15 * s, 1.0 * s); ctx.fillRect(x + 0.75 * s, y - 1.0 * s, 0.15 * s, 1.0 * s);
      ctx.beginPath(); ctx.moveTo(x + d * 0.8 * s, y - 1.5 * s); ctx.lineTo(x + d * 1.3 * s, y - 2.3 * s); ctx.lineTo(x + d * 1.5 * s, y - 2.1 * s); ctx.lineTo(x + d * 1.0 * s, y - 1.3 * s); ctx.fill();
    } else {
      rr(ctx, x - 0.35 * s, y - 1.65 * s, 0.7 * s, 0.85 * s, 0.25 * s); ctx.fill();
      ctx.fillRect(x - 0.28 * s, y - 0.9 * s, 0.14 * s, 0.9 * s); ctx.fillRect(x + 0.14 * s, y - 0.9 * s, 0.14 * s, 0.9 * s);
      ctx.fillStyle = '#3e2723'; ctx.fillRect(x - 0.05 * s, y - 1.5 * s, 0.1 * s, 0.7 * s);
    }
    // rider in hi-vis
    ctx.fillStyle = '#d8ff3a'; rr(ctx, x - 0.22 * s, y - 2.35 * s, 0.44 * s, 0.65 * s, 0.1 * s); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y - 2.5 * s, 0.14 * s, 0, 7); ctx.fill();
  }
  function drawAnimal(ctx, p, o, t) {
    var s = p.s, x = p.x, y = p.y, d = o.facing === 'left' ? -1 : 1;
    var L = (o.l || 0.8) * s, h = (o.h || 0.55) * s;
    ctx.fillStyle = o.color || '#8d6e63';
    rr(ctx, x - L / 2, y - h, L, h * 0.5, h * 0.2); ctx.fill();
    var ph = o.moving ? Math.sin(t * 12) * 0.12 * s : 0;
    ctx.fillRect(x - L * 0.4 + ph, y - h * 0.55, 0.07 * s, h * 0.55); ctx.fillRect(x + L * 0.35 - ph, y - h * 0.55, 0.07 * s, h * 0.55);
    ctx.beginPath(); ctx.arc(x + d * L * 0.55, y - h * 1.05, h * 0.25, 0, 7); ctx.fill();
  }
  function drawBall(ctx, p, o) {
    var s = p.s, r = 0.14 * s;
    ctx.fillStyle = o.color || '#e53935';
    ctx.beginPath(); ctx.arc(p.x, p.y - r - (o.py || 0) * s, r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 1.3 - (o.py || 0) * s, r * 0.3, 0, 7); ctx.fill();
  }
  function drawTree(ctx, cam, o) {
    var p = cam.p(o.x, 0, o.z), s = p.s * (o.s || 1);
    ctx.fillStyle = '#5d4037'; ctx.fillRect(p.x - 0.18 * s, p.y - 2.6 * s, 0.36 * s, 2.6 * s);
    ctx.fillStyle = o.color || '#2e7d32';
    ctx.beginPath(); ctx.arc(p.x, p.y - 3.6 * s, 1.7 * s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(p.x - 0.5 * s, p.y - 4.1 * s, 0.8 * s, 0, 7); ctx.fill();
  }
  function wallPoly(ctx, cam, x, z0, z1, y0, y1, fill) {
    var n = cam.z + NEAR;
    if (z1 <= n) return;
    if (z0 < n) z0 = n;
    poly(ctx, [cam.p(x, y0, z0), cam.p(x, y1, z0), cam.p(x, y1, z1), cam.p(x, y0, z1)], fill);
  }
  function drawHouse(ctx, cam, o) {
    wallPoly(ctx, cam, o.x, o.z0, o.z1, 0, o.h, o.color);
    var m = o.x < 0 ? -1 : 1;
    // roof slopes away from the road
    var n = cam.z + NEAR, z0 = Math.max(o.z0, n);
    if (o.z1 > n) poly(ctx, [cam.p(o.x, o.h, z0), cam.p(o.x + m * 3, o.h + 2.2, z0), cam.p(o.x + m * 3, o.h + 2.2, o.z1), cam.p(o.x, o.h, o.z1)], o.roof);
    // windows and door
    var span = o.z1 - o.z0;
    for (var f = 0; f < 2; f++) for (var k = 0; k < 3; k++) {
      var wz = o.z0 + span * (0.12 + k * 0.3), wy = f ? o.h * 0.62 : o.h * 0.2;
      if (!f && k === 1) { wallPoly(ctx, cam, o.x - m * 0.01, wz, wz + 1.0, 0, 2.1, '#3e2b22'); continue; }
      wallPoly(ctx, cam, o.x - m * 0.01, wz, wz + 1.4, wy, wy + 1.3, '#cfe3f0');
    }
    // garden wall
    wallPoly(ctx, cam, m * 7.6, o.z0, o.z1, 0, 0.8, '#8d6e63');
  }
  function drawHedge(ctx, cam, o) {
    wallPoly(ctx, cam, o.x, o.z0, o.z1, 0, o.h, '#3f6b2a');
    wallPoly(ctx, cam, o.x + (o.x < 0 ? 0.02 : -0.02), o.z0, o.z1, o.h - 0.3, o.h, '#4d7d33');
  }
  function drawBarrier(ctx, cam, o) {
    wallPoly(ctx, cam, o.x, o.z0, o.z1, 0.45, 0.75, '#b0b6bd');
    for (var z = o.z0; z < o.z1; z += 4) wallPoly(ctx, cam, o.x, z, z + 0.15, 0, 0.75, '#80868d');
  }
  function drawLamp(ctx, cam, o) {
    var p = cam.p(o.x, 0, o.z), s = p.s;
    ctx.fillStyle = '#555';
    ctx.fillRect(p.x - 0.07 * s, p.y - 7 * s, 0.14 * s, 7 * s);
    var m = o.x < 0 ? 1 : -1;
    ctx.fillRect(p.x, p.y - 7 * s, m * 1.2 * s, 0.12 * s);
    ctx.fillStyle = '#ddd'; ctx.fillRect(p.x + m * 1.0 * s - 0.2 * s, p.y - 6.95 * s, 0.4 * s, 0.12 * s);
  }
  function drawSign(ctx, cam, o) {
    var p = cam.p(o.x, 0, o.z), s = p.s;
    if (p.dz > 140) return;
    ctx.fillStyle = '#777'; ctx.fillRect(p.x - 0.05 * s, p.y - 2.4 * s, 0.1 * s, 2.4 * s);
    var img = signImg(o.id), size = (o.size || 0.9) * s;
    if (img && img.complete) ctx.drawImage(img, p.x - size / 2, p.y - 2.4 * s - size, size, size);
    if (o.plate) {
      ctx.fillStyle = '#fff'; ctx.fillRect(p.x - size * 0.6, p.y - 2.35 * s, size * 1.2, size * 0.3);
      ctx.fillStyle = '#000'; ctx.font = '700 ' + Math.max(3, size * 0.18) + 'px Arial'; ctx.textAlign = 'center'; ctx.fillText(o.plate, p.x, p.y - 2.35 * s + size * 0.22);
    }
  }
  function drawBeacon(ctx, cam, o, t) {
    var p = cam.p(o.x, 0, o.z), s = p.s;
    for (var i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(p.x - 0.06 * s, p.y - (i + 1) * 0.42 * s, 0.12 * s, 0.42 * s); }
    ctx.fillStyle = Math.floor(t * 1.5) % 2 ? '#ffb300' : '#ffcc55';
    ctx.beginPath(); ctx.arc(p.x, p.y - 2.75 * s, 0.22 * s, 0, 7); ctx.fill();
  }
  function drawGantry(ctx, cam, o, t) {
    var a = cam.p(-13.8, 0, o.z), b = cam.p(0.5, 0, o.z), s = a.s;
    if (a.dz > 220) return;
    ctx.fillStyle = '#7d8590';
    ctx.fillRect(a.x - 0.2 * s, a.y - 7 * s, 0.3 * s, 7 * s);
    ctx.fillRect(b.x - 0.1 * s, b.y - 7 * s, 0.3 * s, 7 * s);
    ctx.fillRect(a.x, a.y - 7 * s, b.x - a.x, 0.5 * s);
    (o.panels || []).forEach(function (pn) {
      var c = cam.p(pn.x, 0, o.z), sz = 1.6 * s;
      ctx.fillStyle = '#111'; ctx.fillRect(c.x - sz / 2, c.y - 6.6 * s, sz, sz);
      if (pn.id) { var img = signImg(pn.id); if (img && img.complete) ctx.drawImage(img, c.x - sz / 2, c.y - 6.6 * s, sz, sz); }
      if (pn.text) { ctx.fillStyle = '#ffb300'; ctx.font = '700 ' + Math.max(3, 0.4 * s) + 'px Arial'; ctx.textAlign = 'center'; ctx.fillText(pn.text, c.x, c.y - 5.6 * s); }
    });
  }

  function drawObject(ctx, cam, o, t) {
    var p = cam.p(o.px !== undefined ? o.px : o.x, 0, o.pz !== undefined ? o.pz : o.z);
    switch (o.type) {
      case 'car': case 'van': case 'bus': case 'lorry': case 'tractor':
        if (o.facing === 'left' || o.facing === 'right') drawVehicleSide(ctx, p, o, t);
        else drawVehicleRear(ctx, p, o, t, o.facing === 'toward');
        if (o.doorOpen && o.facing === 'away') drawDoor(ctx, p, o);
        break;
      case 'ped': drawPerson(ctx, p, o, t); break;
      case 'child': o.h = o.h || 1.2; drawPerson(ctx, p, o, t); break;
      case 'cyclist': drawCyclist(ctx, p, o, t); break;
      case 'horse': drawHorse(ctx, p, o, t); break;
      case 'dog': case 'deer': case 'sheep': drawAnimal(ctx, p, o, t); break;
      case 'ball': drawBall(ctx, p, o); break;
    }
  }

  /* Collect and depth-sort everything, then draw. */
  function render(ctx, clip, t, opts) {
    opts = opts || {};
    var cam = new Cam(clip, t);
    ctx.save();
    // sky
    var g = ctx.createLinearGradient(0, 0, 0, HZ);
    var sky = clip.def.sky || ['#8fc3ee', '#d6ecfa'];
    g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HZ + 1);
    // distant hills
    var off = -(cam.slope * 300 + clip.curve(cam.z) * 0.5) % 400;
    ctx.fillStyle = clip.def.hills || '#7fa37a';
    ctx.beginPath(); ctx.moveTo(0, HZ);
    for (var x = -400; x <= W + 400; x += 40) ctx.lineTo(x + off, HZ - 18 - 14 * Math.sin((x + 3 * 40) / 130) - 8 * Math.sin(x / 47));
    ctx.lineTo(W, HZ); ctx.closePath(); ctx.fill();
    ctx.fillStyle = clip.road.ground; ctx.fillRect(0, HZ, W, H - HZ);
    drawRoad(ctx, clip, cam);

    var items = [];
    clip.scenery.forEach(function (o) {
      var z = o.z !== undefined ? o.z : o.z1;
      var zn = o.z0 !== undefined ? o.z0 : o.z;
      if (z < cam.z + NEAR || zn > cam.z + FAR) return;
      items.push({ o: o, d: (o.z !== undefined ? o.z : (o.z0 + o.z1) / 2) - cam.z, scenery: true });
    });
    clip.actors.forEach(function (a) {
      if (a.from !== undefined && t < a.from) return;
      if (a.until !== undefined && t > a.until) return;
      var st = actorPos(a, t);
      var d = st.pz - cam.z;
      if (d < NEAR || d > FAR) return;
      items.push({ o: st, d: d, actor: a });
    });
    items.sort(function (a, b) { return b.d - a.d; });
    items.forEach(function (it) {
      var o = it.o;
      if (it.scenery) {
        switch (o.type) {
          case 'house': drawHouse(ctx, cam, o); break;
          case 'hedge': drawHedge(ctx, cam, o); break;
          case 'tree': drawTree(ctx, cam, o); break;
          case 'lamp': drawLamp(ctx, cam, o); break;
          case 'barrier': drawBarrier(ctx, cam, o); break;
          case 'sign': drawSign(ctx, cam, o); break;
          case 'beacon': drawBeacon(ctx, cam, o, t); break;
          case 'gantry': drawGantry(ctx, cam, o, t); break;
          case 'wall': wallPoly(ctx, cam, o.x, o.z0, o.z1, 0, o.h, o.color); break;
          default: drawObject(ctx, cam, o, t);
        }
      } else drawObject(ctx, cam, o, t);
      if (it.actor && opts.highlight && opts.highlight.indexOf(it.actor.id) >= 0) {
        var p = cam.p(o.px, 0, o.pz);
        ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y - 0.8 * p.s, Math.max(14, 1.6 * p.s), 0, 7); ctx.stroke();
      }
    });
    // dashboard edge and mirror hint
    ctx.fillStyle = '#16181c';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H - 26); ctx.quadraticCurveTo(W / 2, H - 52, W, H - 26); ctx.lineTo(W, H); ctx.fill();
    if (clip.def.dusk) { ctx.fillStyle = 'rgba(10,20,50,0.35)'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    return cam;
  }

  window.TTScene = { Clip: Clip, render: render, W: W, H: H, keyed: keyed, rng: rng };
})();
