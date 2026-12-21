(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* ---------- loader ---------- */
  function ready() { body.classList.remove('is-loading'); }
  if (d.readyState !== 'loading') setTimeout(ready, 150);
  else d.addEventListener('DOMContentLoaded', function () { setTimeout(ready, 150); });
  setTimeout(ready, 1200); // never block

  /* ---------- split headings into words ---------- */
  d.querySelectorAll('.split').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach(function (w, i) {
      var outer = d.createElement('span'); outer.className = 'w';
      var inner = d.createElement('span'); inner.textContent = w; inner.style.setProperty('--i', i);
      outer.appendChild(inner); el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(d.createTextNode(' '));
    });
  });

  /* ---------- reveal on scroll ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  d.querySelectorAll('.reveal, .split, .skill-group, .tl-item').forEach(function (el) { io.observe(el); });

  /* ---------- nav state ---------- */
  var nav = d.getElementById('nav');
  var darkZones = d.querySelectorAll('.dark, .contact, .footer');
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 30);
    var onDark = false, probe = 40;
    darkZones.forEach(function (z) { var r = z.getBoundingClientRect(); if (r.top <= probe && r.bottom >= probe) onDark = true; });
    nav.classList.toggle('on-dark', onDark);
    timelineProgress();
    parallax(y);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- overlay menu ---------- */
  var btn = d.getElementById('menuBtn'), overlay = d.getElementById('overlay');
  function toggleMenu(force) {
    var open = typeof force === 'boolean' ? force : !body.classList.contains('menu-open');
    body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open);
    overlay.setAttribute('aria-hidden', !open);
    body.style.overflow = open ? 'hidden' : '';
  }
  if (btn) btn.addEventListener('click', function () { toggleMenu(); });
  d.querySelectorAll('[data-close]').forEach(function (a) { a.addEventListener('click', function () { toggleMenu(false); }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggleMenu(false); });

  /* ---------- local time pill ---------- */
  var tp = d.querySelector('.time-pill');
  if (tp) {
    var tz = tp.dataset.tz || undefined;
    var tEl = tp.querySelector('.js-time'), dEl = tp.querySelector('.js-date');
    var tick = function () {
      var now = new Date();
      try {
        tEl.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }).toLowerCase().replace(' ', '');
        dEl.textContent = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz });
      } catch (e) { tz = undefined; }
    };
    tick(); setInterval(tick, 15000);
  }

  /* ---------- hero glass card carousel ---------- */
  var card = d.getElementById('heroCard');
  if (card) {
    var slides = card.querySelectorAll('.gc-slide'), dots = card.querySelectorAll('.gc-dots i'), cur = 0, timer;
    var go = function (n) {
      slides[cur].classList.remove('on'); dots[cur].classList.remove('on');
      cur = (n + slides.length) % slides.length;
      slides[cur].classList.add('on'); dots[cur].classList.add('on');
    };
    var auto = function () { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 4000); };
    card.querySelector('.gc-next').addEventListener('click', function () { go(cur + 1); auto(); });
    card.querySelector('.gc-prev').addEventListener('click', function () { go(cur - 1); auto(); });
    if (slides.length > 1) auto();
  }

  /* ---------- hero parallax ---------- */
  var portrait = d.querySelector('.hero-portrait'), word = d.querySelector('.hero-word span'), blobs = d.querySelectorAll('.blob');
  var heroH = window.innerHeight;
  function parallax(y) {
    if (reduce || y > heroH * 1.2) return;
    if (portrait) portrait.style.translate = '0 ' + (y * 0.18) + 'px';
    if (word) word.style.transform = 'translateX(' + (-y * 0.25) + 'px)';
    blobs.forEach(function (b, i) { b.style.translate = '0 ' + (y * (i ? 0.35 : 0.12)) + 'px'; });
  }
  if (!reduce) {
    var hero = d.querySelector('.hero');
    if (hero) hero.addEventListener('mousemove', function (e) {
      var x = (e.clientX / window.innerWidth - 0.5), yy = (e.clientY / window.innerHeight - 0.5);
      blobs.forEach(function (b, i) { b.style.transform = 'translate(' + (x * (i ? -40 : 30)) + 'px,' + (yy * (i ? -30 : 24)) + 'px)'; });
    });
  }

  /* ---------- counters ---------- */
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      cio.unobserve(en.target);
      var el = en.target, raw = el.dataset.count, m = raw.match(/^([^\d]*)([\d.,]+)(.*)$/);
      if (!m || reduce) return;
      var target = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, t0 = null, dur = 1600;
      var step = function (ts) {
        if (!t0) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
        var v = (target * e).toFixed(dec);
        if (m[2].indexOf(',') > -1) v = Number(v).toLocaleString('en-US');
        el.textContent = m[1] + v + m[3];
        if (p < 1) requestAnimationFrame(step); else el.textContent = raw;
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  d.querySelectorAll('.count').forEach(function (el) { cio.observe(el); });

  /* ---------- filters ---------- */
  function filterGroup(btnSel, attr, itemSel, dataKey) {
    var btns = d.querySelectorAll(btnSel);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        var f = b.getAttribute(attr);
        d.querySelectorAll(itemSel).forEach(function (it) {
          var show = f === 'all' || it.dataset[dataKey] === f;
          it.classList.toggle('hide', !show);
          if (show) { it.classList.remove('in'); void it.offsetWidth; it.classList.add('in'); }
        });
      });
    });
  }
  filterGroup('[data-filter]', 'data-filter', '.work-card', 'cat');
  filterGroup('[data-tl]', 'data-tl', '.tl-item', 'kind');

  /* ---------- timeline progress line ---------- */
  var tl = d.querySelector('.timeline'), bar;
  if (tl) { bar = d.createElement('span'); bar.className = 'tl-progress'; tl.appendChild(bar); }
  function timelineProgress() {
    if (!tl) return;
    var r = tl.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.max(0, Math.min(1, (vh * 0.6 - r.top) / r.height));
    bar.style.height = (p * r.height) + 'px';
  }

  /* ---------- spotlight cards ---------- */
  d.querySelectorAll('.spot').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- magnetic buttons + custom cursor (fine pointers only) ---------- */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && !reduce) {
    d.querySelectorAll('.magnetic').forEach(function (m) {
      m.addEventListener('pointermove', function (e) {
        var r = m.getBoundingClientRect();
        m.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.25) + 'px)';
      });
      m.addEventListener('pointerleave', function () { m.style.transform = ''; });
    });
    var cur = d.querySelector('.cursor'), cx = 0, cy = 0, tx = 0, ty = 0;
    if (cur) {
      d.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; cur.style.opacity = 1; });
      d.addEventListener('pointerleave', function () { cur.style.opacity = 0; });
      (function loop() {
        cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
        cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
        requestAnimationFrame(loop);
      })();
      d.querySelectorAll('.work-card').forEach(function (a) {
        a.addEventListener('pointerenter', function () { cur.classList.add('big'); });
        a.addEventListener('pointerleave', function () { cur.classList.remove('big'); });
      });
    }
  }

  /* ---------- automation flow simulation ---------- */
  var flow = d.getElementById('flow');
  if (flow) {
    var nodes = flow.querySelectorAll('.node'), edges = flow.querySelectorAll('.flow-lines path'), log = d.getElementById('flowLog');
    var leads = ['Acme Corp', 'Northwind', 'Globex', 'Initech', 'Umbrella', 'Stark Ind.'];
    var lines = [];
    var stamp = function () { var n = new Date(); return n.toTimeString().slice(0, 8); };
    var write = function (txt) {
      lines.push('<span class="t">' + stamp() + '</span> ' + txt);
      if (lines.length > 5) lines.shift();
      log.innerHTML = lines.join('\n');
    };
    var clear = function () {
      nodes.forEach(function (n) { n.classList.remove('active', 'done'); });
      edges.forEach(function (e) { e.classList.remove('live'); });
    };
    var run = function () {
      var lead = leads[Math.floor(Math.random() * leads.length)], score = 70 + Math.floor(Math.random() * 29);
      clear();
      nodes[0].classList.add('active'); write('webhook ▸ lead received: ' + lead);
      setTimeout(function () { nodes[0].classList.replace('active', 'done'); edges[0].classList.add('live'); }, 700);
      setTimeout(function () { nodes[1].classList.add('active'); write('<span class="a">agent</span> ▸ enriching + scoring…'); }, 1300);
      setTimeout(function () { write('<span class="a">agent</span> ▸ score ' + score + '/100 → qualified ✓'); }, 2500);
      setTimeout(function () {
        nodes[1].classList.replace('active', 'done');
        [1, 2, 3].forEach(function (i) { edges[i].classList.add('live'); });
      }, 3000);
      setTimeout(function () { [2, 3, 4].forEach(function (i) { nodes[i].classList.add('active'); }); }, 3600);
      setTimeout(function () {
        [2, 3, 4].forEach(function (i) { nodes[i].classList.replace('active', 'done'); });
        write('crm ▸ deal created · email ▸ sent · slack ▸ #sales notified');
        write('✓ done in ' + (1.2 + Math.random()).toFixed(2) + 's · 0 humans needed');
      }, 4600);
    };
    var started = false, loopTimer;
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !started) { started = true; run(); loopTimer = setInterval(run, 7000); }
      else if (!en[0].isIntersecting && started) { started = false; clearInterval(loopTimer); }
    }, { threshold: 0.35 }).observe(flow);
  }

  /* ---------- contact form ---------- */
  var form = d.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form-status'), submit = form.querySelector('button[type=submit]');
      status.className = 'form-status';
      if (!form.checkValidity()) { status.textContent = 'Please fill in your name, a valid email and a message.'; status.classList.add('err'); return; }
      submit.disabled = true; status.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          status.textContent = res.message;
          status.classList.add(res.ok ? 'ok' : 'err');
          if (res.ok) form.reset();
        })
        .catch(function () { status.textContent = 'Network error. Please email me directly.'; status.classList.add('err'); })
        .finally(function () { submit.disabled = false; });
    });
  }

  onScroll();
})();
