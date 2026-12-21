/* Progress storage, spaced repetition and readiness.
   Everything lives in one localStorage key. Every access is wrapped in
   try/catch so private browsing or a full quota never breaks the page. */
(function () {
  'use strict';
  var KEY = 'badoo.theoryTest.v1';
  var DAY = 86400000;
  // Leitner boxes: a correct answer moves a card up one box; a wrong answer
  // sends it back to box 0. Each box sets how long until the card is due.
  var INTERVALS = [0, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];

  function blank() {
    return { v: 1, cards: {}, log: [], mocks: [], hazard: [], lessons: {}, settings: {}, quizzes: [] };
  }

  var mem = null;

  function load() {
    if (mem) return mem;
    try {
      var raw = window.localStorage.getItem(KEY);
      mem = raw ? JSON.parse(raw) : blank();
      var b = blank();
      for (var k in b) if (!(k in mem)) mem[k] = b[k];
    } catch (e) {
      mem = blank();
    }
    return mem;
  }

  var saveListeners = [];
  function save(opts) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(mem));
    } catch (e) { /* storage unavailable: keep working in memory */ }
    if (!(opts && opts.silent)) saveListeners.forEach(function (f) { try { f(); } catch (e) {} });
  }
  /* Called after every change (sync.js uses it to schedule an upload). */
  function onSave(f) { saveListeners.push(f); }

  /* Combine two progress documents, e.g. this device's and the synced copy.
     Nothing is lost: for each question the more recent record wins, and the
     answer log and score histories are joined without duplicates. */
  function merge(a, b) {
    var out = blank(), k;
    a = a || blank(); b = b || blank();
    var ac = a.cards || {}, bc = b.cards || {};
    for (k in ac) out.cards[k] = ac[k];
    for (k in bc) if (!out.cards[k] || (bc[k].last || 0) > (out.cards[k].last || 0)) out.cards[k] = bc[k];
    function union(x, y, keyOf, cap) {
      var seen = {}, list = [];
      (x || []).concat(y || []).forEach(function (e) { var key = keyOf(e); if (!seen[key]) { seen[key] = 1; list.push(e); } });
      list.sort(function (p, q) { return (p.at || 0) - (q.at || 0); });
      return list.length > cap ? list.slice(-cap) : list;
    }
    out.log = union(a.log, b.log, function (e) { return e.id + '|' + e.at + '|' + e.ok; }, 3000);
    out.mocks = union(a.mocks, b.mocks, function (e) { return e.at + '|' + e.score; }, 50);
    out.hazard = union(a.hazard, b.hazard, function (e) { return e.at + '|' + e.score; }, 50);
    out.quizzes = union(a.quizzes, b.quizzes, function (e) { return e.at + '|' + e.src + '|' + e.right; }, 200);
    [a.lessons || {}, b.lessons || {}].forEach(function (ls) {
      for (var t in ls) {
        var dst = out.lessons[t] = out.lessons[t] || {};
        for (var w in ls[t]) if (!(dst[w] >= ls[t][w])) dst[w] = ls[t][w];
      }
    });
    out.settings = Object.assign({}, b.settings || {}, a.settings || {});
    return out;
  }
  /* Replace this device's progress (after merging with the synced copy). */
  function replace(data) {
    var b = blank();
    for (var k in b) if (!(k in data)) data[k] = b[k];
    mem = data;
    save({ silent: true });
  }
  /* The document to upload: the answer log trimmed to the latest 1,000. */
  function snapshot() {
    var s = load(), c = JSON.parse(JSON.stringify(s));
    if (c.log.length > 1000) c.log = c.log.slice(-1000);
    return c;
  }

  function now() { return Date.now(); }

  /* Record one answer to a question (or flashcard) and reschedule it. */
  function record(id, topic, correct, source) {
    var s = load();
    var c = s.cards[id] || { box: 0, due: 0, seen: 0, right: 0, wrong: 0, topic: topic };
    c.topic = topic;
    c.seen++;
    if (correct) {
      c.right++;
      c.box = Math.min(c.box + 1, INTERVALS.length - 1);
    } else {
      c.wrong++;
      c.box = 0;
    }
    c.last = now();
    c.lastOk = !!correct;
    c.due = now() + (correct ? INTERVALS[c.box] : 0);
    s.cards[id] = c;
    s.log.push({ id: id, t: topic, ok: correct ? 1 : 0, at: c.last, src: source || 'q' });
    if (s.log.length > 3000) s.log = s.log.slice(-3000);
    save();
    return c;
  }

  /* Cards that were answered before and are due again. Missed cards
     (box 0) are always due, so they come back in the same session. */
  function dueIds(filterTopic) {
    var s = load(), t = now(), out = [];
    for (var id in s.cards) {
      var c = s.cards[id];
      if (filterTopic && c.topic !== filterTopic) continue;
      if (c.due <= t) out.push(id);
    }
    // Most overdue and lowest box first.
    out.sort(function (a, b) {
      var A = s.cards[a], B = s.cards[b];
      return (A.box - B.box) || (A.due - B.due);
    });
    return out;
  }

  function card(id) { return load().cards[id]; }

  /* Per-topic stats: coverage, recent accuracy, mastery. */
  function topicStats(topicId, idsInTopic) {
    var s = load();
    var seen = 0, mastered = 0;
    idsInTopic.forEach(function (id) {
      var c = s.cards[id];
      if (!c) return;
      seen++;
      if (c.box >= 2) mastered++;
    });
    var recent = s.log.filter(function (e) { return e.t === topicId && e.src !== 'flash'; }).slice(-20);
    var acc = recent.length ? recent.reduce(function (a, e) { return a + e.ok; }, 0) / recent.length : null;
    var total = idsInTopic.length || 1;
    var coverage = seen / total;
    // Mastery mixes "have I seen and kept these?" with "am I right lately?".
    var mastery = acc === null ? 0 : Math.round(100 * (0.5 * (mastered / total) + 0.5 * acc * Math.min(1, coverage * 2)));
    return { seen: seen, total: idsInTopic.length, mastered: mastered, recentAcc: acc, recentN: recent.length, coverage: coverage, mastery: mastery };
  }

  /* How much of a set of questions the learner has covered. A question is
     "mastered" when it was answered right the last two or more times. */
  function coverage(ids) {
    var s = load(), seen = 0, mastered = 0;
    ids.forEach(function (id) { var c = s.cards[id]; if (!c) return; seen++; if (c.box >= 2) mastered++; });
    return { seen: seen, mastered: mastered, total: ids.length };
  }
  function addQuiz(result) { var s = load(); s.quizzes.push(result); if (s.quizzes.length > 200) s.quizzes.shift(); save(); }

  function addMock(result) { var s = load(); s.mocks.push(result); if (s.mocks.length > 50) s.mocks.shift(); save(); }
  function addHazard(result) { var s = load(); s.hazard.push(result); if (s.hazard.length > 50) s.hazard.shift(); save(); }
  function markLesson(topicId, what) {
    var s = load();
    var l = s.lessons[topicId] || {};
    l[what] = now();
    s.lessons[topicId] = l;
    save();
  }
  function setting(k, v) {
    var s = load();
    if (arguments.length > 1) { s.settings[k] = v; save(); }
    return s.settings[k];
  }
  function reset() { mem = blank(); save(); }

  /* Readiness: weighted blend of evidence that the learner would pass.
     It is a study guide, not a prediction DVSA makes. */
  function readiness(topicsWithIds) {
    var s = load();
    var parts = [];
    var stats = topicsWithIds.map(function (t) { return { t: t, st: topicStats(t.id, t.ids) }; });
    var avgMastery = stats.reduce(function (a, x) { return a + x.st.mastery; }, 0) / (stats.length || 1);
    var weakest = stats.slice().sort(function (a, b) { return a.st.mastery - b.st.mastery; })[0];
    var lastMocks = s.mocks.slice(-3);
    var mockAvg = lastMocks.length ? lastMocks.reduce(function (a, m) { return a + m.score; }, 0) / lastMocks.length : null;
    var lastHp = s.hazard.filter(function (h) { return h.full; }).slice(-3);
    var hpAvg = lastHp.length ? lastHp.reduce(function (a, h) { return a + h.score; }, 0) / lastHp.length : null;

    var mockPart = mockAvg === null ? 0 : Math.max(0, Math.min(1, (mockAvg - 30) / (47 - 30)));
    var hpPart = hpAvg === null ? 0 : Math.max(0, Math.min(1, (hpAvg - 30) / (55 - 30)));
    var score = Math.round(100 * (0.4 * (avgMastery / 100) + 0.35 * mockPart + 0.25 * hpPart));

    if (mockAvg === null) parts.push('Take a full mock test to measure your multiple-choice score.');
    else if (mockAvg < 43) parts.push('Your recent mock average is ' + mockAvg.toFixed(1) + '/50. The pass mark is 43.');
    else parts.push('Your recent mock average is ' + mockAvg.toFixed(1) + '/50, above the pass mark of 43.');
    if (hpAvg === null) parts.push('Do a full 14-clip hazard perception test.');
    else if (hpAvg < 44) parts.push('Your recent hazard perception average is ' + Math.round(hpAvg) + '/75. The pass mark is 44.');
    else parts.push('Your recent hazard perception average is ' + Math.round(hpAvg) + '/75, above the pass mark of 44.');
    if (weakest && weakest.st.mastery < 70) parts.push('Weakest topic: ' + weakest.t.title + ' (' + weakest.st.mastery + '% mastery).');
    var due = dueIds().length;
    if (due) parts.push(due + ' question' + (due === 1 ? ' is' : 's are') + ' due for review.');

    var label = score >= 80 && mockAvg !== null && mockAvg >= 45 && hpAvg !== null && hpAvg >= 50 ? 'Ready to book'
      : score >= 55 ? 'Getting close' : score >= 25 ? 'Building up' : 'Just starting';
    return { score: score, label: label, notes: parts, mockAvg: mockAvg, hpAvg: hpAvg, avgMastery: Math.round(avgMastery) };
  }

  window.TTStore = {
    load: load, save: save, record: record, dueIds: dueIds, card: card,
    topicStats: topicStats, coverage: coverage, addQuiz: addQuiz, addMock: addMock, addHazard: addHazard,
    markLesson: markLesson, setting: setting, reset: reset, readiness: readiness, DAY: DAY,
    onSave: onSave, merge: merge, replace: replace, snapshot: snapshot
  };
})();
