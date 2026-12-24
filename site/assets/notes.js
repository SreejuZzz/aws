(function () {
  /* ---------- safe storage ---------- */
  var KEY = 'synnefo-aws-saa-v2', store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  var page = document.body.dataset.page || 'home';

  /* ---------- build "On this page" side links from sections ---------- */
  var list = document.getElementById('pagetopics');
  if (list) {
    document.querySelectorAll('section[data-nav]').forEach(function (s) {
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.textContent = s.dataset.nav;
      if (s.dataset.tag) {
        var t = document.createElement('span');
        t.className = 'tag ' + s.dataset.tag;
        t.textContent = s.dataset.tag === 'core' ? 'CORE' : s.dataset.tag === 'light' ? 'LIGHT' : 'EXTRA';
        a.appendChild(t);
      }
      list.appendChild(a);
    });
  }

  /* ---------- right study rail (wide screens) ---------- */
  var WIDE = '(min-width: 1400px)';
  var wrap = document.querySelector('.wrap'), mainEl = document.querySelector('main');
  function mk(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }
  if (wrap && mainEl) {
    var rail = mk('aside', 'rail');
    rail.setAttribute('aria-label', 'Study panel');
    var hasLabs = !!document.querySelector('.lab:not([data-lab="clean"]) ol.steps');
    var hasQuiz = !!document.querySelector('.quiz[data-group]');

    if (hasLabs || hasQuiz) {
      var pc = mk('div', 'rcard');
      pc.appendChild(mk('h4', '', 'Your progress here'));
      if (hasLabs) pc.appendChild(mk('div', 'rmeter', '<div class="rrow"><span>Lab steps</span><b id="rlab">0 / 0</b></div><div class="bar"><i id="rlabbar"></i></div>'));
      if (hasQuiz) pc.appendChild(mk('div', 'rmeter', '<div class="rrow"><span>Questions</span><b id="rq">0 / 0</b></div><div class="bar q"><i id="rqbar"></i></div><div class="rsub" id="rqsub"></div>'));
      rail.appendChild(pc);
    }

    var tocLinks = list ? list.querySelectorAll('a') : [];
    if (tocLinks.length > 1) {
      var tc = mk('div', 'rcard rtoc');
      tc.appendChild(mk('h4', '', 'On this page'));
      var nav = mk('nav'); nav.id = 'railtoc';
      tocLinks.forEach(function (a) { nav.appendChild(a.cloneNode(true)); });
      tc.appendChild(nav);
      rail.appendChild(tc);
    }

    var tips = [].slice.call(document.querySelectorAll('.exam'));
    if (tips.length) {
      var ec = mk('div', 'rcard');
      ec.appendChild(mk('h4', '', 'Revising?'));
      ec.appendChild(mk('p', 'rsub', tips.length + ' exam-pointer boxes on this page.'));
      var nb = mk('button', 'rbtn', 'Next exam pointer ↓'); nb.type = 'button';
      nb.addEventListener('click', function () {
        var y = 90, next = tips.filter(function (t) { return t.getBoundingClientRect().top > y + 4; })[0] || tips[0];
        window.scrollTo({ top: window.scrollY + next.getBoundingClientRect().top - y, behavior: 'smooth' });
        next.classList.remove('flash'); void next.offsetWidth; next.classList.add('flash');
      });
      ec.appendChild(nb);
      rail.appendChild(ec);
    }

    /* remember the last notes page, and show overall progress on the home page */
    var titleEl = document.querySelector('.hero h1');
    if (page !== 'home' && titleEl) { store.last = { page: page, title: titleEl.textContent }; save(); }
    if (page === 'home') {
      var qs = {}; try { qs = JSON.parse(localStorage.getItem('synnefo-saa-quiz-v1') || '{}'); } catch (e) { qs = {}; }
      var pr = qs.p || {}, ids = Object.keys(pr), okN = ids.filter(function (k) { return pr[k] && pr[k].ok; }).length;
      var stepsDone = Object.keys(store).filter(function (k) { return k.split(':').length === 3 && store[k] === true; }).length;
      var hist = qs.history || [], lastMock = hist.filter(function (r) { return r.mode === 'mock'; }).slice(-1)[0];
      var TOTAL_PRACTICE = 138;
      var hc = mk('div', 'rcard');
      hc.appendChild(mk('h4', '', 'Your progress'));
      hc.appendChild(mk('div', 'rmeter', '<div class="rrow"><span>Questions practised</span><b>' + ids.length + ' / ' + TOTAL_PRACTICE + '</b></div><div class="bar q"><i style="width:' + Math.min(100, ids.length * 100 / TOTAL_PRACTICE) + '%"></i></div><div class="rsub">' + (ids.length ? okN + ' correct · ' + Math.round(okN * 100 / ids.length) + '%' : 'Not started yet') + '</div>'));
      hc.appendChild(mk('div', 'rmeter', '<div class="rrow"><span>Lab steps ticked</span><b>' + stepsDone + '</b></div>'));
      hc.appendChild(mk('div', 'rmeter', '<div class="rrow"><span>Last full mock</span><b>' + (lastMock ? lastMock.pct + '%' : '—') + '</b></div>'));
      if (store.last && store.last.page) {
        var cont = mk('a', 'rbtn rgo');
        cont.textContent = 'Continue: ' + store.last.title + ' →';
        cont.href = store.last.page + '.html';
        hc.appendChild(cont);
      }
      rail.appendChild(hc);
      var sc = mk('div', 'rcard');
      sc.appendChild(mk('h4', '', 'Suggested order'));
      sc.appendChild(mk('ol', 'rsteps', '<li><a href="exam-guide.html">Read the exam guide</a></li><li><a href="index.html#rules">Set up your account safely</a></li><li><a href="compute.html">Work through groups 1–13</a>, labs and questions</li><li><a href="extras.html">Fill the gaps</a> (also on the exam)</li><li><a href="mock-exam.html">Take the mock exam</a>; aim for 80%+</li>'));
      rail.appendChild(sc);
    }

    var qc = mk('div', 'rcard');
    qc.appendChild(mk('h4', '', 'Exam prep'));
    var ql = mk('div', 'rlinks');
    var items = [];
    if (document.getElementById('practice')) items.push(['#practice', 'Practice questions on this page']);
    items.push(['mock-exam.html', 'Mock exam · 65 questions'], ['exam-guide.html#keywords', 'Keyword → answer cheat sheet'], ['exam-guide.html#domains', 'The 4 exam domains'], ['extras.html', 'Also on the exam']);
    items.forEach(function (it) {
      if (it[0].split('#')[0] === page + '.html') return;
      var a = mk('a', '', it[1] + '<span aria-hidden="true">→</span>'); a.href = it[0]; ql.appendChild(a);
    });
    qc.appendChild(ql);
    rail.appendChild(qc);

    wrap.appendChild(rail);
    wrap.classList.add('has-rail');

    /* on wide screens the left side is site navigation: open its menus */
    if (window.matchMedia && window.matchMedia(WIDE).matches) {
      document.querySelectorAll('.side details').forEach(function (d) { d.open = true; });
    }

    var updateRail = function () {
      var lab = document.getElementById('rlab');
      if (lab) {
        var steps = document.querySelectorAll('.lab:not([data-lab="clean"]) ol.steps>li:not(.sec)');
        var done = document.querySelectorAll('.lab:not([data-lab="clean"]) ol.steps>li.done:not(.sec)').length;
        lab.textContent = done + ' / ' + steps.length;
        document.getElementById('rlabbar').style.width = (steps.length ? done * 100 / steps.length : 0) + '%';
      }
      var rq = document.getElementById('rq');
      if (rq) {
        var cards = document.querySelectorAll('.quiz[data-group] .qcard');
        var ok = document.querySelectorAll('.quiz[data-group] .qcard.is-ok').length;
        var no = document.querySelectorAll('.quiz[data-group] .qcard.is-no').length;
        rq.textContent = (ok + no) + ' / ' + cards.length;
        document.getElementById('rqbar').style.width = (cards.length ? (ok + no) * 100 / cards.length : 0) + '%';
        document.getElementById('rqsub').textContent = (ok + no) ? ok + ' correct · ' + Math.round(ok * 100 / (ok + no)) + '%' : 'Not started yet';
      }
    };
    document.addEventListener('click', function () { setTimeout(updateRail, 0); });
    document.addEventListener('keydown', function () { setTimeout(updateRail, 0); });
    window.addEventListener('load', updateRail);
    setTimeout(updateRail, 0);
  }

  /* ---------- lab step ticking ---------- */
  var allSteps = [];
  document.querySelectorAll('.lab').forEach(function (lab) {
    var id = page + ':' + lab.dataset.lab;
    var steps = lab.querySelectorAll('ol.steps>li:not(.sec)');
    var cnt = lab.querySelector('.cnt');
    function count() {
      var d = lab.querySelectorAll('ol.steps>li.done').length;
      if (cnt) cnt.textContent = d + ' / ' + steps.length + ' steps done';
    }
    steps.forEach(function (li, i) {
      var k = id + ':' + i;
      allSteps.push(li);
      if (store[k]) li.classList.add('done');
      var n = li.querySelector('.n');
      if (!n) return;
      n.setAttribute('role', 'checkbox');
      n.setAttribute('tabindex', '0');
      n.setAttribute('aria-label', 'Mark step ' + (i + 1) + ' done');
      n.setAttribute('aria-checked', !!store[k]);
      function toggle() {
        li.classList.toggle('done');
        store[k] = li.classList.contains('done');
        n.setAttribute('aria-checked', store[k]);
        save(); count(); overall();
      }
      n.addEventListener('click', toggle);
      n.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); }
      });
    });
    count();
  });
  function overall() {
    var pct = document.getElementById('pct'), bar = document.getElementById('pbar');
    if (!pct) return;
    var d = allSteps.filter(function (s) { return s.classList.contains('done'); }).length;
    var p = allSteps.length ? Math.round(d * 100 / allSteps.length) : 0;
    pct.textContent = p + '%';
    bar.style.width = p + '%';
  }
  overall();

  /* ---------- copy buttons on code ---------- */
  document.querySelectorAll('pre').forEach(function (pre) {
    var text = pre.innerText;
    var b = document.createElement('button');
    b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy';
    b.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(text.trim()).then(function () {
        b.textContent = 'Copied';
        setTimeout(function () { b.textContent = 'Copy'; }, 1400);
      }, function () { b.textContent = 'Select & copy'; });
    });
    pre.appendChild(b);
  });

  /* ---------- scroll spy ---------- */
  var links = [].slice.call(document.querySelectorAll('#pagetopics a, #railtoc a'));
  if ('IntersectionObserver' in window && links.length) {
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-30% 0px -65% 0px' });
    document.querySelectorAll('section[data-nav]').forEach(function (s) { obs.observe(s); });
  }
  document.querySelectorAll('.side a').forEach(function (a) {
    a.addEventListener('click', function () { document.querySelector('.side').classList.remove('open'); });
  });
  var mb = document.querySelector('.menu');
  if (mb) mb.addEventListener('click', function () { document.querySelector('.side').classList.toggle('open'); });

  /* ---------- search filter ---------- */
  var q = document.getElementById('q');
  if (q) {
    q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase();
      document.querySelectorAll('section[data-topic], .gcard').forEach(function (s) {
        s.classList.toggle('hidden', !!v && s.innerText.toLowerCase().indexOf(v) === -1);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    });
  }
})();
