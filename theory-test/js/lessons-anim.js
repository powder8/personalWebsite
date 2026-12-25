/* Animated, narrated lessons: one per topic. Each lesson is a list of
   slides; each slide draws on a 960x540 canvas for `dur` seconds and has a
   caption that doubles as the narration (read aloud with the browser's
   speech synthesis when the learner turns narration on). */
(function () {
  'use strict';
  var W = 960, H = 540;
  var COL = { bg: '#12121d', panel: '#1b1b2a', text: '#f4f4f8', muted: '#9a9ab0', accent: '#a855f7', cyan: '#22d3ee', green: '#34d399', red: '#f87171', amber: '#fbbf24', road: '#4a4d55', grass: '#3f6b35', line: '#e8e8e8' };

  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function bg(ctx) { ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H); }
  function text(ctx, s, x, y, size, color, align, weight) {
    ctx.fillStyle = color || COL.text;
    ctx.font = (weight || 700) + ' ' + size + 'px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function wrap(ctx, s, x, y, maxW, size, color, lh, weight) {
    ctx.font = (weight || 500) + ' ' + size + 'px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    var words = s.split(' '), line = '', yy = y;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { text(ctx, line, x, yy, size, color, 'left', weight || 500); line = words[i]; yy += lh || size * 1.35; }
      else line = test;
    }
    if (line) text(ctx, line, x, yy, size, color, 'left', weight || 500);
    return yy;
  }
  function rr(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function arrow(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w || 4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    var a = Math.atan2(y2 - y1, x2 - x1), s = 6 + (w || 4) * 2;
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45)); ctx.lineTo(x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
  }
  function measure(ctx, x1, y1, x2, y2, label, color) {
    ctx.strokeStyle = color || COL.amber; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    ctx.font = '700 18px Arial'; var w = ctx.measureText(label).width + 16;
    rr(ctx, mx - w / 2, my - 15, w, 30, 8, 'rgba(0,0,0,0.75)');
    text(ctx, label, mx, my, 18, color || COL.amber, 'center');
  }

  /* ---- top-down pieces (1 unit = 1 px) ---- */
  function car(ctx, x, y, ang, color, opts) {
    opts = opts || {};
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
    var l = opts.l || 64, w = opts.w || 30;
    rr(ctx, -l / 2, -w / 2, l, w, 7, color || '#3b82f6');
    rr(ctx, -l * 0.12, -w / 2 + 3, l * 0.3, w - 6, 4, 'rgba(20,25,35,0.8)');
    rr(ctx, -l * 0.42, -w / 2 + 4, l * 0.14, w - 8, 3, 'rgba(20,25,35,0.6)');
    if (opts.ind && Math.floor((opts.t || 0) * 3) % 2 === 0) {
      ctx.fillStyle = COL.amber;
      var side = opts.ind === 'left' ? -1 : 1;
      ctx.beginPath(); ctx.arc(l / 2 - 3, side * (w / 2 - 2), 5, 0, 7); ctx.arc(-l / 2 + 3, side * (w / 2 - 2), 5, 0, 7); ctx.fill();
    }
    if (opts.hazard && Math.floor((opts.t || 0) * 3) % 2 === 0) {
      ctx.fillStyle = COL.amber;
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0] * (l / 2 - 3), p[1] * (w / 2 - 2), 5, 0, 7); ctx.fill(); });
    }
    if (opts.brake) { ctx.fillStyle = '#ff2a2a'; ctx.fillRect(-l / 2 - 2, -w / 2 + 2, 4, 7); ctx.fillRect(-l / 2 - 2, w / 2 - 9, 4, 7); }
    ctx.restore();
  }
  function bike(ctx, x, y, ang, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
    ctx.fillStyle = '#222'; ctx.fillRect(-16, -2, 32, 4);
    ctx.fillStyle = color || COL.green; ctx.beginPath(); ctx.ellipse(-2, 0, 8, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd200'; ctx.beginPath(); ctx.arc(2, 0, 5, 0, 7); ctx.fill();
    ctx.restore();
  }
  function person(ctx, x, y, color, r) {
    ctx.fillStyle = color || COL.cyan; ctx.beginPath(); ctx.arc(x, y, r || 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2d0b0'; ctx.beginPath(); ctx.arc(x, y, (r || 9) * 0.5, 0, 7); ctx.fill();
  }
  function horse(ctx, x, y, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
    ctx.fillStyle = '#7b4a2c'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 11, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(32, 0, 10, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#d8ff3a'; ctx.beginPath(); ctx.arc(-2, 0, 8, 0, 7); ctx.fill();
    ctx.restore();
  }
  function hRoad(ctx, y, h, opts) {
    opts = opts || {};
    ctx.fillStyle = opts.verge || COL.grass; ctx.fillRect(0, y - h / 2 - 40, W, h + 80);
    ctx.fillStyle = COL.road; ctx.fillRect(0, y - h / 2, W, h);
    if (opts.centre !== false) { ctx.fillStyle = COL.line; for (var x = (opts.off || 0) % 60 - 60; x < W; x += 60) ctx.fillRect(x, y - 2, 30, 4); }
  }
  function lerpPts(pts, k) {
    k = clamp(k, 0, 1) * (pts.length - 1);
    var i = Math.min(Math.floor(k), pts.length - 2), f = k - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])];
  }

  /* ---- slide factories ---- */
  function title(t1, sub, cap, icon) {
    return { cap: cap, dur: 6, draw: function (ctx, t) {
      bg(ctx);
      var g = ctx.createRadialGradient(W * 0.75, 80, 20, W * 0.75, 80, 520);
      g.addColorStop(0, 'rgba(168,85,247,0.35)'); g.addColorStop(1, 'rgba(168,85,247,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var a = ease(t / 1.2);
      ctx.globalAlpha = a;
      if (icon) text(ctx, icon, 80, 170 - 20 * (1 - a), 64, COL.text, 'left');
      text(ctx, t1, 80, 260 - 20 * (1 - a), 54, COL.text, 'left', 800);
      ctx.globalAlpha = ease((t - 0.8) / 1.2);
      wrap(ctx, sub, 82, 330, 780, 24, COL.muted, 34);
      ctx.globalAlpha = 1;
      text(ctx, 'GB car theory test · badoo.net', 80, 470, 16, COL.cyan, 'left', 600);
    } };
  }
  function bullets(head, lines, cap, dur) {
    return { cap: cap, dur: dur || Math.max(7, lines.length * 2.6), draw: function (ctx, t) {
      bg(ctx);
      text(ctx, head, 60, 64, 34, COL.text, 'left', 800);
      ctx.fillStyle = COL.accent; ctx.fillRect(60, 92, 80 * ease(t / 0.8), 4);
      var y = 150;
      lines.forEach(function (ln, i) {
        var a = ease((t - 0.6 - i * 1.6) / 0.7);
        if (a <= 0) return;
        ctx.globalAlpha = a;
        var key = ln[0], body = ln[1];
        rr(ctx, 60 + 20 * (1 - a), y - 26, 840, 64, 12, COL.panel);
        text(ctx, key, 84 + 20 * (1 - a), y + 6, 22, ln[2] || COL.cyan, 'left', 800);
        wrap(ctx, body, 300 + 20 * (1 - a), y + 6 - (body.length > 52 ? 12 : 0), 580, 19, COL.text, 25);
        ctx.globalAlpha = 1;
        y += 78;
      });
    } };
  }
  function signs(head, ids, cap) {
    return { cap: cap, dur: 4 + ids.length * 1.4, draw: function (ctx, t) {
      bg(ctx);
      text(ctx, head, 60, 60, 32, COL.text, 'left', 800);
      var cols = Math.min(ids.length, 4), size = 150, gap = 50, x0 = (W - (cols * size + (cols - 1) * gap)) / 2;
      ids.forEach(function (id, i) {
        var a = ease((t - 0.5 - i * 1.2) / 0.6);
        if (a <= 0) return;
        var img = signImg(id), r = Math.floor(i / cols), c = i % cols;
        var x = x0 + c * (size + gap), y = 120 + r * 210;
        ctx.globalAlpha = a;
        if (img && img.complete) ctx.drawImage(img, x + (1 - a) * 20, y, size, size);
        var s = TTSigns.byId[id];
        ctx.font = '600 15px Arial';
        wrapCentered(ctx, s ? s.name : id, x + size / 2, y + size + 22, size + 40, 15, COL.text);
        ctx.globalAlpha = 1;
      });
    } };
  }
  function wrapCentered(ctx, s, cx, y, maxW, size, color) {
    ctx.font = '600 ' + size + 'px Arial';
    var words = s.split(' '), line = '', yy = y;
    words.forEach(function (w) {
      var tt = line ? line + ' ' + w : w;
      if (ctx.measureText(tt).width > maxW && line) { text(ctx, line, cx, yy, size, color, 'center', 600); line = w; yy += size * 1.3; }
      else line = tt;
    });
    if (line) text(ctx, line, cx, yy, size, color, 'center', 600);
  }
  var imgs = {};
  function signImg(id) {
    if (imgs[id]) return imgs[id];
    var s = TTSigns.byId[id]; if (!s) return null;
    var im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.svg.replace('<svg ', '<svg width="300" height="300" '));
    imgs[id] = im;
    return im;
  }
  /* A first-person driving scene from scene.js with labels. */
  function drive(def, t0, t1, cap, labels) {
    var clip = null;
    return { cap: cap, dur: t1 - t0, draw: function (ctx, t) {
      if (!clip) clip = TTClips.make(def);
      ctx.save();
      ctx.scale(W / TTScene.W, H / TTScene.H);
      TTScene.render(ctx, clip, t0 + t, { highlight: (labels || []).filter(function (l) { return t0 + t >= l.from && t0 + t <= l.to; }).map(function (l) { return l.actor; }) });
      ctx.restore();
      (labels || []).forEach(function (l) {
        if (t0 + t < l.from || t0 + t > l.to) return;
        ctx.font = '700 20px Arial'; var w = ctx.measureText(l.text).width + 24;
        rr(ctx, 20, 20, w, 40, 10, 'rgba(0,0,0,0.72)');
        text(ctx, l.text, 32, 40, 20, COL.amber, 'left');
      });
    } };
  }
  function custom(dur, cap, fn) { return { cap: cap, dur: dur, draw: fn }; }

  /* ---- diagrams ---- */
  function stoppingBars(cap) {
    var rows = [[20, 6, 6], [30, 9, 14], [40, 12, 24], [50, 15, 38], [60, 18, 55], [70, 21, 75]];
    return custom(16, cap, function (ctx, t) {
      bg(ctx);
      text(ctx, 'Typical stopping distances (Rule 126)', 50, 46, 28, COL.text, 'left', 800);
      rr(ctx, 560, 30, 22, 22, 4, '#2563eb'); text(ctx, 'Thinking', 590, 41, 16, COL.text);
      rr(ctx, 690, 30, 22, 22, 4, '#dc2626'); text(ctx, 'Braking', 720, 41, 16, COL.text);
      var sc = 7.4;
      rows.forEach(function (r, i) {
        var y = 100 + i * 70, k = ease((t - 0.5 - i * 1.8) / 1.4);
        text(ctx, r[0] + ' mph', 50, y + 18, 20, COL.text, 'left', 700);
        var tw = r[1] * sc * ease(k * 2), bw = r[2] * sc * ease(k * 2 - 1);
        rr(ctx, 150, y, Math.max(1, tw), 36, 4, '#2563eb');
        if (bw > 1) rr(ctx, 150 + tw, y, bw, 36, 4, '#dc2626');
        if (k >= 1) text(ctx, (r[1] + r[2]) + ' m', 160 + tw + bw, y + 18, 20, COL.amber, 'left', 800);
        if (tw > 30) text(ctx, r[1] + ' m', 150 + tw / 2, y + 18, 14, '#fff', 'center', 700);
        if (bw > 40) text(ctx, r[2] + ' m', 150 + tw + bw / 2, y + 18, 14, '#fff', 'center', 700);
      });
    });
  }
  function twoSecond(cap) {
    return custom(12, cap, function (ctx, t) {
      bg(ctx);
      hRoad(ctx, 300, 120, { off: -t * 0 });
      var post = 560;
      ctx.fillStyle = '#ddd'; ctx.fillRect(post - 3, 200, 6, 40); ctx.fillStyle = COL.amber; ctx.beginPath(); ctx.arc(post, 196, 9, 0, 7); ctx.fill();
      var v = 120, lead = 150 + (t % 6) * v, follow = lead - 2 * v - (t > 6 ? 0 : 0);
      var leadX = 150 + (t % 6) * v * 0.9, folX = leadX - 216;
      car(ctx, leadX, 270, 0, '#ef4444');
      car(ctx, folX, 270, 0, '#3b82f6');
      var passLead = (post - 150) / (v * 0.9);
      var tt = t % 6;
      if (tt > passLead) {
        var el = Math.min(tt - passLead, 2);
        text(ctx, el.toFixed(1) + ' s', post, 140, 40, el >= 2 ? COL.green : COL.amber, 'center', 800);
      }
      text(ctx, '"Only a fool breaks the two-second rule"', W / 2, 470, 24, COL.text, 'center', 700);
      text(ctx, 'Wet: at least 4 s   ·   Ice: up to 10× the gap', W / 2, 505, 18, COL.muted, 'center', 600);
    });
  }
  function passing(kind, cap) {
    return custom(10, cap, function (ctx, t) {
      bg(ctx);
      hRoad(ctx, 300, 180);
      var k = ease(t / 9), x = -80 + k * (W + 160);
      var subjX = 420 + t * (kind === 'horse' ? 12 : 22), y = 250;
      if (kind === 'horse') horse(ctx, subjX, y, 0); else if (kind === 'walker') person(ctx, subjX, y + 10, COL.cyan, 10); else bike(ctx, subjX, y + 6, 0);
      var off = Math.sin(clamp((x - subjX + 260) / 520, 0, 1) * Math.PI);
      var carY = y + 4 + off * (kind === 'bike' ? 62 : 76);
      car(ctx, x, carY, 0, '#3b82f6');
      if (Math.abs(x - subjX) < 60) measure(ctx, subjX, y + 12, subjX, carY - 16, kind === 'bike' ? '≥ 1.5 m (up to 30 mph)' : kind === 'horse' ? '≥ 2 m, under 10 mph' : '≥ 2 m, slowly');
      text(ctx, kind === 'bike' ? 'Overtaking a cyclist' : kind === 'horse' ? 'Passing a horse rider' : 'Passing people walking in the road', 50, 50, 30, COL.text, 'left', 800);
      text(ctx, 'Rule 163' + (kind === 'horse' ? ' and Rule 215' : ''), 50, 88, 18, COL.muted, 'left', 600);
    });
  }
  function junctionH2(cap) {
    return custom(11, cap, function (ctx, t) {
      bg(ctx);
      ctx.fillStyle = COL.grass; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = COL.road; ctx.fillRect(0, 300, W, 120); ctx.fillRect(560, 0, 110, 300);
      ctx.fillStyle = '#8f9399'; ctx.fillRect(0, 286, 560, 14); ctx.fillRect(670, 286, 290, 14); ctx.fillRect(546, 0, 14, 300); ctx.fillRect(670, 0, 14, 300);
      ctx.fillStyle = COL.line; for (var x = 0; x < W; x += 60) ctx.fillRect(x, 358, 30, 4);
      // pedestrian waits then crosses the side road
      var pk = ease((t - 3.5) / 3.5), px = 530 + pk * 170;
      person(ctx, px, 262, COL.cyan, 11);
      // car approaches and stops, then turns left after the pedestrian has crossed
      var ck = t < 3 ? t / 3 : t < 7.2 ? 1 : 1 + (t - 7.2) / 3;
            var p;
      if (ck <= 1) p = [80 + 400 * ease(ck), 330, 0];
      else p = lerpPts([[480, 330], [550, 328], [580, 296], [588, 240], [588, 40]], ck - 1);
      car(ctx, p[0], p[1], p[2], '#3b82f6', { ind: 'left', t: t });
      text(ctx, 'Rule H2: give way to pedestrians crossing or waiting to cross', 40, 40, 24, COL.text, 'left', 800);
      text(ctx, 'the road you are turning into or out of', 40, 74, 24, COL.text, 'left', 800);
      if (t > 2.5 && t < 7.5) text(ctx, 'Wait', 470, 380, 22, COL.amber, 'center', 800);
    });
  }
  function roundabout(cap) {
    return custom(18, cap, function (ctx, t) {
      bg(ctx);
      var cx = 480, cy = 290;
      ctx.fillStyle = COL.grass; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = COL.road;
      ctx.fillRect(cx - 70, 0, 140, H); ctx.fillRect(0, cy - 70, W, 140);
      ctx.beginPath(); ctx.arc(cx, cy, 185, 0, 7); ctx.fill();
      ctx.fillStyle = COL.grass; ctx.beginPath(); ctx.arc(cx, cy, 80, 0, 7); ctx.fill();
      ctx.strokeStyle = COL.line; ctx.setLineDash([12, 12]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 132, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      // entry from bottom (we drive up), two lanes: left lane x=cx+20, right lane x=cx+52 (UK keep left: inbound on left side of road i.e. x>cx when heading up)
      var phase = Math.floor(t / 6), k = (t % 6) / 6;
      var names = ['First exit (left): signal left, left lane', 'Straight ahead: left lane, no signal on approach, signal left after the exit before yours', 'Turning right: signal right, right lane, then signal left after the exit before yours'];
      var col = ['#22c55e', '#3b82f6', '#ef4444'][phase % 3];
      var paths = [
        [[cx - 55, 540], [cx - 55, 430], [cx - 90, cy + 90], [cx - 160, cy + 40], [0, cy + 40]],
        [[cx - 55, 540], [cx - 55, 440], [cx - 110, cy + 110], [cx - 155, cy], [cx - 110, cy - 110], [cx - 40, cy - 165], [cx - 40, 0]],
        [[cx - 20, 540], [cx - 20, 450], [cx - 90, cy + 95], [cx - 105, cy], [cx - 70, cy - 90], [cx, cy - 110], [cx + 80, cy - 80], [cx + 110, cy - 30], [cx + 180, cy - 40], [W, cy - 40]]
      ];
      var pts = paths[phase % 3];
      ctx.strokeStyle = col; ctx.globalAlpha = 0.35; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.stroke(); ctx.globalAlpha = 1;
      var p = lerpPts(pts, ease(k));
      var ind = phase % 3 === 0 ? 'left' : phase % 3 === 2 ? (k < 0.6 ? 'right' : 'left') : (k > 0.55 ? 'left' : null);
      car(ctx, p[0], p[1], p[2], col, { ind: ind, t: t });
      rr(ctx, 20, 16, 920, 50, 10, 'rgba(0,0,0,0.65)');
      text(ctx, names[phase % 3], 36, 41, 20, COL.text, 'left', 700);
      text(ctx, 'Give way to traffic from the right (Rule 185)', 36, 510, 18, COL.amber, 'left', 700);
    });
  }
  function motorwayLanes(cap) {
    return custom(12, cap, function (ctx, t) {
      bg(ctx);
      ctx.fillStyle = COL.grass; ctx.fillRect(0, 0, W, H);
      var top = 150, lane = 70;
      ctx.fillStyle = '#5b5e66'; ctx.fillRect(0, top + lane * 3, W, 56);
      ctx.fillStyle = COL.road; ctx.fillRect(0, top, W, lane * 3);
      ctx.fillStyle = '#6f8f4f'; ctx.fillRect(0, top - 40, W, 40);
      for (var x = (t * 200) % 70 - 70; x < W; x += 70) {
        ctx.fillStyle = COL.line; ctx.fillRect(x, top + lane - 2, 30, 4); ctx.fillRect(x, top + lane * 2 - 2, 30, 4);
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x + 15, top + lane * 3, 4, 0, 7); ctx.fill();
        ctx.fillStyle = COL.amber; ctx.beginPath(); ctx.arc(x + 15, top, 4, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 15, top + lane, 3, 0, 7); ctx.arc(x + 15, top + lane * 2, 3, 0, 7); ctx.fill();
      }
      ctx.fillStyle = COL.line; ctx.fillRect(0, top + lane * 3 - 2, W, 4);
      // our car: lane 1, moves to lane 2 to overtake a lorry, then back to lane 1
      var ly = function (n) { return top + lane * (3 - n) + lane / 2; };
      var k = t / 12, yOur = ly(1);
      if (k > 0.2 && k < 0.35) yOur = ly(1) + (ly(2) - ly(1)) * ease((k - 0.2) / 0.15);
      else if (k >= 0.35 && k < 0.65) yOur = ly(2);
      else if (k >= 0.65 && k < 0.8) yOur = ly(2) + (ly(1) - ly(2)) * ease((k - 0.65) / 0.15);
      var lorryX = 140 + t * 55;
      car(ctx, lorryX, ly(1), Math.PI, '#9ca3af', { l: 120, w: 36 });
      car(ctx, 580, yOur, Math.PI, '#3b82f6', { ind: (k > 0.15 && k < 0.33) ? 'right' : (k > 0.6 && k < 0.78) ? 'left' : null, t: t });
      text(ctx, 'Keep left unless overtaking (Rule 264)', 30, 40, 26, COL.text, 'left', 800);
      text(ctx, 'Studs: red = left edge · white = lanes · amber = central reservation · green = slip roads', 30, 76, 16, COL.muted, 'left', 600);
      text(ctx, 'Hard shoulder', 20, top + lane * 3 + 28, 15, COL.text, 'left', 600);
      text(ctx, 'Lane 1', 880, ly(1), 15, COL.text, 'left', 600); text(ctx, 'Lane 2', 880, ly(2), 15, COL.text, 'left', 600); text(ctx, 'Lane 3', 880, ly(3), 15, COL.text, 'left', 600);
      text(ctx, '← direction of travel', 700, top - 20, 14, COL.text, 'left', 600);
    });
  }
  function goLeft(cap) {
    return custom(14, cap, function (ctx, t) {
      bg(ctx);
      ctx.fillStyle = COL.grass; ctx.fillRect(0, 0, W, H);
      var top = 120, lane = 70;
      ctx.fillStyle = COL.road; ctx.fillRect(0, top, W, lane * 3);
      ctx.fillStyle = '#5b5e66'; ctx.fillRect(0, top + lane * 3, W, 60);
      ctx.fillStyle = '#9ca3af'; ctx.fillRect(0, top + lane * 3 + 70, W, 6);
      ctx.fillStyle = COL.line; for (var x = 0; x < W; x += 70) { ctx.fillRect(x, top + lane - 2, 30, 4); ctx.fillRect(x, top + lane * 2 - 2, 30, 4); } ctx.fillRect(0, top + lane * 3 - 2, W, 4);
      var k = t / 14;
      var x0 = 840 - ease(k / 0.45) * 520;
      var y0 = top + lane * 1.5 + ease((k - 0.1) / 0.35) * (lane * 1.5 + 30);
      car(ctx, x0, y0, Math.PI, '#3b82f6', { hazard: k > 0.3, t: t, ind: k < 0.3 ? 'left' : null });
      if (k > 0.5) {
        var pk = ease((k - 0.5) / 0.25);
        person(ctx, x0 + 10 - pk * 30, y0 + 20 + pk * 70, COL.cyan, 10);
      }
      text(ctx, '"Go left" (Rule 277)', 30, 40, 28, COL.text, 'left', 800);
      var steps = ['1  Move left, onto the hard shoulder or into an emergency area', '2  Hazard lights on. Get out by the left-hand doors', '3  Wait behind the barrier and call for help', '✕  Never put a warning triangle on a motorway'];
      steps.forEach(function (s, i) { if (t > 2 + i * 2.6) text(ctx, s, 30, 410 + i * 30, 18, i === 3 ? COL.red : COL.text, 'left', 700); });
    });
  }
  function triangle(cap) {
    return custom(10, cap, function (ctx, t) {
      bg(ctx);
      hRoad(ctx, 300, 140);
      car(ctx, 740, 265, 0, '#3b82f6', { hazard: true, t: t });
      var k = ease((t - 1) / 4), tx = 740 - k * 470;
      person(ctx, tx, 205, COL.cyan, 10);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.moveTo(tx, 250); ctx.lineTo(tx + 16, 280); ctx.lineTo(tx - 16, 280); ctx.closePath(); ctx.fill();
      ctx.fillStyle = COL.road; ctx.beginPath(); ctx.moveTo(tx, 260); ctx.lineTo(tx + 9, 275); ctx.lineTo(tx - 9, 275); ctx.closePath(); ctx.fill();
      if (k > 0.95) measure(ctx, 270, 330, 740, 330, 'at least 45 m');
      text(ctx, 'Warning triangle on a normal road (Rule 276)', 30, 50, 26, COL.text, 'left', 800);
      text(ctx, 'Never on a motorway', 30, 86, 20, COL.red, 'left', 700);
    });
  }
  function msm(cap) {
    return custom(12, cap, function (ctx, t) {
      bg(ctx);
      hRoad(ctx, 300, 170, { off: 0 });
      var cx = 420, cy = 240;
      // mirror zones
      ctx.fillStyle = 'rgba(34,211,238,0.18)';
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - 18); ctx.lineTo(cx - 330, cy - 120); ctx.lineTo(cx - 330, cy - 40); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 10, cy + 18); ctx.lineTo(cx - 330, cy + 60); ctx.lineTo(cx - 330, cy + 110); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 20, cy); ctx.lineTo(cx - 420, cy - 30); ctx.lineTo(cx - 420, cy + 30); ctx.closePath(); ctx.fill();
      // blind spots
      var pulse = 0.25 + 0.2 * Math.sin(t * 4);
      ctx.fillStyle = 'rgba(248,113,113,' + pulse + ')';
      ctx.beginPath(); ctx.ellipse(cx - 70, cy - 52, 55, 22, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx - 70, cy + 52, 55, 22, 0, 0, 7); ctx.fill();
      car(ctx, cx, cy, 0, '#3b82f6', { ind: t > 6 ? 'right' : null, t: t });
      if (t > 3) bike(ctx, cx - 75 + (t - 3) * 40, cy + 52, 0);
      text(ctx, 'Mirrors – Signal – Manoeuvre (Rule 161)', 30, 50, 28, COL.text, 'left', 800);
      text(ctx, 'Blue: what your mirrors show. Red: blind spots. Look round before you move off (Rule 159).', 30, 88, 17, COL.muted, 'left', 600);
      var steps = ['Mirrors', 'Signal', 'Manoeuvre'];
      steps.forEach(function (s, i) { var on = t > 2 + i * 3; rr(ctx, 560 + i * 130, 440, 120, 50, 10, on ? COL.accent : COL.panel); text(ctx, s, 620 + i * 130, 465, 18, COL.text, 'center', 800); });
    });
  }
  function skid(cap) {
    return custom(10, cap, function (ctx, t) {
      bg(ctx);
      ctx.fillStyle = '#9fb7c9'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c9dbe7'; for (var i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, (i * 53) % H, 60, 3);
      var k = t / 10;
      var yaw = k < 0.3 ? ease(k / 0.3) * 0.5 : 0.5 * (1 - ease((k - 0.3) / 0.4));
      car(ctx, 480, 300, -Math.PI / 2 + yaw, '#3b82f6', { l: 110, w: 54 });
      if (k > 0.25 && k < 0.75) arrow(ctx, 470, 200, 560, 200, COL.green, 6);
      text(ctx, 'Rear skids to the right? Steer smoothly to the right (Rule 119)', 30, 50, 24, '#0b0b12', 'left', 800);
      text(ctx, 'First remove the cause: release the brake or ease off the accelerator.', 30, 86, 18, '#1f2937', 'left', 600);
    });
  }
  function limitsChart(cap) {
    return custom(10, cap, function (ctx, t) {
      bg(ctx);
      text(ctx, 'Drink-drive limits (Rule 95)', 50, 50, 30, COL.text, 'left', 800);
      var rows = [['Breath (µg per 100 ml)', 35, 22, 40], ['Blood (mg per 100 ml)', 80, 50, 90], ['Urine (mg per 100 ml)', 107, 67, 120]];
      rows.forEach(function (r, i) {
        var y = 130 + i * 120, k = ease((t - 0.5 - i * 1.5) / 1.2);
        text(ctx, r[0], 50, y, 20, COL.muted, 'left', 700);
        var sc = 620 / r[3];
        rr(ctx, 50, y + 20, Math.max(1, r[1] * sc * k), 30, 6, COL.accent); text(ctx, 'England & Wales ' + r[1], 60 + r[1] * sc * k, y + 35, 16, COL.text, 'left', 700);
        rr(ctx, 50, y + 56, Math.max(1, r[2] * sc * k), 30, 6, COL.cyan); text(ctx, 'Scotland ' + r[2], 60 + r[2] * sc * k, y + 71, 16, COL.text, 'left', 700);
      });
      text(ctx, 'Safest: none at all. Alcohol can still be in your body the next morning.', 50, 500, 18, COL.amber, 'left', 700);
    });
  }
  function caravan(cap) {
    return custom(12, cap, function (ctx, t) {
      bg(ctx);
      hRoad(ctx, 300, 140, { off: t * 120 });
      var sn = t > 4 && t < 9 ? Math.sin((t - 4) * 5) * 0.18 * (1 - (t - 4) / 5) : 0;
      ctx.save(); ctx.translate(520, 270);
      car(ctx, 60, 0, 0, '#3b82f6');
      ctx.save(); ctx.translate(26, 0); ctx.rotate(sn);
      ctx.fillStyle = '#ccc'; ctx.fillRect(-30, -3, 30, 6);
      rr(ctx, -140, -26, 110, 52, 8, '#f1f5f9');
      ctx.fillStyle = '#334155'; ctx.fillRect(-90, -26, 10, 52);
      ctx.restore(); ctx.restore();
      text(ctx, 'Snaking? Ease off the accelerator gently', 30, 50, 28, COL.text, 'left', 800);
      text(ctx, 'Don\'t brake hard or steer sharply. Heavy items low and over the axle.', 30, 88, 18, COL.muted, 'left', 600);
      text(ctx, 'Towing limits: 50 mph single carriageway · 60 mph dual carriageway and motorway', 30, 490, 18, COL.amber, 'left', 700);
    });
  }
  function cpr(cap) {
    return custom(12, cap, function (ctx, t) {
      bg(ctx);
      var letters = [['D', 'Danger'], ['R', 'Response'], ['A', 'Airway'], ['B', 'Breathing'], ['C', 'Circulation']];
      letters.forEach(function (l, i) {
        var a = ease((t - 0.4 - i * 0.8) / 0.5);
        ctx.globalAlpha = a;
        rr(ctx, 60 + i * 170, 90, 150, 150, 18, i === 4 ? COL.red : COL.panel);
        text(ctx, l[0], 135 + i * 170, 150, 64, COL.text, 'center', 800);
        text(ctx, l[1], 135 + i * 170, 210, 18, COL.text, 'center', 700);
        ctx.globalAlpha = 1;
      });
      if (t > 5) {
        var beat = (t * 2) % 1, s = 1 - 0.18 * Math.max(0, Math.sin(beat * Math.PI));
        ctx.save(); ctx.translate(480, 370); ctx.scale(s, s);
        ctx.fillStyle = COL.red; ctx.beginPath(); ctx.arc(-30, -10, 40, 0, 7); ctx.arc(30, -10, 40, 0, 7); ctx.moveTo(-68, 4); ctx.lineTo(0, 80); ctx.lineTo(68, 4); ctx.fill();
        ctx.restore();
        text(ctx, 'Adults: press about 5–6 cm, about twice a second (Annex 7)', 480, 490, 22, COL.text, 'center', 700);
      }
    });
  }
  function timeline(cap) {
    var marks = [[0.05, 'Age 17', 'Provisional licence and theory test'], [0.3, 'Theory pass', 'Certificate lasts 2 years'], [0.55, 'Pass practical', 'New-driver period: 6 points in 2 years = licence revoked'], [0.8, 'Any driver', '12 points in 3 years = disqualification']];
    return custom(12, cap, function (ctx, t) {
      bg(ctx);
      text(ctx, 'Licences and points', 50, 50, 30, COL.text, 'left', 800);
      var k = ease(t / 3);
      ctx.fillStyle = COL.muted; ctx.fillRect(60, 270, 840 * k, 4);
      marks.forEach(function (m, i) {
        var a = ease((t - 1 - i * 2) / 0.8); if (a <= 0) return;
        var x = 60 + 840 * m[0];
        ctx.globalAlpha = a;
        ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.arc(x, 272, 12, 0, 7); ctx.fill();
        text(ctx, m[1], x, i % 2 ? 330 : 214, 20, COL.cyan, 'left', 800);
        wrap(ctx, m[2], x, i % 2 ? 362 : 160, 200, 16, COL.text, 21);
        ctx.globalAlpha = 1;
      });
      text(ctx, 'Car MOT: by 3 years from first registration, then every year (Annex 3)', 50, 470, 18, COL.amber, 'left', 700);
      text(ctx, 'Insurance: third party is the legal minimum', 50, 502, 18, COL.amber, 'left', 700);
    });
  }
  function shapes(cap) {
    return custom(12, cap, function (ctx, t) {
      bg(ctx);
      text(ctx, 'Sign shapes tell you the type of message', 50, 50, 28, COL.text, 'left', 800);
      var groups = [['w-cross', 'Triangle: warning'], ['o-30', 'Red circle: order (mostly "must not")'], ['m-ahead', 'Blue circle: positive order (must)'], ['i-parking', 'Rectangle: information'], ['o-stop', 'Octagon: STOP'], ['o-giveway', 'Inverted triangle: GIVE WAY']];
      groups.forEach(function (g, i) {
        var a = ease((t - 0.5 - i * 1.3) / 0.6); if (a <= 0) return;
        var c = i % 3, r = Math.floor(i / 3), x = 70 + c * 300, y = 100 + r * 210;
        ctx.globalAlpha = a;
        var im = signImg(g[0]); if (im && im.complete) ctx.drawImage(im, x, y, 130, 130);
        wrap(ctx, g[1], x + 140, y + 55, 140, 16, COL.text, 21, 700);
        ctx.globalAlpha = 1;
      });
    });
  }

  /* ---- small driving scenes used in lessons ---- */
  var D = {
    town: { road: 'urban', dur: 24, seed: 301, camX: [[0, -0.7]], speed: [[0, 10], [9, 10], [11, 3], [14, 3], [16, 9], [24, 10]],
      build: function (h) {
        var zc = h.z(11) + 16;
        this.scenery = { parked: [['left', -10, zc - 4, 0.15], ['left', zc + 4, 800, 0.15], ['right', 30, 800, 0.4]], trees: true };
        return [
          { id: 'kid', type: 'child', top: '#f59e0b', facing: 'right', keys: [[0, -5, zc], [8, -5, zc], [9, -3.6, zc], [12, 1, zc], [14, 5, zc]] },
          { id: 'van', type: 'van', color: '#eeeeee', w: 2, h: 2.3, facing: 'toward', keys: [[0, 1.75, h.z(0) + 220], [24, 1.75, h.z(0) - 20]] }
        ];
      } },
    rural: { road: 'rural', dur: 22, seed: 311, speed: [[0, 18], [8, 18], [11, 4.2], [22, 4.2]],
      build: function (h) {
        return [{ id: 'horse', type: 'horse', facing: 'away', keys: [[0, -2, h.z(11) + 12 - 11 * 3], [22, -2, h.z(11) + 12 + 11 * 3]] },
          { id: 'onc', type: 'car', color: '#c62828', facing: 'toward', keys: [[0, 1.75, h.z(14) + 300], [22, 1.75, h.z(14) - 100]] }];
      } },
    motorway: { road: 'motorway', dur: 20, seed: 321, speed: [[0, 30], [20, 29]],
      build: function (h) {
        this.scenery = { extra: [{ type: 'gantry', z: h.z(3) + 140, panels: [{ x: -8.75, id: 's-redx' }, { x: -5.25, id: 's-50ring' }, { x: -1.75, id: 's-50ring' }] }] };
        return [{ id: 'a', type: 'car', color: '#eeeeee', facing: 'away', keys: [[0, -5.25, h.z(0) + 60], [20, -5.25, h.z(20) + 70]] }];
      } },
    queue: { road: 'dual', dur: 18, seed: 331, speed: [[0, 27], [6, 27], [10, 8], [18, 6]],
      build: function (h) {
        return [{ id: 'a', type: 'car', color: '#ef4444', facing: 'away', keys: [[0, -5.25, h.z(0) + 70], [5, -5.25, h.z(5) + 70], [10, -5.25, h.z(10) + 26], [18, -5.25, h.z(18) + 22]], state: [[5, { brake: true }]] },
          { id: 'b', type: 'lorry', color: '#64748b', w: 2.5, h: 3.6, facing: 'away', keys: [[0, -1.75, h.z(0) + 120], [5, -1.75, h.z(5) + 120], [10, -1.75, h.z(10) + 60], [18, -1.75, h.z(18) + 50]], state: [[5.3, { brake: true }]] }];
      } }
  };

  var LESSONS = {
    alertness: [
      title('Alertness', 'Know what is around you before you change speed or direction. Mirrors, signals, distractions and tiredness.', 'Alertness. Before you change speed or direction, know what is around you.', '👀'),
      msm('Use mirrors, signal, manoeuvre. Check all mirrors, then look round for the blind spots your mirrors cannot show.'),
      drive(D.town, 4, 14, 'Scan near, middle and far. A child near parked cars is a clue. Slow down early.', [{ actor: 'kid', from: 7, to: 13, text: 'Child at the kerb: slow down' }]),
      bullets('Distractions and fatigue', [['Phones', 'MUST NOT use a hand-held phone while driving, even when stopped in traffic (Rule 149)'], ['Sat nav', 'Set it before you start (Rule 150)'], ['Breaks', 'At least 15 minutes every 2 hours is recommended (Rule 91)'], ['Sleepy?', 'Stop somewhere safe, never on the hard shoulder']], 'Hand-held phones are banned while driving. Set your sat nav before you go. Take a break of at least fifteen minutes every two hours, and stop somewhere safe if you feel sleepy.')
    ],
    attitude: [
      title('Attitude', 'The hierarchy of road users, patience, gaps and priority.', 'Attitude. Since 2022 the hierarchy of road users puts the most responsibility on those who can do the most harm.', '🤝'),
      junctionH2('Rule H2. When you turn into a side road, give way to pedestrians crossing or waiting to cross it.'),
      twoSecond('Keep at least a two-second gap. When the car ahead passes a fixed point, count two seconds. Double it in the wet.'),
      bullets('Courtesy', [['Overtaken?', 'Keep steady or slow down. Never speed up (Rule 168)'], ['Buses', 'Give way to buses pulling out when safe (Rule 223)'], ['Horn', 'Not between 11.30 pm and 7 am in built-up areas (Rule 112)'], ['Headlights', 'Flash only to show you are there (Rule 110)']], 'If someone overtakes, don\'t speed up. Give way to buses pulling out. Don\'t use the horn at night in built-up areas, and only flash headlights to show you are there.')
    ],
    'safety-vehicle': [
      title('Safety and your vehicle', 'Checks, tyres, brakes, seat belts and the environment.', 'Safety and your vehicle. Check your car before you drive.', '🔧'),
      bullets('Before you drive: POWDER', [['P', 'Petrol (fuel)'], ['O', 'Oil level'], ['W', 'Water: coolant and screen wash'], ['D', 'Damage: lights, glass, body'], ['E', 'Electrics: lights, indicators, horn'], ['R', 'Rubber: tyres (1.6 mm minimum) and wipers']], 'A simple check is POWDER: petrol, oil, water, damage, electrics and rubber. Car tyres need at least one point six millimetres of tread across the central three quarters.', 18),
      bullets('Brakes and control', [['ABS', 'Stops wheels locking so you can steer; it may not shorten stopping (Rule 120)'], ['Water', 'Test brakes after a flood or ford (Rule 121)'], ['Coasting', 'Reduces control (Rule 122)'], ['Children', 'Child restraint up to 135 cm or age 12 (Rule 99)']], 'ABS lets you steer while braking hard. Test brakes after deep water. Don\'t coast. Children up to one hundred and thirty five centimetres or twelve years old must use a child restraint.')
    ],
    'safety-margins': [
      title('Safety margins', 'Stopping distances, gaps and bad weather.', 'Safety margins. Learn the stopping distances: they come up again and again.', '📏'),
      stoppingBars('Stopping distance is thinking distance plus braking distance. Twelve metres at twenty miles an hour, twenty three at thirty, thirty six at forty, fifty three at fifty, seventy three at sixty and ninety six at seventy.'),
      skid('In a skid, remove the cause. Release the brake or ease off the accelerator, and steer smoothly in the same direction as the skid.'),
      bullets('Weather', [['Wet', 'At least double the gap. Light steering = aquaplaning: ease off (Rule 227)'], ['Ice', 'Stopping up to 10× longer. Highest gear, gentle controls (Rule 230)'], ['Fog', 'Headlights under 100 m visibility; fog lights off when it clears (Rules 114, 226)'], ['Tunnels', '2 s gap; stopped: at least 5 m (Rule 126)']], 'In the wet, double your gap. On ice, stopping can take ten times longer. In fog under one hundred metres, use headlights, and turn fog lights off when it clears.')
    ],
    'hazard-awareness': [
      title('Hazard awareness', 'Spot developing hazards early, and know what impairs you.', 'Hazard awareness. The earlier you spot a hazard, the more time you have.', '⚠️'),
      drive(D.queue, 2, 14, 'Brake lights far ahead are the first clue a queue is forming. Respond early and gently.', [{ actor: 'a', from: 5, to: 11, text: 'Brake lights: a queue is forming' }]),
      drive(D.town, 5, 15, 'Parked cars, a ball, a school or an ice-cream van all mean children may step out.', [{ actor: 'kid', from: 7, to: 13, text: 'Developing hazard' }]),
      limitsChart('The limit in England and Wales is thirty five micrograms in a hundred millilitres of breath. In Scotland it is twenty two. The safest amount is none.')
    ],
    vulnerable: [
      title('Vulnerable road users', 'Pedestrians, cyclists, motorcyclists, horse riders and animals.', 'Vulnerable road users. You carry more responsibility for their safety.', '🚸'),
      passing('bike', 'When you overtake a cyclist at up to thirty miles an hour, leave at least one and a half metres. Give more room at higher speeds.'),
      passing('horse', 'Pass horse riders at under ten miles an hour, and leave at least two metres.'),
      drive(D.rural, 3, 16, 'On country roads, expect horse riders round bends. Slow right down and wait until you can pass wide.', [{ actor: 'horse', from: 6, to: 16, text: 'Horse rider: max 10 mph, 2 m' }]),
      bullets('Remember', [['Junctions', 'Look for motorcyclists before you emerge (Rule 211)'], ['Roundabouts', 'Give priority to cyclists on the roundabout (Rule 186)'], ['White cane, red band', 'The person is deafblind (Rule 207)'], ['School patrol', 'MUST stop for "Stop for children" (Rule 210)']], 'Look for motorcyclists at junctions. Give priority to cyclists on roundabouts. A white cane with a red band means deafblind. You must stop for a school crossing patrol.')
    ],
    'other-vehicles': [
      title('Other types of vehicle', 'Lorries, buses, trams, slow vehicles and emergency vehicles.', 'Other types of vehicle. Large vehicles need more room and have big blind spots.', '🚌'),
      bullets('Large vehicles', [['Turning', 'Long vehicles may swing out before turning: don\'t pass on the inside (Rule 221)'], ['Mirrors', 'Can\'t see the driver\'s mirrors? They can\'t see you'], ['Following', 'Drop back to see past (Rule 222)'], ['Wind', 'Expect buffeting when overtaking']], 'Long vehicles may swing out to turn. If you can\'t see the driver\'s mirrors, they can\'t see you. Drop back to see past them.'),
      bullets('Lights on vehicles', [['Blue', 'Police, fire, ambulance and other emergency services'], ['Green', 'Doctor on call'], ['Amber', 'Slow vehicles, breakdown trucks, traffic officers (Rule 225)']], 'Blue lights are emergency services. Green lights can be a doctor on call. Amber beacons mark slow vehicles, breakdown trucks and traffic officers.')
    ],
    handling: [
      title('Vehicle handling', 'Control in different conditions and on different roads.', 'Vehicle handling. Match your driving to the road and the weather.', '🛞'),
      skid('Harsh braking, steering or acceleration cause skids. In a rear-wheel skid, steer into it.'),
      bullets('Roads and conditions', [['Ford', 'Low gear, engine speed up, then test brakes'], ['Downhill', 'Lower gear for engine braking'], ['Humps', 'Keep speed down, don\'t overtake (Rule 153)'], ['Single track', 'Passing place on your left, or wait opposite one on your right (Rule 155)'], ['Hazard lights', 'Only moving on motorways or unrestricted dual carriageways (Rule 116)']], 'Go through fords slowly in a low gear, then test your brakes. Use a lower gear downhill. Keep speed down over humps. Only use hazard lights while moving on a motorway or unrestricted dual carriageway, to warn of a hazard ahead.', 15)
    ],
    motorway: [
      title('Motorway rules', 'Joining, lanes, signals and breakdowns.', 'Motorway rules. Keep left unless overtaking, and obey the overhead signals.', '🛣️'),
      motorwayLanes('Keep to the left lane unless you are overtaking, then move back. Red studs mark the left edge, amber the central reservation, and green the slip roads.'),
      drive(D.motorway, 0, 12, 'A red X closes a lane: you must not drive in it. A speed in a red ring is a legal limit.', [{ actor: 'a', from: 0, to: 12, text: 'Red X = lane closed. 50 in red ring = legal limit' }]),
      goLeft('If you break down, go left. Get onto the hard shoulder or into an emergency area, leave by the left-hand doors, and wait behind the barrier. Never use a warning triangle on a motorway.')
    ],
    rules: [
      title('Rules of the road', 'Speed limits, junctions, roundabouts, crossings and parking.', 'Rules of the road. Speed limits, junctions, roundabouts and parking.', '📘'),
      bullets('National speed limits for cars', [['Built-up', '30 mph (20 mph in Wales)'], ['Single carriageway', '60 mph'], ['Dual carriageway', '70 mph'], ['Motorway', '70 mph'], ['Towing', '50 single · 60 dual and motorway']], 'For cars: thirty in built-up areas, or twenty in Wales; sixty on single carriageways; seventy on dual carriageways and motorways. Towing: fifty and sixty.', 15),
      roundabout('At roundabouts give way to traffic from the right. For the first exit, signal left and use the left lane. Going ahead, use the left lane and signal left after the exit before yours. Turning right, signal right, use the right lane, and signal left after the exit before yours.'),
      bullets('Junctions and parking', [['Yellow box', 'Only enter if your exit is clear (Rule 174)'], ['Amber light', 'Stop unless you\'ve crossed the line or can\'t stop safely (Rule 175)'], ['Junction', 'Don\'t park within 10 m (Rule 243)'], ['Night', 'Don\'t park against the traffic flow (Rule 248)']], 'Only enter a yellow box if your exit is clear. Stop on amber unless it is unsafe. Don\'t park within ten metres of a junction, or against the traffic at night.')
    ],
    signs: [
      title('Road and traffic signs', 'Shapes, colours and the main signs and markings.', 'Road and traffic signs. The shape tells you the type of message.', '🚦'),
      shapes('Triangles warn. Red circles mostly tell you what you must not do. Blue circles tell you what you must do. Rectangles inform. Stop is the only octagon, and give way the only upside-down triangle.'),
      signs('Warning signs', ['w-cross', 'w-rbt', 'w-children', 'w-gate'], 'Warning signs: crossroads, roundabout, children going to or from school, and a level crossing with a barrier.'),
      signs('Orders', ['o-noentry', 'o-nsl', 'o-noright', 'o-nostop'], 'Orders: no entry, national speed limit, no right turn, and no stopping.'),
      signs('Motorway signals', ['s-redx', 's-50ring', 's-amber', 'i-countdown'], 'Motorway signals: a red X closes a lane, a red ring sets a legal limit, flashing amber warns of a hazard, and countdown markers show the distance to the exit.')
    ],
    documents: [
      title('Essential documents', 'Licences, insurance, tax, MOT and penalty points.', 'Essential documents. Licences, insurance, tax, MOT and penalty points.', '📄'),
      timeline('At seventeen you can get a provisional licence. Your theory pass lasts two years. As a new driver, six points within two years means losing your licence.'),
      bullets('Your vehicle', [['Insurance', 'Third party is the legal minimum'], ['Tax', 'Tax it, or make a SORN if kept off the road'], ['V5C', 'Log book: tell DVLA when you buy, sell or move'], ['Supervisor', 'Over 21, held a full licence for 3 years']], 'Third party insurance is the minimum. Tax your car or declare it off the road. Tell DVLA about changes. A supervisor must be over twenty one and have held a full licence for three years.')
    ],
    incidents: [
      title('Incidents, accidents and emergencies', 'Breakdowns, what to do at a crash, and first aid.', 'Incidents, accidents and emergencies.', '🚑'),
      triangle('On a normal road, put a warning triangle at least forty five metres behind your car. Never use one on a motorway.'),
      bullets('At an incident (Rule 283)', [['Warn', 'Hazard lights; make the scene safe'], ['Call', '999 or 112 with location and casualties'], ['Don\'t move', 'Injured people, unless in immediate danger'], ['Helmets', 'Leave a motorcyclist\'s helmet on unless essential']], 'At an incident, warn other traffic, call nine nine nine, don\'t move injured people unless they are in danger, and don\'t remove a motorcyclist\'s helmet unless essential.'),
      cpr('Remember D R A B C: danger, response, airway, breathing, circulation. If they are not breathing, start CPR. For an adult, press five to six centimetres, about twice a second. Cool burns for at least twenty minutes.')
    ],
    loading: [
      title('Vehicle loading', 'Loads, passengers, pets and towing.', 'Vehicle loading. Don\'t overload, and secure everything.', '📦'),
      bullets('Loads (Rule 98)', [['Don\'t overload', 'It affects braking, steering and stability'], ['Adjust', 'Tyre pressures and headlight aim'], ['Roof box', 'Less stable in wind, more fuel; remove when not needed'], ['Pets', 'Suitably restrained (Rule 57)']], 'Don\'t overload. Adjust tyre pressures and headlights for heavy loads. Roof boxes make the car less stable and use more fuel. Restrain pets.'),
      caravan('If a caravan or trailer starts to snake, ease off the accelerator gently. Don\'t brake hard or steer sharply.')
    ]
  };

  /* ---------- player ---------- */
  function Player(host, topicId) {
    var slides = LESSONS[topicId] || [];
    var self = this;
    this.slides = slides; this.i = 0; this.t = 0; this.playing = false; this.narrate = false;
    host.innerHTML =
      '<div class="anim">' +
      '<canvas width="960" height="540" role="img" aria-label="Animated lesson. The caption below describes each scene."></canvas>' +
      '<p class="anim-cap" aria-live="polite"></p>' +
      '<div class="anim-bar">' +
      '<button type="button" data-a="prev" aria-label="Previous scene">◀</button>' +
      '<button type="button" data-a="play" class="anim-play" aria-label="Play">▶ Play</button>' +
      '<button type="button" data-a="next" aria-label="Next scene">▶▶</button>' +
      '<span class="anim-dots"></span>' +
      '<label class="anim-narr"><input type="checkbox"> Read aloud</label>' +
      '</div></div>';
    this.canvas = host.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.cap = host.querySelector('.anim-cap');
    this.playBtn = host.querySelector('.anim-play');
    this.dots = host.querySelector('.anim-dots');
    var narrBox = host.querySelector('.anim-narr input');
    if (!('speechSynthesis' in window)) host.querySelector('.anim-narr').hidden = true;
    narrBox.addEventListener('change', function () { self.narrate = narrBox.checked; if (!self.narrate) stopSpeech(); else if (self.playing) self.speak(); });
    host.querySelector('.anim-bar').addEventListener('click', function (e) {
      var a = e.target.closest('button'); if (!a) return;
      var act = a.getAttribute('data-a');
      if (act === 'play') self.toggle();
      if (act === 'prev') self.go(self.i - 1);
      if (act === 'next') self.go(self.i + 1);
    });
    this.canvas.addEventListener('click', function () { self.toggle(); });
    this.go(0, true);
    this.alive = true;
    this.last = 0;
    requestAnimationFrame(function loop(ts) {
      if (!self.alive) return;
      if (!document.body.contains(self.canvas)) { self.destroy(); return; }
      var dt = self.last ? Math.min(0.1, (ts - self.last) / 1000) : 0; self.last = ts;
      if (self.playing) {
        self.t += dt;
        var s = self.slides[self.i];
        if (self.t >= s.dur && !self.speaking) {
          if (self.i < self.slides.length - 1) self.go(self.i + 1);
          else { self.playing = false; self.t = s.dur; self.updateBtn(); }
        }
      }
      self.draw();
      requestAnimationFrame(loop);
    });
  }
  Player.prototype.draw = function () {
    var s = this.slides[this.i]; if (!s) return;
    try { s.draw(this.ctx, Math.min(this.t, s.dur)); } catch (e) { /* keep the player alive */ }
    // progress bar
    this.ctx.fillStyle = 'rgba(255,255,255,0.15)'; this.ctx.fillRect(0, H - 4, W, 4);
    this.ctx.fillStyle = COL.accent; this.ctx.fillRect(0, H - 4, W * Math.min(1, this.t / s.dur), 4);
  };
  Player.prototype.go = function (i, quiet) {
    if (i < 0 || i >= this.slides.length) return;
    this.i = i; this.t = 0;
    this.cap.textContent = this.slides[i].cap;
    this.dots.textContent = 'Scene ' + (i + 1) + ' of ' + this.slides.length;
    stopSpeech();
    this.speaking = false;
    if (this.playing && this.narrate && !quiet) this.speak();
  };
  Player.prototype.speak = function () {
    var self = this;
    try {
      stopSpeech();
      var u = new SpeechSynthesisUtterance(this.slides[this.i].cap);
      u.lang = 'en-GB'; u.rate = 1;
      this.speaking = true;
      u.onend = u.onerror = function () { self.speaking = false; };
      window.speechSynthesis.speak(u);
    } catch (e) { this.speaking = false; }
  };
  Player.prototype.toggle = function () {
    this.playing = !this.playing;
    if (this.playing && this.t >= this.slides[this.i].dur && this.i === this.slides.length - 1) this.go(0);
    if (this.playing && this.narrate) this.speak();
    if (!this.playing) { stopSpeech(); this.speaking = false; }
    this.updateBtn();
  };
  Player.prototype.updateBtn = function () {
    this.playBtn.textContent = this.playing ? '❚❚ Pause' : '▶ Play';
    this.playBtn.setAttribute('aria-label', this.playing ? 'Pause' : 'Play');
  };
  Player.prototype.destroy = function () { this.alive = false; stopSpeech(); };
  function stopSpeech() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }

  window.TTAnim = { Player: Player, has: function (id) { return !!LESSONS[id]; }, count: function (id) { return (LESSONS[id] || []).length; }, LESSONS: LESSONS };
})();
