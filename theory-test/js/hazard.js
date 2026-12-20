/* Hazard perception simulator.
   Real test (gov.uk, checked Dec 2026): 14 clips, 15 developing hazards
   (one clip has two), up to 5 points per hazard, pass mark 44 of 75, and a
   clip scores 0 if you click continuously or in a pattern. You get one
   attempt per clip and cannot review during the test.

   DVSA does not publish its exact scoring windows or its pattern-detection
   rules. Here each window is split into five equal bands (5,4,3,2,1), and a
   clip is zeroed by the approximate rules in cheatCheck(). */
(function () {
  'use strict';
  var W = 960, H = 540;

  function score(hz, clicks) {
    var band = (hz.end - hz.start) / 5;
    for (var i = 0; i < clicks.length; i++) {
      var c = clicks[i];
      if (c >= hz.start && c <= hz.end) return { pts: 5 - Math.min(4, Math.floor((c - hz.start) / band)), at: c };
    }
    return { pts: 0, at: null };
  }

  /* Returns a reason string if the clicking looks continuous or patterned. */
  function cheatCheck(clicks, nHaz) {
    var c = clicks.slice().sort(function (a, b) { return a - b; });
    for (var i = 0; i + 3 < c.length; i++) if (c[i + 3] - c[i] <= 1.0) return 'You clicked 4 or more times within 1 second.';
    if (c.length >= 6) {
      for (var j = 0; j + 5 < c.length; j++) {
        var gaps = []; for (var k = j; k < j + 5; k++) gaps.push(c[k + 1] - c[k]);
        var m = gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length;
        var sd = Math.sqrt(gaps.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / gaps.length);
        if (m < 4 && sd / m < 0.2) return 'Your clicks came at a regular rhythm (6 or more evenly spaced clicks).';
      }
    }
    if (c.length > 6 + nHaz * 4) return 'You clicked ' + c.length + ' times in one clip, which looks like continuous clicking.';
    return null;
  }

  function scoreClip(def, clicks) {
    var cheat = cheatCheck(clicks, def.hazards.length);
    var per = def.hazards.map(function (hz) { var s = score(hz, clicks); return { pts: cheat ? 0 : s.pts, at: s.at, hz: hz }; });
    return { id: def.id, clicks: clicks.slice(), cheat: cheat, per: per, total: per.reduce(function (a, p) { return a + p.pts; }, 0) };
  }

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* A clip player that records clicks. opts.review shows scoring windows. */
  function ClipPlayer(host, def, opts) {
    opts = opts || {};
    var self = this;
    this.def = def; this.clip = TTClips.make(def); this.clicks = (opts.clicks || []).slice(); this.review = !!opts.review;
    host.innerHTML =
      '<div class="hp-stage" tabindex="0" aria-label="Hazard perception clip: ' + esc(def.title) + '. Click, or press Space or Enter, when you see a developing hazard.">' +
      '<canvas class="hp-canvas" width="' + W + '" height="' + H + '"></canvas>' +
      '<div class="hp-overlay" hidden></div>' +
      '</div>' +
      '<div class="hp-timeline" aria-hidden="true"><div class="hp-prog"></div></div>' +
      '<p class="hp-status" aria-live="polite"></p>';
    this.stage = host.querySelector('.hp-stage');
    this.canvas = host.querySelector('canvas');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = W * dpr; this.canvas.height = H * dpr;
    this.ctx = this.canvas.getContext('2d'); this.ctx.scale(dpr, dpr);
    this.tl = host.querySelector('.hp-timeline'); this.prog = host.querySelector('.hp-prog');
    this.status = host.querySelector('.hp-status');
    this.overlay = host.querySelector('.hp-overlay');
    this.t = 0; this.running = false; this.done = false;
    if (this.review) this.drawWindows();
    this.drawFlags();
    var onHit = function (e) {
      if (!self.running) return;
      if (e.type === 'keydown') {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        e.preventDefault();
        if (e.repeat) return;
      }
      self.clicks.push(+self.t.toFixed(2));
      self.drawFlags();
      self.flash = 0.25;
    };
    this.stage.addEventListener('pointerdown', onHit);
    this.stage.addEventListener('keydown', onHit);
    this.onVis = function () { if (document.hidden && self.running) { self.pause(); } };
    document.addEventListener('visibilitychange', this.onVis);
    TTScene.render(this.ctx, this.clip, 0, {});
  }
  ClipPlayer.prototype.play = function (onEnd) {
    var self = this;
    this.onEnd = onEnd; this.running = true; this.done = false; this.overlay.hidden = true;
    this.stage.focus({ preventScroll: true });
    var last = performance.now();
    function frame(now) {
      if (!self.running) return;
      if (!document.body.contains(self.canvas)) { self.stop(); return; }
      self.t += Math.min(0.1, (now - last) / 1000); last = now;
      if (self.t >= self.def.dur) { self.t = self.def.dur; self.running = false; self.done = true; self.paint(); document.removeEventListener('visibilitychange', self.onVis); if (self.onEnd) self.onEnd(self.clicks.slice()); return; }
      self.paint();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(function (n) { last = n; frame(n); });
  };
  ClipPlayer.prototype.pause = function () {
    var self = this;
    this.running = false;
    this.overlay.hidden = false;
    this.overlay.innerHTML = '<p>Paused because you left the page. In the real test you cannot pause.</p><button type="button" class="btn">Resume clip</button>';
    this.overlay.querySelector('button').onclick = function () { self.play(self.onEnd); };
  };
  ClipPlayer.prototype.stop = function () { this.running = false; document.removeEventListener('visibilitychange', this.onVis); };
  ClipPlayer.prototype.paint = function () {
    var self = this;
    var hl = [];
    if (this.review) this.def.hazards.forEach(function (hz) { if (self.t >= hz.start - 0.5 && self.t <= hz.end + 1) hl = hl.concat(hz.actors); });
    TTScene.render(this.ctx, this.clip, this.t, { highlight: hl });
    if (this.flash > 0) { this.flash -= 0.016; this.ctx.fillStyle = 'rgba(255,255,255,' + (this.flash * 0.25) + ')'; this.ctx.fillRect(0, 0, W, H); }
    if (this.review) {
      this.def.hazards.forEach(function (hz) {
        if (self.t >= hz.start && self.t <= hz.end) {
          var band = 5 - Math.min(4, Math.floor((self.t - hz.start) / ((hz.end - hz.start) / 5)));
          self.ctx.fillStyle = 'rgba(0,0,0,0.7)'; self.ctx.fillRect(16, 16, 330, 40);
          self.ctx.fillStyle = '#fde047'; self.ctx.font = '700 20px Arial'; self.ctx.textAlign = 'left'; self.ctx.textBaseline = 'middle';
          self.ctx.fillText('Scoring window: click now = ' + band + ' pts', 28, 36);
        }
      });
    }
    this.prog.style.width = (100 * this.t / this.def.dur) + '%';
  };
  ClipPlayer.prototype.drawFlags = function () {
    var tl = this.tl, dur = this.def.dur;
    Array.prototype.slice.call(tl.querySelectorAll('.hp-flag')).forEach(function (f) { f.remove(); });
    this.clicks.forEach(function (c) {
      var f = document.createElement('span'); f.className = 'hp-flag'; f.style.left = (100 * c / dur) + '%'; f.textContent = '⚑'; tl.appendChild(f);
    });
  };
  ClipPlayer.prototype.drawWindows = function () {
    var tl = this.tl, dur = this.def.dur;
    this.def.hazards.forEach(function (hz) {
      for (var b = 0; b < 5; b++) {
        var s = hz.start + b * (hz.end - hz.start) / 5;
        var el = document.createElement('span');
        el.className = 'hp-band hp-band-' + (5 - b);
        el.style.left = (100 * s / dur) + '%'; el.style.width = (100 * (hz.end - hz.start) / 5 / dur) + '%';
        el.title = (5 - b) + ' points';
        tl.appendChild(el);
      }
    });
  };

  /* ---------- views ---------- */
  function menu(el, go) {
    var hist = TTStore.load().hazard.filter(function (h) { return h.full; }).slice(-5).reverse();
    el.innerHTML =
      '<h1>Hazard perception</h1>' +
      '<p class="lede">Watch each clip and click (or press Space) as soon as you see a hazard <b>starting to develop</b>: something that will make you change speed or direction. The earlier you respond within the scoring window, the more points you get.</p>' +
      '<div class="cards two">' +
      '<div class="card"><h2>Full test</h2><p>14 clips, 15 developing hazards, as in the real test. 5 points per hazard, pass mark <b>44/75</b>. No replays until the end.</p><button class="btn primary" data-go="full">Start full test</button></div>' +
      '<div class="card"><h2>Practise one clip</h2><p>Play a single clip, then replay it with the scoring windows shown.</p><label class="lbl" for="hp-pick">Clip</label><select id="hp-pick">' +
      TTClips.HP.map(function (d, i) { return '<option value="' + i + '">' + (i + 1) + '. ' + esc(d.title) + (d.hazards.length > 1 ? ' (2 hazards)' : '') + '</option>'; }).join('') +
      '</select><button class="btn" data-go="one">Play clip</button></div></div>' +
      '<details class="card"><summary><h2>How scoring works</h2></summary>' +
      '<ul><li>Each developing hazard has a scoring window that opens when the hazard starts to develop and closes when you would have to act.</li>' +
      '<li>The window is split into five equal parts. Your first click inside it scores 5, 4, 3, 2 or 1 depending on which part it falls in. Later clicks do not change it.</li>' +
      '<li>Clicking too early, before the window opens, scores nothing for that click but loses no points. Clicking once when you see a <i>potential</i> hazard and again as it develops is a sensible tactic.</li>' +
      '<li><b>Anti-cheat:</b> the real test gives 0 for a clip if you click continuously or in a pattern. DVSA does not publish its exact rule. This simulator zeroes a clip if you click 4 or more times within 1 second, click 6 or more times at an even rhythm, or click more than 10 times on a one-hazard clip (14 on the two-hazard clip).</li></ul>' +
      '<p class="small">These clips are drawn animations, not real footage, so timings are approximate. The real test uses computer-generated clips (watch DVSA\'s guide in the Hazard awareness lesson).</p></details>' +
      (hist.length ? '<div class="card"><h2>Recent full tests</h2><ul class="plain">' + hist.map(function (h) { return '<li>' + new Date(h.at).toLocaleDateString('en-GB') + ': <b>' + h.score + '/75</b> ' + (h.score >= 44 ? '<span class="ok">pass</span>' : '<span class="bad">below pass mark</span>') + '</li>'; }).join('') + '</ul></div>' : '');
    el.querySelector('[data-go="full"]').onclick = function () { runFull(el, go); };
    el.querySelector('[data-go="one"]').onclick = function () { runOne(el, TTClips.HP[+el.querySelector('#hp-pick').value], go); };
  }

  function runOne(el, def, go) {
    el.innerHTML = '<p><a href="#/hazard" class="back">← Hazard perception</a></p><h1>' + esc(def.title) + '</h1><p class="lede">This clip has ' + (def.hazards.length === 1 ? 'one developing hazard' : 'two developing hazards') + '. Click or press Space when you see it start to develop.</p><div id="hp-host"></div><div class="row"><button class="btn primary" id="hp-go">Start clip</button></div><div id="hp-res"></div>';
    var p = new ClipPlayer(el.querySelector('#hp-host'), def);
    el.querySelector('#hp-go').onclick = function () {
      this.hidden = true;
      countdown(el.querySelector('.hp-stage'), function () {
        p.play(function (clicks) {
          var r = scoreClip(def, clicks);
          TTStore.addHazard({ at: Date.now(), full: false, clip: def.id, score: r.total });
          showClipResult(el.querySelector('#hp-res'), def, r, true);
        });
      });
    };
  }

  function countdown(stage, done) {
    var ov = stage.querySelector('.hp-overlay'), n = 3;
    ov.hidden = false;
    (function tick() {
      if (n === 0) { ov.hidden = true; done(); return; }
      ov.innerHTML = '<p class="hp-count">' + n + '</p>';
      n--; setTimeout(tick, 700);
    })();
  }

  function showClipResult(box, def, r, allowReplay) {
    box.innerHTML = '<div class="card"><h2>' + esc(def.title) + ': ' + r.total + ' / ' + def.hazards.length * 5 + '</h2>' +
      (r.cheat ? '<p class="bad"><b>Scored 0:</b> ' + esc(r.cheat) + '</p>' : '') +
      r.per.map(function (p) {
        return '<p><b>' + esc(p.hz.label) + '</b>: ' + (p.at === null ? 'no click inside the window' : 'you clicked at ' + p.at.toFixed(1) + ' s') + ' → <b>' + p.pts + ' points</b>. Window ' + p.hz.start.toFixed(1) + '–' + p.hz.end.toFixed(1) + ' s.</p><p class="small">' + esc(p.hz.explain) + '</p>';
      }).join('') +
      '<p class="small">Your clicks: ' + (r.clicks.length ? r.clicks.map(function (c) { return c.toFixed(1) + ' s'; }).join(', ') : 'none') + '.</p>' +
      (allowReplay ? '<button class="btn" data-replay>Replay with scoring windows</button>' : '') + '</div>';
    var rb = box.querySelector('[data-replay]');
    if (rb) rb.onclick = function () { review(box, def, r); };
  }

  function review(box, def, r) {
    box.innerHTML = '<div class="card"><h2>Review: ' + esc(def.title) + '</h2><p class="small">Coloured bands show the scoring windows (5 points on the left, 1 on the right). Flags show your clicks. The hazard is circled while it develops.</p><div class="hp-review"></div><div class="row"><button class="btn" data-play>Play</button></div></div>';
    var p = new ClipPlayer(box.querySelector('.hp-review'), def, { review: true, clicks: r.clicks });
    box.querySelector('[data-play]').onclick = function () { p.t = 0; p.play(function () {}); };
  }

  function runFull(el, go) {
    var order = shuffle(TTClips.HP), i = 0, results = [];
    function intro() {
      el.innerHTML = '<h1>Hazard perception test</h1><div class="card"><p>You will see <b>14 clips</b>. One of them has two developing hazards. Click, or press Space or Enter, as soon as you see a hazard start to develop.</p><p>As in the real test, each clip plays once and you cannot pause or go back. You can review every clip at the end.</p><p>Pass mark: <b>44 out of 75</b>.</p><button class="btn primary" id="hp-start">Start clip 1</button></div>';
      el.querySelector('#hp-start').onclick = next;
    }
    function next() {
      if (i >= order.length) return finish();
      var def = order[i];
      el.innerHTML = '<p class="muted">Clip ' + (i + 1) + ' of 14</p><div id="hp-host"></div>';
      var p = new ClipPlayer(el.querySelector('#hp-host'), def);
      countdown(el.querySelector('.hp-stage'), function () {
        p.play(function (clicks) {
          results.push(scoreClip(def, clicks));
          i++;
          var box = document.createElement('div'); box.className = 'row';
          box.innerHTML = '<button class="btn primary">' + (i < order.length ? 'Next clip' : 'See results') + '</button>';
          el.appendChild(box);
          var b = box.querySelector('button'); b.focus(); b.onclick = next;
        });
      });
    }
    function finish() {
      var total = results.reduce(function (a, r) { return a + r.total; }, 0);
      TTStore.addHazard({ at: Date.now(), full: true, score: total, per: results.map(function (r) { return { id: r.id, s: r.total, cheat: !!r.cheat }; }) });
      var pass = total >= 44;
      el.innerHTML = '<h1>Your result: ' + total + ' / 75</h1>' +
        '<p class="result ' + (pass ? 'ok' : 'bad') + '">' + (pass ? 'Pass. The pass mark is 44.' : 'Below the pass mark of 44.') + '</p>' +
        '<table class="facts"><thead><tr><th>Clip</th><th>Score</th><th></th></tr></thead><tbody>' +
        results.map(function (r, k) {
          var d = order[k];
          return '<tr><td>' + esc(d.title) + (d.hazards.length > 1 ? ' (2 hazards)' : '') + '</td><td>' + r.total + ' / ' + d.hazards.length * 5 + (r.cheat ? ' <span class="bad">(pattern)</span>' : '') + '</td><td><button class="btn small" data-k="' + k + '">Review</button></td></tr>';
        }).join('') + '</tbody></table><div id="hp-res"></div><p><a class="btn" href="#/hazard">Back to hazard perception</a></p>';
      Array.prototype.forEach.call(el.querySelectorAll('[data-k]'), function (b) {
        b.onclick = function () {
          var k = +b.getAttribute('data-k');
          var box = el.querySelector('#hp-res');
          showClipResult(box, order[k], results[k], true);
          box.scrollIntoView({ behavior: 'smooth' });
        };
      });
    }
    intro();
  }

  window.TTHazard = { menu: menu, scoreClip: scoreClip, cheatCheck: cheatCheck, ClipPlayer: ClipPlayer };
})();
