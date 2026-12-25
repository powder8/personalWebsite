/* Theory test course: routing, dashboard, lessons, quizzes, mock exam. */
(function () {
  'use strict';
  var view = document.getElementById('view');
  var TOPICS = TTContent.topics;

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function topicTitle(id) { return TTContent.byId[id] ? TTContent.byId[id].title : id; }
  function $(sel, root) { return (root || view).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || view).querySelectorAll(sel)); }
  function seeded(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  /* ---------- question pool: written bank + generated sign questions ---------- */
  var POOL = TTBank.slice();
  (function addSignQuestions() {
    var list = TTSigns.list;
    list.forEach(function (s, idx) {
      var rnd = seeded(idx * 7 + 3);
      var same = list.filter(function (o) { return o.family === s.family && o.id !== s.id; });
      var other = list.filter(function (o) { return o.family !== s.family; });
      var picks = [];
      var src = same.slice();
      while (picks.length < 3 && src.length) picks.push(src.splice(Math.floor(rnd() * src.length), 1)[0]);
      while (picks.length < 3) picks.push(other.splice(Math.floor(rnd() * other.length), 1)[0]);
      var opts = [{ t: s.name, why: 'Correct. ' + s.why }].concat(picks.map(function (p) { return { t: p.name, why: 'No. That meaning belongs to a different sign: ' + p.look.charAt(0).toLowerCase() + p.look.slice(1) + '.' }; }));
      POOL.push({ id: 'sign-' + s.id, topic: 'signs', q: s.family === 'marking' ? 'What does this road marking mean?' : 'What does this sign mean?', sign: s.id, opts: opts, ans: [0], rule: 'Know Your Traffic Signs' });
      var ropts = [{ t: s.id, why: 'Correct. ' + s.why }].concat(picks.map(function (p) { return { t: p.id, why: 'No. This one means "' + p.name + '".' }; }));
      POOL.push({ id: 'signr-' + s.id, topic: 'signs', q: (s.family === 'marking' ? 'Which marking means: ' : 'Which sign means: ') + '"' + s.name + '"?', signOpts: true, opts: ropts, ans: [0], rule: 'Know Your Traffic Signs' });
    });
  })();
  var CASEQ = [];
  TTClips.CASES.forEach(function (c) { c.questions.forEach(function (q) { CASEQ.push({ id: q.id, topic: 'hazard-awareness', q: q.q, opts: q.opts.map(function (o) { return { t: o.t, why: o.why }; }), ans: q.ans, rule: q.rule, caseId: c.id }); }); });
  var BYID = {};
  POOL.concat(CASEQ).forEach(function (q) { BYID[q.id] = q; });
  TOPICS.forEach(function (t) { t.ids = POOL.filter(function (q) { return q.topic === t.id; }).map(function (q) { return q.id; }); });

  /* ---------- router ---------- */
  var current = null;
  // Where the learner was before opening the account page, so sign-in brings
  // them back to their study instead of to the account page.
  var lastPlace = '#/';
  function route() {
    var h = (location.hash || '#/').slice(2).split('/');
    if (current && current.cleanup) current.cleanup();
    current = null;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    var tab = h[0] || 'home';
    if (tab === 'quiz') tab = 'practice';
    if (tab === 'exam') tab = 'mock';
    $$('.tt-tabs a', document).forEach(function (a) {
      if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    view.innerHTML = '';
    if (h[0] !== 'account') lastPlace = '#/' + h.join('/');
    if (!h[0]) home();
    else if (h[0] === 'learn' && h[1] && h[2] === 'original') originalLesson(h[1]);
    else if (h[0] === 'learn' && h[1]) lesson(h[1]);
    else if (h[0] === 'learn') learn();
    else if (h[0] === 'practice') practice();
    else if (h[0] === 'quiz') startQuiz(h[1], h[2]);
    else if (h[0] === 'mock') mockIntro();
    else if (h[0] === 'hazard') TTHazard.menu(view);
    else if (h[0] === 'account') account();
    else home();
    window.scrollTo(0, 0);
    var hd = view.querySelector('h1');
    if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', route);

  /* ---------- dashboard ---------- */
  function home() {
    var r = TTStore.readiness(TOPICS);
    var due = TTStore.dueIds().filter(function (id) { return BYID[id]; }).length;
    var weakest = TOPICS.map(function (t) { return { t: t, s: TTStore.topicStats(t.id, t.ids) }; }).sort(function (a, b) { return a.s.mastery - b.s.mastery; })[0];
    view.innerHTML =
      '<h1>Pass the GB driving theory test</h1>' +
      '<p class="lede">A free self-study course for the car theory test in England, Scotland and Wales: lessons on all 14 topics, practice in the real test format, a timed mock test, a hazard perception simulator, and spaced repetition that brings back what you get wrong.</p>' +
      '<div class="cards two">' +
      '<section class="card ready" aria-labelledby="rd-h"><h2 id="rd-h">Readiness</h2>' +
      '<div class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + r.score + '" aria-label="Readiness ' + r.score + ' percent"><div class="gauge-fill" style="width:' + r.score + '%"></div></div>' +
      '<p class="gauge-label"><b>' + r.score + '%</b> · ' + esc(r.label) + '</p>' +
      '<ul class="plain small">' + r.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
      '<p class="small muted">Readiness blends topic mastery (40%), your last three mock scores (35%) and your last three hazard perception scores (25%). It is a study guide, not an official prediction.</p></section>' +
      '<section class="card" aria-labelledby="nx-h"><h2 id="nx-h">What to do next</h2><div class="stack">' +
      (due ? '<a class="btn primary" href="#/quiz/review">Review ' + due + ' due question' + (due === 1 ? '' : 's') + '</a>' : '') +
      (weakest ? '<a class="btn' + (due ? '' : ' primary') + '" href="#/learn/' + weakest.t.id + '">Study your weakest topic: ' + esc(weakest.t.title) + '</a>' : '') +
      '<a class="btn" href="#/quiz/mixed">Mixed practice (20 questions)' + (studiedTopics().length && studiedTopics().length < TOPICS.length ? ' from topics you have studied' : '') + '</a>' +
      '<a class="btn" href="#/mock">Mock test: 50 questions, 57 minutes</a>' +
      '<a class="btn" href="#/hazard">Hazard perception: 14 clips</a></div></section></div>' +
      progressCard('Question bank', false) +
      '<section class="card"><h2>Topic progress</h2><div class="topic-list">' +
      TOPICS.map(function (t) {
        var s = TTStore.topicStats(t.id, t.ids), l = TTStore.load().lessons[t.id] || {};
        return '<a class="topic-row" href="#/learn/' + t.id + '"><span class="ti">' + t.icon + '</span><span class="tn">' + esc(t.title) + (l.read ? ' <span class="tick" title="Lesson read">✓</span>' : '') + '</span>' +
          '<span class="bar" aria-hidden="true"><span style="width:' + s.mastery + '%"></span></span><span class="tm">' + s.mastery + '%</span>' +
          '<span class="ts small muted">' + s.seen + '/' + s.total + ' seen' + (s.recentAcc !== null ? ' · ' + Math.round(s.recentAcc * 100) + '% recent' : '') + '</span></a>';
      }).join('') + '</div></section>' +
      '<section class="card"><h2>How the real test works</h2>' +
      '<div class="facts-grid"><div><b>50</b><span>multiple-choice questions</span></div><div><b>57 min</b><span>to answer them</span></div><div><b>43/50</b><span>pass mark</span></div><div><b>3</b><span>questions on a video case study</span></div><div><b>14</b><span>hazard perception clips</span></div><div><b>44/75</b><span>hazard perception pass mark</span></div></div>' +
      '<ul class="small"><li>You can flag questions, go back and change any answer, and finish early. Some questions ask for more than one answer, and some show a sign or picture.</li>' +
      '<li>The case study is a short silent clip that you can watch as often as you like, with three questions about it.</li>' +
      '<li>You can take a break of up to 3 minutes before the hazard perception part. You must pass both parts at the same sitting.</li>' +
      '<li>Your pass certificate lasts 2 years. If you fail, you must wait at least 3 working days to retake. The test costs £23.</li>' +
      '<li>Book at <a href="https://www.gov.uk/book-theory-test" target="_blank" rel="noopener">gov.uk/book-theory-test</a>. Format details checked on <a href="https://www.gov.uk/theory-test" target="_blank" rel="noopener">gov.uk/theory-test</a> in December 2026.</li></ul>' +
      '<p class="small muted">The questions are based on three books: The Highway Code, Know Your Traffic Signs and Driving – the essential skills. DVSA also sells an official revision question bank and app, which this site does not copy.</p></section>' +
      '<section class="card"><h2>How this course helps you remember</h2><ul class="small">' +
      '<li><b>Retrieval practice:</b> every lesson ends with a scored quiz and flashcards, because recalling facts fixes them better than rereading.</li>' +
      '<li><b>Spaced repetition:</b> a question you miss comes back straight away, then after 1, 3, 7, 16 and 35 days as you get it right.</li>' +
      '<li><b>Interleaving:</b> mixed practice draws from the topics you have studied, weighted towards your weak areas.</li><li><b>Full coverage:</b> each quiz brings in questions you have not seen yet, so over time you meet every question in the bank.</li>' +
      '<li><b>Feedback:</b> every option has an explanation, with the Highway Code rule behind it.</li></ul>' +
      '<p class="small">' + (window.TTSync && TTSync.state().user ? 'Progress is saved in this browser and synced to your account. ' : 'Progress is saved in this browser' + (window.TTSync && TTSync.available() ? ': <a href="#/account">sign in to sync it across devices</a>. ' : '. ')) + '<button class="linkish" id="reset">Reset all progress</button></p></section>';
    $('#reset').onclick = function () {
      var synced = window.TTSync && TTSync.state().user;
      if (!window.confirm(synced
        ? 'Delete all your progress on this device and your synced progress? This cannot be undone.'
        : 'Delete all your saved progress on this device? This cannot be undone.')) return;
      if (!synced) { TTStore.reset(); route(); return; }
      // Delete the synced copy first, or the next sync would merge it back.
      TTSync.pause();
      TTSync.deleteRemote().then(function () { TTStore.reset(); route(); TTSync.syncNow(); }, function (e) {
        window.alert('Could not delete your synced progress: ' + e.message + ' Nothing was deleted.');
        TTSync.syncNow();
      });
    };
  }

  /* ---------- learn ---------- */
  function learn() {
    view.innerHTML = '<h1>Learn</h1><p class="lede">Each topic has a video lesson, written notes with Highway Code rule numbers, flashcards and a quiz. Some topics have more videos, with links to the official DVSA or National Highways versions.</p>' +
      '<div class="topic-grid">' + TOPICS.map(function (t) {
        var s = TTStore.topicStats(t.id, t.ids), l = TTStore.load().lessons[t.id] || {};
        return '<a class="topic-card" href="#/learn/' + t.id + '"><span class="ti">' + t.icon + '</span><h2>' + esc(t.title) + '</h2><p>' + esc(t.summary) + '</p>' +
          '<p class="small muted">' + 'Video lesson · ' + (t.videos ? t.videos.length + ' more video' + (t.videos.length > 1 ? 's' : '') + ' · ' : '') + t.ids.length + ' questions' + (l.read ? ' · ✓ read' : '') + '</p>' +
          '<span class="bar"><span style="width:' + s.mastery + '%"></span></span></a>';
      }).join('') + '</div>';
  }

  function ownVideo(file, title) {
    var m = 'media/' + file;
    return '<video class="own-video" controls playsinline preload="none" poster="' + m + '.jpg" aria-label="' + esc(title) + '">' +
      '<source src="' + m + '.mp4" type="video/mp4"><track kind="captions" srclang="en-GB" label="English" src="' + m + '.vtt"></video>';
  }
  function lessonVideo(t) {
    return '<section class="card"><h2>Video lesson</h2><figure class="vid vid-lesson">' + ownVideo('lesson-' + t.id, t.title + ': video lesson') +
      '<figcaption class="small">The main points in about ' + t.lessonSecs + ' seconds, with captions. <span class="muted">Made for this site with Synthesia</span><br><a href="#/learn/' + t.id + '/original">Original animated lesson</a></figcaption></figure></section>';
  }
  /* The first version of each lesson, drawn on a canvas, kept on its own page. */
  function originalLesson(id) {
    var t = TTContent.byId[id];
    if (!t) { learn(); return; }
    view.innerHTML = '<p><a href="#/learn/' + t.id + '" class="back">← ' + esc(t.title) + '</a></p>' +
      '<h1>' + esc(t.title) + ': original animated lesson</h1>' +
      '<section class="card"><p class="small">' + TTAnim.count(t.id) + ' scenes with captions. Turn on "Read aloud" for narration.</p><div id="anim"></div></section>';
    var player = new TTAnim.Player($('#anim'), t.id);
    current = { cleanup: function () { player.destroy(); } };
  }
  function videoBlock(t) {
    if (!t.videos) return '';
    var embeds = t.videos.some(function (v) { return !v.own; });
    return '<section class="card"><h2>More video' + (t.videos.length > 1 ? 's' : '') + '</h2>' + (t.videoNote ? '<p class="small">' + t.videoNote + '</p>' : '') +
      '<div class="vids">' + t.videos.map(function (v) {
        if (v.own) {
          return '<figure class="vid">' + ownVideo(v.own.file, v.own.title) +
            '<figcaption>' + esc(v.own.title) + '<br><span class="small muted">Made for this site with Synthesia</span><br>' +
            '<a class="small" href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener">Official video: ' + esc(v.title) + ' · ' + esc(v.by) + '</a></figcaption></figure>';
        }
        return '<figure class="vid"><button type="button" class="yt" data-id="' + v.id + '" aria-label="Play video: ' + esc(v.title) + ' (loads YouTube)">' +
          '<img src="https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg" alt="" loading="lazy"><span class="yt-play" aria-hidden="true">▶</span></button>' +
          '<figcaption>' + esc(v.title) + '<br><span class="small muted">Official video · ' + esc(v.by) + '</span></figcaption></figure>';
      }).join('') + '</div>' + (embeds ? '<p class="small muted">YouTube videos load (in privacy-enhanced mode) only when you press play.</p>' : '') + '</section>';
  }
  function bindVideos() {
    $$('.yt').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-id');
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
        f.title = b.getAttribute('aria-label').replace('Play video: ', '').replace(' (loads YouTube)', '');
        f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
        f.allowFullscreen = true;
        f.className = 'yt-frame';
        b.replaceWith(f);
      };
    });
  }

  function lesson(id) {
    var t = TTContent.byId[id];
    if (!t) { learn(); return; }
    var idx = TOPICS.indexOf(t), prev = TOPICS[idx - 1], next = TOPICS[idx + 1];
    var s = TTStore.topicStats(t.id, t.ids);
    view.innerHTML = '<p><a href="#/learn" class="back">← All topics</a></p>' +
      '<h1>' + t.icon + ' ' + esc(t.title) + '</h1><p class="lede">' + esc(t.summary) + '</p>' +
      '<p class="small muted">Mastery ' + s.mastery + '% · ' + s.seen + ' of ' + s.total + ' questions seen</p>' +
      lessonVideo(t) +
      videoBlock(t) +
      '<section class="card lesson" aria-label="Lesson notes">' + t.lesson + '</section>' +
      '<section class="card" aria-labelledby="lq-h"><h2 id="lq-h">Check your understanding</h2><div id="lq"></div></section>' +
      '<section class="card" aria-labelledby="fc-h"><h2 id="fc-h">Quick recall: flashcards</h2><p class="small">Say or write your answer before you show it, then mark yourself honestly. Cards you miss come back first.</p><div id="flash"></div></section>' +
      '<nav class="pager" aria-label="Topics">' + (prev ? '<a href="#/learn/' + prev.id + '">← ' + esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a href="#/learn/' + next.id + '">' + esc(next.title) + ' →</a>' : '') + '</nav>';
    var stopQuiz = lessonQuiz($('#lq'), t);
    current = { cleanup: stopQuiz };
    bindVideos();
    flashcards($('#flash'), t.flash.map(function (f, i) { return { id: 'f-' + t.id + '-' + i, topic: t.id, front: f[0], back: f[1] }; }));
    if (t.id === 'signs') {
      var g = $('#sign-gallery');
      if (g) g.innerHTML = TTSigns.list.map(function (sg) { return '<figure><div class="sg">' + TTSigns.svg(sg.id) + '</div><figcaption>' + esc(sg.name) + '</figcaption></figure>'; }).join('');
    }
    // Mark the lesson read once the learner reaches the end of the notes.
    var notes = $('.lesson');
    if ('IntersectionObserver' in window && notes) {
      var seenEnd = false;
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !seenEnd) { seenEnd = true; TTStore.markLesson(t.id, 'read'); io.disconnect(); } }); });
      var marker = document.createElement('div'); notes.appendChild(marker); io.observe(marker);
      var old = current.cleanup; current.cleanup = function () { old(); io.disconnect(); };
    } else TTStore.markLesson(t.id, 'read');
  }

  /* The quiz at the end of a lesson: 10 questions chosen by pickRotation,
     answered one at a time with feedback, then a score. */
  function lessonQuiz(host, t) {
    var stop = null;
    function start(ids) {
      if (stop) stop();
      stop = runQuiz({ host: host, ids: shuffle(ids), title: t.title + ' quiz', source: 'lesson', topic: t.id, scopeIds: t.ids, scopeName: 'the ' + t.title + ' topic',
        again: function () { start(pickRotation(t.ids, 10)); } });
    }
    var ids = pickRotation(t.ids, 10), cov = TTStore.coverage(t.ids);
    var nNew = ids.filter(function (id) { return !TTStore.card(id); }).length;
    var nMissed = ids.filter(function (id) { var c = TTStore.card(id); return c && !c.lastOk; }).length;
    host.innerHTML = '<p>Answer ' + ids.length + ' questions on what this lesson teaches. After each one you see the right answer and why, and at the end you get your score.</p>' +
      '<p class="small muted">This set has ' + nNew + ' question' + (nNew === 1 ? '' : 's') + ' you have not seen' + (nMissed ? ' and ' + nMissed + ' you missed before' : '') + '. You have seen ' + cov.seen + ' of the ' + cov.total + ' questions in this topic so far. Each quiz brings in new ones until you have seen them all.</p>' +
      '<div class="row"><button class="btn primary" type="button" data-a="go">Start the quiz</button><a class="btn" href="#/quiz/topicall/' + t.id + '">Do all ' + t.ids.length + ' questions</a></div>';
    host.querySelector('[data-a="go"]').onclick = function () { start(ids); };
    return function () { if (stop) stop(); };
  }

  function flashcards(host, cards) {
    var order = cards.slice().sort(function (a, b) {
      var A = TTStore.card(a.id), B = TTStore.card(b.id);
      return ((A ? A.due : 0) - (B ? B.due : 0));
    });
    var i = 0, right = 0;
    function show() {
      if (i >= order.length) {
        host.innerHTML = '<p>Done: you knew ' + right + ' of ' + order.length + '. Cards you missed will come up first next time.</p><button class="btn" type="button">Go again</button>';
        host.querySelector('button').onclick = function () { i = 0; right = 0; show(); };
        return;
      }
      var c = order[i];
      host.innerHTML = '<div class="flash"><p class="small muted">Card ' + (i + 1) + ' of ' + order.length + '</p><p class="flash-q">' + esc(c.front) + '</p>' +
        '<div class="flash-a" hidden><p>' + esc(c.back) + '</p></div>' +
        '<div class="row"><button class="btn primary" type="button" data-a="show">Show answer</button></div></div>';
      host.querySelector('[data-a="show"]').onclick = function (ev) {
        // Stop this click reaching the row's new handler below, which would
        // otherwise count it as "I didn't know" and skip to the next card.
        ev.stopPropagation();
        host.querySelector('.flash-a').hidden = false;
        var row = host.querySelector('.row');
        row.innerHTML = '<button class="btn ok" type="button" data-a="y">I knew it</button><button class="btn" type="button" data-a="n">I didn\'t</button>';
        row.querySelector('[data-a="y"]').focus();
        row.onclick = function (e) {
          var b = e.target.closest('button'); if (!b) return;
          var ok = b.getAttribute('data-a') === 'y';
          if (ok) right++;
          TTStore.record(c.id, c.topic, ok, 'flash');
          i++; show();
          var nb = host.querySelector('button'); if (nb) nb.focus();
        };
      };
    }
    show();
  }

  /* ---------- practice menu ---------- */
  function mixedCard() {
    var st = studiedTopics().length;
    return '<div class="card"><h2>Mixed practice</h2>' +
      (st && st < TOPICS.length
        ? '<p>20 questions from the <b>' + st + ' topic' + (st === 1 ? '' : 's') + ' you have studied</b>, so it only asks about what you have learned. Mixing topics helps you tell similar rules apart.</p><div class="row"><a class="btn primary" href="#/quiz/mixed">Start mixed practice</a><a class="btn" href="#/quiz/mixed/all">Include all 14 topics</a></div>'
        : st ? '<p>20 questions across all 14 topics. Mixing topics helps you tell similar rules apart.</p><a class="btn primary" href="#/quiz/mixed">Start mixed practice</a>'
        : '<p>20 questions across the topics you have studied. A topic counts as studied once you read its lesson notes to the end or take its quiz, so start with a lesson if you are new.</p><div class="row"><a class="btn primary" href="#/learn">Start with a lesson</a><a class="btn" href="#/quiz/mixed/all">Practise all topics anyway</a></div>') +
      '<p class="small muted">Each quiz mixes questions you missed, questions due for review and questions you have not seen yet, so over time you meet every question in the bank.</p></div>';
  }
  function progressCard(title, withHistory) {
    var all = []; TOPICS.forEach(function (t) { all = all.concat(t.ids); });
    var cov = TTStore.coverage(all);
    var qs = withHistory ? TTStore.load().quizzes.slice(-8).reverse() : [];
    var names = { lesson: 'Lesson quiz', topic: 'Topic quiz', topicall: 'All questions', mixed: 'Mixed', 'mixed-all': 'Mixed, all topics', review: 'Review', 'case': 'Case study' };
    return '<section class="card"><h2>' + esc(title) + '</h2>' +
      '<p>Seen <b>' + cov.seen + ' of ' + cov.total + '</b> questions in the bank · mastered <b>' + cov.mastered + '</b></p>' +
      '<div class="cov-bar" role="img" aria-label="' + cov.seen + ' of ' + cov.total + ' seen, ' + cov.mastered + ' mastered"><span class="m" style="width:' + (100 * cov.mastered / cov.total) + '%"></span><span class="s" style="width:' + (100 * (cov.seen - cov.mastered) / cov.total) + '%"></span></div>' +
      '<p class="small muted">Mastered means you got it right the last two or more times you saw it.</p>' +
      (qs.length ? '<h3>Recent quizzes</h3><ul class="plain small">' + qs.map(function (r) {
        var p = Math.round(100 * r.right / r.n);
        return '<li>' + new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · ' + esc(names[r.src] || r.src) + (r.topic ? ': ' + esc(topicTitle(r.topic)) : '') + ' · <b class="' + (p >= 86 ? 'ok' : '') + '">' + r.right + '/' + r.n + '</b> (' + p + '%)</li>';
      }).join('') + '</ul>' : '') + '</section>';
  }
  function practice() {
    var due = TTStore.dueIds().filter(function (id) { return BYID[id]; }).length;
    var flashDue = TTStore.dueIds().filter(function (id) { return id.indexOf('f-') === 0; }).length;
    view.innerHTML = '<h1>Practice</h1><p class="lede">Questions in the same formats as the real test: single answers, "select two" answers, sign pictures, picture answers and video case studies. You get feedback on every option straight away.</p>' +
      '<div class="cards two">' +
      '<div class="card"><h2>Review due</h2><p>Spaced repetition: questions you got wrong, and ones due for a refresh.</p><p><b>' + due + '</b> due now.</p>' + (due ? '<a class="btn primary" href="#/quiz/review">Start review</a>' : '<p class="small muted">Nothing due. Answer some questions first.</p>') + '</div>' +
      mixedCard() +
      '<div class="card"><h2>Video case study</h2><p>Watch a short clip, as often as you like, then answer three questions about it.</p><div class="row">' + TTClips.CASES.map(function (c) { return '<a class="btn" href="#/quiz/case/' + c.id + '">' + esc(c.title) + '</a>'; }).join('') + '</div></div>' +
      '<div class="card"><h2>Signs</h2><p>' + TTSigns.list.length + ' signs, signals and markings, asked both ways: what a sign means, and which sign means something.</p><a class="btn" href="#/quiz/topic/signs">Signs quiz</a></div>' +
      '<div class="card"><h2>Flashcards due</h2><p><b>' + flashDue + '</b> due. Flashcards are in each lesson.</p><a class="btn" href="#/quiz/flash">Review due flashcards</a></div>' +
      '</div>' + progressCard('Your progress', true) + '<h2 class="mt">By topic</h2><div class="topic-list">' +
      TOPICS.map(function (t) {
        var s = TTStore.topicStats(t.id, t.ids);
        return '<a class="topic-row" href="#/quiz/topic/' + t.id + '"><span class="ti">' + t.icon + '</span><span class="tn">' + esc(t.title) + '</span><span class="bar" aria-hidden="true"><span style="width:' + s.mastery + '%"></span></span><span class="tm">' + s.mastery + '%</span><span class="ts small muted">' + s.seen + '/' + s.total + ' seen · ' + s.mastered + ' mastered</span></a>';
      }).join('') + '</div>';
  }

  /* ---------- quiz selection ---------- */
  /* Pick n questions so that, over many quizzes, every question comes up:
     up to a third are ones you last got wrong, up to a third are due for
     spaced review, and the rest are questions you have not seen yet. Once
     you have seen them all, the ones you saw longest ago fill the gaps.
     Within each group, questions from weaker topics come first.
     caps limits how many come from one topic, e.g. { signs: 3 }. */
  function pickRotation(ids, n, caps) {
    var now = Date.now(), mastery = {}, missed = [], due = [], fresh = [], rest = [];
    function weight(id) {
      var tp = BYID[id].topic;
      if (!(tp in mastery)) mastery[tp] = TTContent.byId[tp] ? TTStore.topicStats(tp, TTContent.byId[tp].ids).mastery : 50;
      return Math.random() * (120 - mastery[tp]);
    }
    function byWeight(list) { return list.map(function (id) { return [id, weight(id)]; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { return x[0]; }); }
    ids.forEach(function (id) {
      var c = TTStore.card(id);
      if (!c) fresh.push(id);
      else if (!c.lastOk) missed.push(id);
      else if (c.due <= now) due.push(id);
      else rest.push(id);
    });
    missed = byWeight(missed); due = byWeight(due); fresh = byWeight(fresh);
    rest.sort(function (a, b) { return TTStore.card(a).last - TTStore.card(b).last; });
    var out = [], perTopic = {};
    function take(list, max, ignoreCaps) {
      for (var k = 0; k < list.length && out.length < n && max > 0; k++) {
        var id = list[k], tp = BYID[id].topic;
        if (out.indexOf(id) >= 0) continue;
        if (!ignoreCaps && caps && caps[tp] !== undefined && (perTopic[tp] || 0) >= caps[tp]) continue;
        out.push(id); perTopic[tp] = (perTopic[tp] || 0) + 1; max--;
      }
    }
    var third = Math.ceil(n / 3);
    take(missed, third); take(due, third); take(fresh, n); take(missed, n); take(due, n); take(rest, n);
    take(missed.concat(due, fresh, rest), n, true);
    return out;
  }

  /* Topics the learner has studied: lesson notes read to the end, or a
     topic quiz taken. Mixed practice draws from these by default, so it
     doesn't ask about things that haven't been taught yet. */
  function studiedTopics() {
    var ls = TTStore.load().lessons;
    return TOPICS.filter(function (t) { var l = ls[t.id] || {}; return l.read || l.quiz; });
  }
  function mixedPool(all) {
    var topics = all ? TOPICS : studiedTopics();
    if (!topics.length) topics = TOPICS;
    var ids = [];
    topics.forEach(function (t) { ids = ids.concat(t.ids); });
    return { ids: ids, topics: topics, all: topics.length === TOPICS.length };
  }
  function pickMixed(n, all) {
    var pool = mixedPool(all);
    // 148 of the questions are generated sign questions; cap them so they
    // don't crowd out the other topics.
    return interleave(pickRotation(pool.ids, n, { signs: Math.max(2, Math.round(n * 0.15)) }));
  }
  /* Reorder so the same topic rarely comes twice in a row. */
  function interleave(ids) {
    var rest = shuffle(ids), out = [];
    while (rest.length) {
      var lastT = out.length ? BYID[out[out.length - 1]].topic : null;
      var k = rest.findIndex(function (id) { return BYID[id].topic !== lastT; });
      out.push(rest.splice(k < 0 ? 0 : k, 1)[0]);
    }
    return out;
  }

  function startQuiz(mode, arg) {
    var ids, title, back = '#/practice';
    if (mode === 'topic' || mode === 'topicall') {
      var t = TTContent.byId[arg]; if (!t) return practice();
      ids = mode === 'topicall' ? shuffle(t.ids) : shuffle(pickRotation(t.ids, 10));
      title = t.title; back = '#/learn/' + t.id;
      return runQuiz({ ids: ids, title: title, back: back, source: mode === 'topicall' ? 'topicall' : 'topic', topic: t.id, scopeIds: t.ids, scopeName: 'the ' + t.title + ' topic', again: function () { startQuiz(mode, arg); } });
    } else if (mode === 'review') {
      ids = TTStore.dueIds().filter(function (id) { return BYID[id]; }).slice(0, 25);
      ids = interleave(ids);
      title = 'Review due questions';
      if (!ids.length) { view.innerHTML = '<h1>Review</h1><p>Nothing is due right now. Try mixed practice or a topic quiz.</p><a class="btn" href="#/practice">Back to practice</a>'; return; }
    } else if (mode === 'mixed') {
      var mp = mixedPool(arg === 'all');
      ids = pickMixed(20, arg === 'all');
      title = 'Mixed practice' + (mp.all ? ': all topics' : ': ' + mp.topics.length + ' studied topic' + (mp.topics.length === 1 ? '' : 's'));
      return runQuiz({ ids: ids, title: title, back: back, source: mp.all ? 'mixed-all' : 'mixed', scopeIds: mp.ids, scopeName: mp.all ? 'the whole question bank' : 'the topics you have studied', again: function () { startQuiz(mode, arg); } });
    }
    else if (mode === 'case') {
      var c = TTClips.CASES.filter(function (x) { return x.id === arg; })[0] || TTClips.CASES[0];
      ids = c.questions.map(function (q) { return q.id; }); title = 'Case study: ' + c.title;
    } else if (mode === 'flash') { return flashReview(); }
    else return practice();
    runQuiz({ ids: ids, title: title, back: back, source: mode, again: function () { startQuiz(mode, arg); } });
  }

  function flashReview() {
    var cards = [];
    TTStore.dueIds().filter(function (id) { return id.indexOf('f-') === 0; }).forEach(function (id) {
      var m = id.match(/^f-(.+)-(\d+)$/); if (!m) return;
      var t = TTContent.byId[m[1]]; if (!t || !t.flash[+m[2]]) return;
      cards.push({ id: id, topic: t.id, front: t.flash[+m[2]][0], back: t.flash[+m[2]][1] });
    });
    view.innerHTML = '<p><a href="#/practice" class="back">← Practice</a></p><h1>Due flashcards</h1>' + (cards.length ? '<div id="flash" class="card"></div>' : '<p>No flashcards are due. Open a lesson to work through its cards.</p>');
    if (cards.length) flashcards($('#flash'), cards);
  }

  /* ---------- rendering one question ---------- */
  function signHtml(id) { return '<div class="q-sign" role="img" aria-label="' + esc(TTSigns.byId[id] ? TTSigns.byId[id].look : 'Road sign') + '">' + TTSigns.svg(id) + '</div>'; }
  function optLabel(q, o) {
    if (q.signOpts) return '<span class="opt-sign" role="img" aria-label="' + esc(TTSigns.byId[o.t].look) + '">' + TTSigns.svg(o.t) + '</span>';
    return esc(o.t);
  }
  /* Display order is shuffled once per question instance. */
  function prepare(q) { return { q: q, order: shuffle(q.opts.map(function (_, i) { return i; })) }; }

  function questionHtml(item, num, total, extra) {
    var q = item.q, need = q.ans.length;
    return '<div class="q-card">' +
      '<p class="q-meta small muted">Question ' + num + ' of ' + total + ' · ' + esc(topicTitle(q.topic)) + (extra || '') + '</p>' +
      (q.caseId ? '<div class="case-host"></div>' : '') +
      '<h2 class="q-text" tabindex="-1" id="q-text">' + esc(q.q) + '</h2>' +
      (need > 1 ? '<p class="q-need">Select ' + (need === 2 ? 'two' : need) + ' answers</p>' : '<p class="q-need small muted">Select one answer</p>') +
      (q.sign ? signHtml(q.sign) : '') +
      '<div class="opts' + (q.signOpts ? ' opts-img' : '') + '" role="group" aria-labelledby="q-text">' +
      item.order.map(function (oi, k) {
        return '<button type="button" class="opt" data-oi="' + oi + '" aria-pressed="false"><span class="opt-key" aria-hidden="true">' + 'ABCD'[k] + '</span><span class="opt-t">' + optLabel(q, q.opts[oi]) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="q-feedback" aria-live="polite"></div></div>';
  }

  function bindOptions(root, item, onChange) {
    var q = item.q, need = q.ans.length;
    var btns = $$('.opt', root);
    function toggle(b) {
      if (b.disabled) return;
      var on = b.getAttribute('aria-pressed') === 'true';
      if (need === 1) btns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      else if (!on && btns.filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; }).length >= need) return;
      b.setAttribute('aria-pressed', on && need > 1 ? 'false' : 'true');
      if (onChange) onChange(selected());
    }
    function selected() { return btns.filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; }).map(function (x) { return +x.getAttribute('data-oi'); }); }
    btns.forEach(function (b) { b.onclick = function () { toggle(b); }; });
    return { toggle: function (k) { if (btns[k]) { toggle(btns[k]); btns[k].focus(); } }, selected: selected, btns: btns };
  }
  function isRight(q, sel) { return sel.length === q.ans.length && q.ans.every(function (a) { return sel.indexOf(a) >= 0; }); }
  function showFeedback(root, item, sel, opts) {
    var q = item.q, ok = isRight(q, sel);
    $$('.opt', root).forEach(function (b) {
      var oi = +b.getAttribute('data-oi');
      b.disabled = true;
      if (q.ans.indexOf(oi) >= 0) b.classList.add('right');
      else if (sel.indexOf(oi) >= 0) b.classList.add('wrong');
    });
    $('.q-feedback', root).innerHTML = '<p class="verdict ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓ Correct' : '✗ Not quite') + '</p>' +
      '<ul class="whys">' + item.order.map(function (oi) {
        var o = q.opts[oi], isA = q.ans.indexOf(oi) >= 0;
        return '<li class="' + (isA ? 'right' : sel.indexOf(oi) >= 0 ? 'wrong' : '') + '"><b>' + (q.signOpts ? esc(TTSigns.byId[o.t].name) : esc(o.t)) + ':</b> ' + esc(o.why) + '</li>';
      }).join('') + '</ul>' + (q.rule ? '<p class="small muted">Source: ' + esc(q.rule) + (q.rule.indexOf('Rule') === 0 || q.rule.indexOf('Annex') === 0 ? ', The Highway Code' : '') + '</p>' : '') +
      (opts && opts.noLessonLink ? '' : '<p class="small"><a href="#/learn/' + q.topic + '">Where this is taught: the ' + esc(topicTitle(q.topic)) + ' lesson</a></p>');
    return ok;
  }

  /* ---------- case study viewer ---------- */
  function caseViewer(host, caseId) {
    var def = TTClips.CASES.filter(function (c) { return c.id === caseId; })[0];
    host.innerHTML = '<div class="case"><canvas width="960" height="540" role="img" aria-label="Video case study: ' + esc(def.title) + '. A silent clip of a drive. The questions describe what happens."></canvas><div class="row"><button type="button" class="btn small" data-a="play">▶ Play clip</button><span class="small muted">' + esc(def.title) + ' · silent · watch as often as you like</span></div></div>';
    var cv = host.querySelector('canvas'), ctx = cv.getContext('2d'), clip = TTClips.make(def), t = 0, playing = false, last = 0, alive = true;
    var btn = host.querySelector('[data-a="play"]');
    TTScene.render(ctx, clip, 0, {});
    function frame(ts) {
      if (!alive || !document.body.contains(cv)) return;
      if (playing) {
        t += last ? Math.min(0.1, (ts - last) / 1000) : 0;
        if (t >= def.dur) { t = def.dur; playing = false; btn.textContent = '↺ Watch again'; }
        TTScene.render(ctx, clip, t, {});
      }
      last = ts;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    btn.onclick = function () {
      if (playing) { playing = false; btn.textContent = '▶ Resume'; return; }
      if (t >= def.dur) t = 0;
      playing = true; last = 0; btn.textContent = '❚❚ Pause';
    };
    return function () { alive = false; };
  }

  /* ---------- practice quiz runner ----------
     cfg: ids, title, back, source, and optionally:
       host      element to run in (inline, e.g. at the end of a lesson);
                 without it the quiz takes over the whole view
       topic     topic id, for score history and "studied" tracking
       scopeIds  the full set of questions this quiz draws from, for coverage
       scopeName how to describe that set ("the Alertness topic")
       again     function that starts a fresh quiz of the same kind */
  function runQuiz(cfg) {
    var host = cfg.host || view, inline = !!cfg.host;
    var items = cfg.ids.map(function (id) { return BYID[id]; }).filter(Boolean).map(prepare);
    var wasSeen = {};
    items.forEach(function (it) { wasSeen[it.q.id] = !!TTStore.card(it.q.id); });
    var i = 0, right = 0, missed = [], answered = false, ctl = null, stopCase = null;
    function q$(sel) { return host.querySelector(sel); }
    function render() {
      if (stopCase) { stopCase(); stopCase = null; }
      if (i >= items.length) return summary();
      var item = items[i];
      answered = false;
      host.innerHTML = (inline ? '' : '<p><a href="' + cfg.back + '" class="back">← Back</a></p><h1 class="sr-only">' + esc(cfg.title) + '</h1>') +
        '<p class="quiz-title">' + esc(cfg.title) + ' <span class="small muted">· ' + right + ' of ' + i + ' correct so far</span></p>' +
        questionHtml(item, i + 1, items.length, wasSeen[item.q.id] ? '' : ' · <span class="new-q">New</span>') +
        '<div class="row q-actions"><button class="btn primary" id="q-submit" disabled>Check answer</button></div>' +
        '<p class="small muted kbd-hint">Keys: A–D or 1–4 to choose, Enter to check and continue.</p>';
      if (item.q.caseId) stopCase = caseViewer(q$('.case-host'), item.q.caseId);
      var sub = q$('#q-submit');
      ctl = bindOptions(host, item, function (sel) { sub.disabled = sel.length !== item.q.ans.length; });
      sub.onclick = submit;
      if (inline && host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' });
      q$('#q-text').focus({ preventScroll: true });
    }
    function submit() {
      var item = items[i];
      if (answered) { i++; render(); return; }
      var sel = ctl.selected();
      if (sel.length !== item.q.ans.length) return;
      answered = true;
      var ok = showFeedback(host, item, sel, { noLessonLink: inline });
      if (ok) right++; else missed.push(item.q.id);
      TTStore.record(item.q.id, item.q.topic, ok, cfg.source);
      var sub = q$('#q-submit');
      sub.textContent = i + 1 < items.length ? 'Next question' : 'See your score';
      sub.disabled = false;
      sub.focus({ preventScroll: true });
    }
    function key(e) {
      if (e.target.closest && e.target.closest('input, select, textarea')) return;
      // Inline quizzes share the page with the lesson: only take keys while focus is in the quiz.
      if (inline && !host.contains(document.activeElement)) return;
      if (!q$('#q-submit')) return;
      var k = e.key.toUpperCase(), idx = 'ABCD'.indexOf(k);
      if (idx < 0 && '1234'.indexOf(e.key) >= 0) idx = +e.key - 1;
      if (idx >= 0 && !answered && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); ctl.toggle(idx); q$('#q-submit').disabled = ctl.selected().length !== items[i].q.ans.length; }
      else if (e.key === 'Enter' && (!e.target.closest('button, a') || e.target.closest('.opt'))) { e.preventDefault(); if (!q$('#q-submit').disabled) submit(); }
    }
    document.addEventListener('keydown', key);
    function cleanup() { document.removeEventListener('keydown', key); if (stopCase) stopCase(); }
    if (!inline) current = { cleanup: cleanup };

    function summary() {
      cleanup();
      var n = items.length, pct = n ? Math.round(100 * right / n) : 0;
      var fresh = items.filter(function (it) { return !wasSeen[it.q.id]; }).length;
      var src = cfg.source, tp = cfg.topic || null;
      TTStore.addQuiz({ at: Date.now(), src: src, topic: tp, right: right, n: n });
      if (tp && (src === 'topic' || src === 'topicall' || src === 'lesson')) TTStore.markLesson(tp, 'quiz');
      var hist = TTStore.load().quizzes.filter(function (r) { return r.src === src && r.topic === tp; }).slice(-6);
      var cov = cfg.scopeIds ? TTStore.coverage(cfg.scopeIds) : null;
      var H = inline ? 'h3' : 'h1';
      var html = '<' + H + ' class="score-head" tabindex="-1">Your score: ' + right + ' out of ' + n + '</' + H + '>' +
        '<div class="score-big ' + (pct >= 86 ? 'ok' : pct >= 70 ? 'mid' : 'bad') + '"><b>' + pct + '%</b><span>' +
        (pct >= 86 ? 'At or above the real pass mark (86%, which is 43 out of 50).' : 'The real test needs 86% (43 out of 50). ' + (pct >= 70 ? 'You are getting close.' : 'Read the notes again for the ones you missed.')) + '</span></div>';
      if (hist.length > 1) {
        html += '<p class="trend small">Your last ' + hist.length + ' scores here: ' + hist.map(function (r, k) {
          var p = Math.round(100 * r.right / r.n);
          return (k === hist.length - 1 ? '<b>' : '') + r.right + '/' + r.n + (k === hist.length - 1 ? '</b>' : '') + ' <span class="muted">(' + p + '%)</span>';
        }).join(' → ') + '</p>';
      }
      if (cov) {
        var unseen = cov.total - cov.seen;
        html += '<section class="card cov"><' + (inline ? 'h4' : 'h2') + '>Your progress in ' + esc(cfg.scopeName) + '</' + (inline ? 'h4' : 'h2') + '>' +
          '<p class="small">' + (fresh ? fresh + ' of these ' + n + ' questions were new to you. ' : 'No new questions this time. ') +
          'Seen <b>' + cov.seen + ' of ' + cov.total + '</b> · mastered <b>' + cov.mastered + '</b></p>' +
          '<div class="cov-bar" role="img" aria-label="' + cov.seen + ' of ' + cov.total + ' seen, ' + cov.mastered + ' mastered"><span class="m" style="width:' + (100 * cov.mastered / (cov.total || 1)) + '%"></span><span class="s" style="width:' + (100 * (cov.seen - cov.mastered) / (cov.total || 1)) + '%"></span></div>' +
          '<p class="small muted">Mastered means you got it right the last two or more times you saw it.</p>' +
          '<p>' + (unseen > 0
            ? unseen + ' question' + (unseen === 1 ? '' : 's') + ' you have not seen yet. Each new quiz brings some in, along with any you missed, until you have seen them all.'
            : cov.mastered >= 0.9 * cov.total
              ? 'You have seen every question and mastered nearly all of them. Keep this fresh with mixed practice and mock tests.'
              : 'You have seen every question. Keep going: missed questions come back until you get them right, and right answers come back after longer gaps to check you still know them.') + '</p></section>';
      }
      if (missed.length) {
        html += '<section class="card"><' + (inline ? 'h4' : 'h2') + '>Questions you missed</' + (inline ? 'h4' : 'h2') + '><p class="small">They come back in your next quiz, and again on later days until you get them right.</p><ul class="missed">' + missed.map(function (id) {
          var q = BYID[id];
          return '<li><b>' + esc(q.q) + '</b><br>Answer: ' + q.ans.map(function (a) { return q.signOpts ? esc(TTSigns.byId[q.opts[a].t].name) : esc(q.opts[a].t); }).join(' and ') + '<br><span class="small">' + esc(q.opts[q.ans[0]].why) + '</span>' +
            (inline ? '' : '<br><a class="small" href="#/learn/' + q.topic + '">Revise this in the ' + esc(topicTitle(q.topic)) + ' lesson</a>') + '</li>';
        }).join('') + '</ul></section>';
      }
      html += '<div class="row">' + (cfg.again ? '<button class="btn primary" type="button" data-a="again">' + (inline ? 'Take another quiz' : 'Another quiz like this') + '</button>' : '') +
        (missed.length && !inline ? '<a class="btn" href="#/quiz/review">Review missed questions</a>' : '') +
        (inline ? '' : '<a class="btn" href="#/practice">Practice menu</a><a class="btn" href="' + cfg.back + '">Back</a>') + '</div>';
      host.innerHTML = html;
      var again = q$('[data-a="again"]');
      if (again) again.onclick = function () { cfg.again(); };
      if (inline && host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' });
      q$('.score-head').focus({ preventScroll: inline });
    }
    render();
    return cleanup;
  }

  /* ---------- account and sync ---------- */
  function account() {
    var st = window.TTSync ? TTSync.state() : { status: 'off' };
    var when = st.lastSync ? new Date(st.lastSync).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : null;
    var html = '<h1>Account</h1>';
    if (st.status === 'off') {
      html += '<p class="lede">Your progress is saved in this browser. Syncing across devices works on badoo.net.</p>';
    } else if (st.status === 'checking') {
      html += '<p class="lede">Checking whether you are signed in…</p>';
    } else if (!st.user) {
      html += '<p class="lede">Your progress is saved in this browser only. Sign in to keep it in step across your phone, tablet and computer.</p>' +
        '<section class="card"><h2>Sync with Google sign-in</h2><ul class="small">' +
        '<li>Optional. Everything works without it.</li>' +
        '<li>We store your name, email address and study progress, only so we can give your progress back on another device.</li>' +
        '<li>Sign-in is handled by Throughline, the coaching app on this site. It does not give you a Throughline account.</li>' +
        '<li>When you sign in, the progress on this device is added to your synced progress.</li>' +
        '<li>Until you choose to sign in, this course never contacts the sign-in service.</li></ul>' +
        '<div class="row"><a class="btn primary" data-signin href="' + esc(TTSync.signInUrl(lastPlace)) + '">Sign in with Google</a></div>' +
        '<p class="small muted"><a href="' + esc(TTSync.privacyUrl()) + '" target="_blank" rel="noopener">Privacy policy</a></p></section>' +
        (st.error ? '<p class="small bad">' + esc(st.error) + '</p>' : '');
    } else {
      html += '<p class="lede">Signed in as <b>' + esc(st.user.email || st.user.name || 'you') + '</b>. Your progress syncs across the devices where you sign in.</p>' +
        '<section class="card"><h2>Sync</h2><p>' +
        (st.status === 'syncing' ? 'Syncing…' : st.status === 'error' ? '<span class="bad">Last sync failed: ' + esc(st.error || '') + '</span>' : 'Synced' + (when ? ' at ' + when : '') + '.') +
        '</p><div class="row"><button class="btn" type="button" id="ac-sync">Sync now</button>' +
        '<a class="btn" href="' + esc(TTSync.accountUrl()) + '">Sign out</a></div>' +
        '<p class="small muted">Signing out keeps your progress on this device.</p></section>';
    }
    html += '<section class="card"><h2>Your data</h2><div class="row"><button class="btn" type="button" id="ac-dl">Download my progress</button></div>' +
      '<p class="small muted">A JSON file of everything this course has saved about your study.</p>' +
      (st.user ? '<div class="row"><button class="btn" type="button" id="ac-del">Delete synced progress</button>' +
        (st.user.learner ? '<button class="btn" type="button" id="ac-delacct">Delete my sign-in and synced progress</button>' : '') + '</div>' +
        '<p class="small muted">Deleting synced progress keeps the copy on this device. ' +
        (st.user.learner ? 'Deleting your sign-in also signs you out.' : 'Your sign-in is a Throughline account: delete it in Throughline\'s settings.') + '</p><p class="small" id="ac-msg" role="status"></p>' : '') +
      '</section>';
    view.innerHTML = html;
    var signInLink = $('a.btn.primary[data-signin]');
    if (signInLink) signInLink.onclick = function () { TTSync.startSignIn(); };
    var msg = function (t) { var m = $('#ac-msg'); if (m) m.textContent = t; };
    if ($('#ac-sync')) $('#ac-sync').onclick = function () { TTSync.syncNow(); };
    $('#ac-dl').onclick = function () {
      var blob = new Blob([JSON.stringify(TTStore.load(), null, 1)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'theory-test-progress.json';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };
    if ($('#ac-del')) $('#ac-del').onclick = function () {
      if (!window.confirm('Delete your synced progress? The copy on this device stays.')) return;
      TTSync.pause();
      TTSync.deleteRemote().then(function () { msg('Synced progress deleted. If you stay signed in, this device\'s progress syncs again the next time you open the course.'); }, function (e) { msg(e.message); });
    };
    if ($('#ac-delacct')) $('#ac-delacct').onclick = function () {
      if (!window.confirm('Delete your sign-in and synced progress? You will be signed out. The copy on this device stays.')) return;
      TTSync.pause();
      TTSync.deleteRemote('account').then(function () { route(); }, function (e) { msg(e.message); });
    };
  }

  /* Header link shows the sync status. */
  function syncLabel(st) {
    var a = document.getElementById('tt-acct'); if (!a) return;
    a.hidden = st.status === 'off';
    a.textContent = st.user ? (st.status === 'error' ? 'Account (sync error)' : 'Account') : st.status === 'checking' ? 'Account' : 'Sign in';
  }
  if (window.TTSync) {
    syncLabel(TTSync.state());
    TTSync.onChange(function (st) {
      syncLabel(st);
      if ((location.hash || '').indexOf('#/account') === 0) account();
    });
  }
  /* Re-render after a sync brought in progress from another device, but only on
     overview pages: never in the middle of a quiz, mock test or lesson. */
  function refresh() {
    var h = (location.hash || '#/').slice(2).split('/');
    if (!h[0] || (h[0] === 'learn' && !h[1]) || h[0] === 'practice' || h[0] === 'account') route();
  }

  /* ---------- mock exam ---------- */
  function mockIntro() {
    var hist = TTStore.load().mocks.slice(-5).reverse();
    view.innerHTML = '<h1>Mock test</h1><p class="lede">50 questions in 57 minutes, like the real multiple-choice test. Three questions are about a video case study. You can flag questions, move freely between them and change answers. You see your score and explanations at the end.</p>' +
      '<div class="card"><ul><li>Pass mark: <b>43 out of 50</b>.</li><li>Questions come from all 14 topics.</li><li>The timer keeps running if you leave the page. Leaving this page ends the test.</li></ul><button class="btn primary" id="go">Start mock test</button></div>' +
      (hist.length ? '<div class="card"><h2>Recent mock tests</h2><ul class="plain">' + hist.map(function (m) { return '<li>' + new Date(m.at).toLocaleDateString('en-GB') + ': <b>' + m.score + '/50</b> ' + (m.score >= 43 ? '<span class="ok">pass</span>' : '<span class="bad">below pass mark</span>') + ' · ' + Math.round(m.secs / 60) + ' min</li>'; }).join('') + '</ul></div>' : '');
    $('#go').onclick = function () { runMock(); };
  }

  function buildMock() {
    var chosen = [];
    // Three from each topic (one sign picture question among the signs), then fill to 47.
    TOPICS.forEach(function (t) {
      var ids = shuffle(t.ids);
      if (t.id === 'signs') { var gen = /^signr?-/; var w = ids.filter(function (id) { return !gen.test(id); }); var p = ids.filter(function (id) { return gen.test(id); }); ids = [w[0], p[0], p[1]]; }
      chosen = chosen.concat(ids.slice(0, 3));
    });
    var extra = shuffle(POOL.filter(function (q) { return chosen.indexOf(q.id) < 0 && ['rules', 'safety-margins', 'vulnerable', 'hazard-awareness', 'motorway'].indexOf(q.topic) >= 0; }));
    chosen = chosen.concat(extra.slice(0, 47 - chosen.length).map(function (q) { return q.id; }));
    chosen = interleave(chosen);
    var c = TTClips.CASES[Math.floor(Math.random() * TTClips.CASES.length)];
    return chosen.concat(c.questions.map(function (q) { return q.id; }));
  }

  function runMock() {
    var items = buildMock().map(function (id) { return BYID[id]; }).map(prepare);
    var ans = items.map(function () { return []; }), flag = items.map(function () { return false; });
    var i = 0, startAt = Date.now(), LIMIT = 57 * 60, timer = null, ctl = null, stopCase = null, finished = false;
    function left() { return Math.max(0, LIMIT - Math.floor((Date.now() - startAt) / 1000)); }
    function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function tick() {
      var el = $('#mock-time'); var s = left();
      if (el) { el.textContent = fmt(s); el.classList.toggle('low', s < 300); }
      if (s <= 0 && !finished) finish(true);
    }
    timer = setInterval(tick, 1000);
    function render() {
      if (stopCase) { stopCase(); stopCase = null; }
      var item = items[i];
      view.innerHTML = '<div class="mock-bar"><span>Mock test</span><span>Time left <b id="mock-time">' + fmt(left()) + '</b></span><span>' + ans.filter(function (a) { return a.length; }).length + '/50 answered</span></div>' +
        '<h1 class="sr-only">Mock test question ' + (i + 1) + '</h1>' +
        questionHtml(item, i + 1, items.length, item.q.caseId ? ' · Case study' : '') +
        '<div class="row q-actions"><button class="btn" id="m-prev"' + (i === 0 ? ' disabled' : '') + '>← Previous</button>' +
        '<button class="btn" id="m-flag" aria-pressed="' + flag[i] + '">' + (flag[i] ? '⚑ Flagged' : '⚐ Flag') + '</button>' +
        '<button class="btn primary" id="m-next">' + (i < items.length - 1 ? 'Next →' : 'Review answers') + '</button>' +
        '<button class="btn" id="m-review">Review</button></div>' +
        '<p class="small muted kbd-hint">Keys: A–D to choose, F to flag, ← and → to move.</p>';
      if (item.q.caseId) stopCase = caseViewer($('.case-host'), item.q.caseId);
      ctl = bindOptions(view, item, function (sel) { ans[i] = sel; });
      ans[i].forEach(function (oi) { var b = view.querySelector('.opt[data-oi="' + oi + '"]'); if (b) b.setAttribute('aria-pressed', 'true'); });
      $('#m-prev').onclick = function () { if (i > 0) { i--; render(); } };
      $('#m-next').onclick = function () { if (i < items.length - 1) { i++; render(); } else review(); };
      $('#m-flag').onclick = function () { flag[i] = !flag[i]; render(); $('#m-flag').focus(); };
      $('#m-review').onclick = review;
      $('#q-text').focus({ preventScroll: true });
    }
    function review(filter) {
      if (stopCase) { stopCase(); stopCase = null; }
      var unanswered = ans.filter(function (a, k) { return a.length !== items[k].q.ans.length; }).length;
      view.innerHTML = '<div class="mock-bar"><span>Review</span><span>Time left <b id="mock-time">' + fmt(left()) + '</b></span><span>' + (50 - unanswered) + '/50 answered</span></div>' +
        '<h1>Review your answers</h1><p>Select a number to go to that question. ' + flag.filter(Boolean).length + ' flagged, ' + unanswered + ' not fully answered.</p>' +
        '<div class="row"><button class="btn small" data-f="all">Review all</button><button class="btn small" data-f="flag">Review flagged</button><button class="btn small" data-f="open">Review incomplete</button></div>' +
        '<div class="grid50">' + items.map(function (it, k) {
          var done = ans[k].length === it.q.ans.length;
          if (filter === 'flag' && !flag[k]) return '';
          if (filter === 'open' && done) return '';
          return '<button class="g-cell' + (done ? ' done' : '') + (flag[k] ? ' flagged' : '') + '" data-k="' + k + '" aria-label="Question ' + (k + 1) + (done ? ', answered' : ', not answered') + (flag[k] ? ', flagged' : '') + '">' + (k + 1) + (flag[k] ? '⚑' : '') + '</button>';
        }).join('') + '</div>' +
        '<div class="row"><button class="btn primary" id="m-end">End test and see results</button></div>';
      $$('[data-k]').forEach(function (b) { b.onclick = function () { i = +b.getAttribute('data-k'); render(); }; });
      $$('[data-f]').forEach(function (b) { b.onclick = function () { review(b.getAttribute('data-f')); }; });
      $('#m-end').onclick = function () {
        if (unanswered && !window.confirm(unanswered + ' question' + (unanswered === 1 ? ' is' : 's are') + ' not fully answered. End the test anyway?')) return;
        finish(false);
      };
      var h = view.querySelector('h1'); h.setAttribute('tabindex', '-1'); h.focus();
    }
    function key(e) {
      if (finished || !$('#m-next')) return;
      if (e.target.closest && e.target.closest('input, select, textarea')) return;
      var k = e.key.toUpperCase(), idx = 'ABCD'.indexOf(k);
      if (idx < 0 && '1234'.indexOf(e.key) >= 0) idx = +e.key - 1;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (idx >= 0) { e.preventDefault(); ctl.toggle(idx); }
      else if (k === 'F') { e.preventDefault(); $('#m-flag').click(); }
      else if (e.key === 'ArrowRight' && !e.target.closest('.opts')) { e.preventDefault(); $('#m-next').click(); }
      else if (e.key === 'ArrowLeft' && !e.target.closest('.opts')) { e.preventDefault(); $('#m-prev').click(); }
    }
    document.addEventListener('keydown', key);
    var warn = function (e) { if (!finished) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    current = { cleanup: function () { clearInterval(timer); document.removeEventListener('keydown', key); window.removeEventListener('beforeunload', warn); if (stopCase) stopCase(); } };
    function finish(timeUp) {
      finished = true;
      clearInterval(timer);
      if (stopCase) { stopCase(); stopCase = null; }
      var correct = 0, byTopic = {}, wrong = [];
      items.forEach(function (it, k) {
        var ok = isRight(it.q, ans[k]);
        if (ok) correct++; else wrong.push(k);
        var tp = it.q.caseId ? 'case' : it.q.topic;
        byTopic[tp] = byTopic[tp] || [0, 0]; byTopic[tp][1]++; if (ok) byTopic[tp][0]++;
        TTStore.record(it.q.id, it.q.topic, ok, 'mock');
      });
      var secs = Math.min(LIMIT, Math.round((Date.now() - startAt) / 1000));
      TTStore.addMock({ at: Date.now(), score: correct, secs: secs });
      var pass = correct >= 43;
      view.innerHTML = '<h1>Mock test result: ' + correct + ' / 50</h1>' +
        (timeUp ? '<p class="bad">Time ran out.</p>' : '') +
        '<p class="result ' + (pass ? 'ok' : 'bad') + '">' + (pass ? 'Pass. The pass mark is 43.' : 'Below the pass mark of 43.') + ' Time used: ' + fmt(secs) + '.</p>' +
        '<section class="card"><h2>By topic</h2><table class="facts"><thead><tr><th>Topic</th><th>Correct</th></tr></thead><tbody>' +
        Object.keys(byTopic).map(function (tp) { return '<tr><td>' + (tp === 'case' ? 'Video case study' : esc(topicTitle(tp))) + '</td><td>' + byTopic[tp][0] + ' / ' + byTopic[tp][1] + '</td></tr>'; }).join('') + '</tbody></table></section>' +
        (wrong.length ? '<section class="card"><h2>Explanations for the ' + wrong.length + ' you got wrong</h2><div id="wrongs"></div><p class="small">These are now due for review.</p><a class="btn primary" href="#/quiz/review">Review them now</a></section>' : '') +
        '<div class="row"><a class="btn" href="#/mock">Mock test menu</a><a class="btn" href="#/">Dashboard</a></div>';
      var box = $('#wrongs');
      if (box) wrong.forEach(function (k) {
        var d = document.createElement('div'); d.className = 'q-card review';
        d.innerHTML = '<p class="small muted">Question ' + (k + 1) + ' · ' + esc(items[k].q.caseId ? 'Video case study' : topicTitle(items[k].q.topic)) + '</p><h3>' + esc(items[k].q.q) + '</h3>' + (items[k].q.sign ? signHtml(items[k].q.sign) : '') +
          '<div class="opts' + (items[k].q.signOpts ? ' opts-img' : '') + '">' + items[k].order.map(function (oi) { return '<button type="button" class="opt" data-oi="' + oi + '" aria-pressed="false"><span class="opt-t">' + optLabel(items[k].q, items[k].q.opts[oi]) + '</span></button>'; }).join('') + '</div><div class="q-feedback"></div>';
        box.appendChild(d);
        showFeedback(d, items[k], ans[k]);
      });
      var h = view.querySelector('h1'); h.setAttribute('tabindex', '-1'); h.focus();
    }
    render();
  }

  // Expose for testing.
  window.TTApp = { POOL: POOL, CASEQ: CASEQ, buildMock: buildMock, pickMixed: pickMixed, pickRotation: pickRotation, studiedTopics: studiedTopics, route: route, refresh: refresh };
  route();
})();
