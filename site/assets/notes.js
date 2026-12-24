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
  var links = [].slice.call(document.querySelectorAll('#pagetopics a'));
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
