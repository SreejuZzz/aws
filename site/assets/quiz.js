/* Quiz engine for the Synnefo AWS SAA-C03 notes.
   - Practice mode: <div class="quiz" data-group="compute"></div> on a notes page.
   - Mock exam:     <div id="mock"></div> on mock-exam.html.
   Questions come from window.SAA_Q (assets/questions-*.js). No external libraries. */
(function () {
  'use strict';
  var Q = window.SAA_Q || [];
  var DOMAINS = { 1: 'Secure', 2: 'Resilient', 3: 'High-performing', 4: 'Cost-optimized' };
  var PASS = 72; // AWS pass mark is a scaled 720/1000; 72% is a practical guide, not an exact conversion.
  var KEY = 'synnefo-saa-quiz-v1';

  /* ---------- small helpers ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffled(arr, rand) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sameSet(a, b) { if (a.length !== b.length) return false; var s = a.slice().sort().join(','); return s === b.slice().sort().join(','); }
  /* option order for a question: list of original indexes, shuffled by a seed */
  function order(q, seed) { return shuffled(q.o.map(function (_, i) { return i; }), rng(hash(q.id + ':' + seed))); }
  var LET = 'ABCDE';

  /* ---------- one question card (shared by both modes) ---------- */
  function questionCard(q, num, opts) {
    var multi = q.a.length > 1;
    var card = el('div', 'qcard');
    var head = el('div', 'qhead');
    head.appendChild(el('span', 'qnum', 'Q' + num));
    head.appendChild(el('span', 'qdom d' + q.d, 'Domain ' + q.d + ' · ' + DOMAINS[q.d]));
    if (multi) head.appendChild(el('span', 'qmulti', 'Choose ' + (q.a.length === 2 ? 'TWO' : q.a.length)));
    card.appendChild(head);
    card.appendChild(el('p', 'qtext', q.q));
    var list = el('div', 'qopts');
    list.setAttribute('role', multi ? 'group' : 'radiogroup');
    var name = 'q_' + q.id + '_' + (opts.scope || 'p');
    opts.order.forEach(function (orig, pos) {
      var lab = el('label', 'qopt');
      var inp = document.createElement('input');
      inp.type = multi ? 'checkbox' : 'radio';
      inp.name = name;
      inp.value = String(orig);
      if (opts.selected && opts.selected.indexOf(orig) !== -1) inp.checked = true;
      inp.addEventListener('change', function () {
        if (!multi) return opts.onPick && opts.onPick(read());
        var picked = read();
        if (picked.length > q.a.length) { inp.checked = false; return; } // can't tick more than required
        if (opts.onPick) opts.onPick(read());
      });
      lab.appendChild(inp);
      lab.appendChild(el('span', 'qlet', LET[pos]));
      lab.appendChild(el('span', 'qotext', q.o[orig]));
      list.appendChild(lab);
    });
    card.appendChild(list);
    function read() {
      return [].slice.call(list.querySelectorAll('input:checked')).map(function (i) { return Number(i.value); });
    }
    function reveal(picked) {
      var ok = sameSet(picked, q.a);
      [].forEach.call(list.querySelectorAll('.qopt'), function (lab) {
        var v = Number(lab.querySelector('input').value);
        lab.classList.toggle('right', q.a.indexOf(v) !== -1);
        lab.classList.toggle('wrong', picked.indexOf(v) !== -1 && q.a.indexOf(v) === -1);
        lab.querySelector('input').disabled = true;
      });
      var fb = el('div', 'qfb ' + (ok ? 'ok' : 'no'));
      fb.appendChild(el('b', '', ok ? 'Correct.' : (picked.length ? 'Not quite.' : 'Not answered.')));
      var right = opts.order.map(function (orig, pos) { return q.a.indexOf(orig) !== -1 ? LET[pos] : null; }).filter(Boolean).join(' and ');
      fb.appendChild(el('span', 'qans', ' Answer: ' + right + '. '));
      fb.appendChild(el('span', '', q.x));
      card.appendChild(fb);
      card.classList.add(ok ? 'is-ok' : 'is-no');
      return ok;
    }
    return { node: card, read: read, reveal: reveal };
  }

  /* ================= PRACTICE MODE (on notes pages) ================= */
  function practice(box) {
    var group = box.dataset.group;
    var qs = Q.filter(function (q) { return q.g === group; });
    if (!qs.length) { box.textContent = 'No questions yet.'; return; }
    var state = load(); state.p = state.p || {};
    var bar = el('div', 'qbar');
    var score = el('span', 'qscore');
    var reset = el('button', 'qbtn ghost', 'Reset answers');
    reset.type = 'button';
    bar.appendChild(score); bar.appendChild(reset);
    box.appendChild(bar);
    var cards = [];
    qs.forEach(function (q, i) {
      var saved = state.p[q.id];
      var c = questionCard(q, i + 1, { order: order(q, 'practice'), selected: saved ? saved.pick : null, scope: 'p' });
      var check = el('button', 'qbtn', 'Check answer'); check.type = 'button';
      check.addEventListener('click', function () {
        var picked = c.read();
        if (!picked.length) { check.textContent = 'Pick an answer first'; setTimeout(function () { check.textContent = 'Check answer'; }, 1400); return; }
        if (q.a.length > 1 && picked.length < q.a.length) { check.textContent = 'Choose ' + q.a.length + ' answers'; setTimeout(function () { check.textContent = 'Check answer'; }, 1400); return; }
        var ok = c.reveal(picked); check.remove();
        state.p[q.id] = { pick: picked, ok: ok }; save(state); tally();
      });
      c.node.appendChild(check);
      if (saved) { c.reveal(saved.pick); check.remove(); }
      box.appendChild(c.node); cards.push(c);
    });
    function tally() {
      var done = 0, ok = 0;
      qs.forEach(function (q) { var s = state.p[q.id]; if (s) { done++; if (s.ok) ok++; } });
      score.textContent = ok + ' correct of ' + done + ' answered · ' + qs.length + ' questions';
    }
    reset.addEventListener('click', function () {
      qs.forEach(function (q) { delete state.p[q.id]; }); save(state);
      box.innerHTML = ''; practice(box);
    });
    tally();
  }

  /* ================= MOCK EXAM ================= */
  function fmt(sec) { sec = Math.max(0, sec | 0); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  function mock(root) {
    var state = load();
    function intro() {
      root.innerHTML = '';
      var wrap = el('div', 'mintro');
      wrap.appendChild(el('h2', '', 'Choose how to practise'));
      var grid = el('div', 'mmodes');
      grid.appendChild(modeCard('Full mock exam', '65 questions · 130 minutes · weighted like the real exam (30 / 26 / 24 / 20 %). Answers and explanations at the end.', 'Start mock exam', function () { start('mock'); }));
      grid.appendChild(modeCard('Quick mixed quiz', '20 random questions from all the notes pages and the "Also on the exam" page. No timer.', 'Start quick quiz', function () { start('quick'); }));
      wrap.appendChild(grid);
      if (state.m && state.m.active) {
        var resume = el('div', 'alert info');
        resume.appendChild(el('b', '', 'You have an unfinished attempt'));
        var rb = el('button', 'qbtn', 'Resume it'); rb.type = 'button';
        rb.addEventListener('click', function () { run(state.m); });
        resume.appendChild(rb);
        wrap.insertBefore(resume, grid);
      }
      if (state.history && state.history.length) {
        var h = el('div', 'mhist');
        h.appendChild(el('h3', '', 'Your recent results (this browser)'));
        state.history.slice(-5).reverse().forEach(function (r) {
          h.appendChild(el('div', 'mhrow', r.when + ' · ' + (r.mode === 'mock' ? 'Mock exam' : 'Quick quiz') + ' · ' + r.pct + '% (' + r.ok + '/' + r.n + ')'));
        });
        wrap.appendChild(h);
      }
      root.appendChild(wrap);
    }
    function modeCard(title, text, btn, fn) {
      var c = el('div', 'mmode');
      c.appendChild(el('h3', '', title)); c.appendChild(el('p', '', text));
      var b = el('button', 'qbtn', btn); b.type = 'button'; b.addEventListener('click', fn); c.appendChild(b);
      return c;
    }
    function start(mode) {
      var seed = Date.now() % 1000000;
      var rand = rng(seed);
      var pool = mode === 'mock' ? Q.filter(function (q) { return q.g === 'mock'; }) : shuffled(Q.filter(function (q) { return q.g !== 'mock'; }), rand).slice(0, 20);
      var ids = shuffled(pool, rand).map(function (q) { return q.id; });
      state.m = { active: true, mode: mode, seed: seed, ids: ids, ans: {}, flag: {}, cur: 0, started: Date.now(), limit: mode === 'mock' ? 130 * 60 : 0 };
      save(state); run(state.m);
    }
    function run(m) {
      var byId = {}; Q.forEach(function (q) { byId[q.id] = q; });
      var qs = m.ids.map(function (id) { return byId[id]; }).filter(Boolean);
      var timerId = null;
      root.innerHTML = '';
      var top = el('div', 'mtop');
      var pos = el('span', 'mpos'); var tm = el('span', 'mtime');
      var submit = el('button', 'qbtn warn', 'Finish & score'); submit.type = 'button';
      top.appendChild(pos); top.appendChild(tm); top.appendChild(submit);
      var navGrid = el('div', 'mgrid');
      var stage = el('div', 'mstage');
      var ctrl = el('div', 'mctrl');
      var prev = el('button', 'qbtn ghost', '← Previous'); prev.type = 'button';
      var flag = el('button', 'qbtn ghost', '⚑ Flag for review'); flag.type = 'button';
      var next = el('button', 'qbtn', 'Next →'); next.type = 'button';
      ctrl.appendChild(prev); ctrl.appendChild(flag); ctrl.appendChild(next);
      var confirmBox = el('div', 'mconfirm hidden');
      root.appendChild(top); root.appendChild(navGrid); root.appendChild(stage); root.appendChild(ctrl); root.appendChild(confirmBox);

      qs.forEach(function (q, i) {
        var b = el('button', 'mcell', String(i + 1)); b.type = 'button';
        b.setAttribute('aria-label', 'Go to question ' + (i + 1));
        b.addEventListener('click', function () { m.cur = i; show(); });
        navGrid.appendChild(b);
      });
      function paintGrid() {
        [].forEach.call(navGrid.children, function (b, i) {
          var id = qs[i].id;
          b.classList.toggle('ans', !!(m.ans[id] && m.ans[id].length));
          b.classList.toggle('flag', !!m.flag[id]);
          b.classList.toggle('cur', i === m.cur);
        });
      }
      function show() {
        var q = qs[m.cur];
        stage.innerHTML = '';
        var c = questionCard(q, m.cur + 1, { order: order(q, m.seed), selected: m.ans[q.id] || [], scope: 'm', onPick: function (p) { m.ans[q.id] = p; save(state); paintGrid(); } });
        stage.appendChild(c.node);
        pos.textContent = 'Question ' + (m.cur + 1) + ' of ' + qs.length + ' · ' + Object.keys(m.ans).filter(function (k) { return m.ans[k].length; }).length + ' answered';
        prev.disabled = m.cur === 0; next.disabled = m.cur === qs.length - 1;
        flag.textContent = m.flag[q.id] ? '⚑ Flagged (click to unflag)' : '⚑ Flag for review';
        paintGrid(); save(state);
        stage.scrollIntoView({ block: 'nearest' });
      }
      prev.addEventListener('click', function () { if (m.cur > 0) { m.cur--; show(); } });
      next.addEventListener('click', function () { if (m.cur < qs.length - 1) { m.cur++; show(); } });
      flag.addEventListener('click', function () { var id = qs[m.cur].id; m.flag[id] = !m.flag[id]; save(state); show(); });
      submit.addEventListener('click', function () {
        var left = qs.filter(function (q) { return !(m.ans[q.id] && m.ans[q.id].length); }).length;
        var flagged = qs.filter(function (q) { return m.flag[q.id]; }).length;
        confirmBox.innerHTML = '';
        confirmBox.classList.remove('hidden');
        confirmBox.appendChild(el('p', '', left ? left + ' question(s) not answered' + (flagged ? ' and ' + flagged + ' flagged' : '') + '. Unanswered questions count as wrong, just like the real exam.' : (flagged ? flagged + ' question(s) still flagged. ' : '') + 'Ready to see your score?'));
        var yes = el('button', 'qbtn warn', 'Yes, score it'); yes.type = 'button';
        var no = el('button', 'qbtn ghost', 'Keep going'); no.type = 'button';
        yes.addEventListener('click', finish); no.addEventListener('click', function () { confirmBox.classList.add('hidden'); });
        confirmBox.appendChild(yes); confirmBox.appendChild(no);
        confirmBox.scrollIntoView({ block: 'nearest' });
      });
      function tick() {
        if (!m.limit) { tm.textContent = 'No time limit'; return; }
        var left = m.limit - (Date.now() - m.started) / 1000;
        tm.textContent = '⏱ ' + fmt(left) + ' left';
        tm.classList.toggle('low', left < 600);
        if (left <= 0) { finish(); }
      }
      function finish() {
        if (timerId) clearInterval(timerId);
        m.active = false; save(state);
        results(m, qs);
      }
      tick(); if (m.limit) timerId = setInterval(tick, 1000);
      show();
    }
    function results(m, qs) {
      root.innerHTML = '';
      var dom = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0] }, ok = 0;
      qs.forEach(function (q) { var good = sameSet(m.ans[q.id] || [], q.a); dom[q.d][1]++; if (good) { dom[q.d][0]++; ok++; } });
      var pct = Math.round(ok * 100 / qs.length);
      var when = new Date().toLocaleString();
      state.history = (state.history || []).concat([{ when: when, mode: m.mode, ok: ok, n: qs.length, pct: pct }]).slice(-20);
      save(state);
      var head = el('div', 'mres ' + (pct >= PASS ? 'pass' : 'fail'));
      head.appendChild(el('div', 'mbig', pct + '%'));
      var t = el('div', '');
      t.appendChild(el('h2', '', pct >= PASS ? 'Above the pass guide' : 'Below the pass guide'));
      t.appendChild(el('p', '', ok + ' of ' + qs.length + ' correct. Pass guide: ' + PASS + '% (AWS uses a scaled score; 720/1000 is the pass mark). Aim for 80%+ in practice before booking.'));
      head.appendChild(t); root.appendChild(head);
      var bars = el('div', 'mdoms');
      [1, 2, 3, 4].forEach(function (d) {
        if (!dom[d][1]) return;
        var p = Math.round(dom[d][0] * 100 / dom[d][1]);
        var row = el('div', 'mdom');
        row.appendChild(el('span', 'mdname', 'Domain ' + d + ' · ' + DOMAINS[d]));
        var track = el('span', 'mdtrack'); var fill = el('i', p >= PASS ? 'good' : 'weak'); fill.style.width = p + '%'; track.appendChild(fill);
        row.appendChild(track);
        row.appendChild(el('span', 'mdval', dom[d][0] + '/' + dom[d][1] + ' · ' + p + '%'));
        bars.appendChild(row);
      });
      root.appendChild(bars);
      var tools = el('div', 'mtools');
      var fAll = el('button', 'qbtn ghost', 'Show all'); var fWrong = el('button', 'qbtn ghost', 'Show only wrong'); var fFlag = el('button', 'qbtn ghost', 'Show flagged');
      var again = el('button', 'qbtn', 'Back to start');
      [fAll, fWrong, fFlag, again].forEach(function (b) { b.type = 'button'; tools.appendChild(b); });
      root.appendChild(tools);
      var list = el('div', 'mreview'); root.appendChild(list);
      function render(filter) {
        list.innerHTML = '';
        qs.forEach(function (q, i) {
          var picked = m.ans[q.id] || [];
          var good = sameSet(picked, q.a);
          if (filter === 'wrong' && good) return;
          if (filter === 'flag' && !m.flag[q.id]) return;
          var c = questionCard(q, i + 1, { order: order(q, m.seed), selected: picked, scope: 'r' + i });
          c.reveal(picked); list.appendChild(c.node);
        });
        if (!list.children.length) list.appendChild(el('p', 'mnone', 'Nothing to show for this filter.'));
      }
      fAll.addEventListener('click', function () { render('all'); });
      fWrong.addEventListener('click', function () { render('wrong'); });
      fFlag.addEventListener('click', function () { render('flag'); });
      again.addEventListener('click', function () { intro(); window.scrollTo(0, 0); });
      render('wrong');
      window.scrollTo(0, 0);
    }
    intro();
  }

  document.querySelectorAll('.quiz[data-group]').forEach(practice);
  var m = document.getElementById('mock');
  if (m) mock(m);
})();
