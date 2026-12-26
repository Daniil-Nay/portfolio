/* Портфолио: переключатель языка сохраняет якорь, копирование email,
   сдержанные анимации появления (один раз, без CLS, с уважением к reduced-motion). */
(function () {
  'use strict';

  /* ---------- theme switch: dark by default, light via html[data-theme] ---------- */
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeToggle');
  function syncThemeLabel() {
    if (!themeBtn) return;
    var isLight = root.getAttribute('data-theme') === 'light';
    var text = isLight ? themeBtn.getAttribute('data-dark') : themeBtn.getAttribute('data-light');
    if (text) {
      themeBtn.textContent = text;
      themeBtn.setAttribute('aria-label', text);
    }
  }
  if (themeBtn) {
    syncThemeLabel();
    themeBtn.addEventListener('click', function () {
      var toLight = root.getAttribute('data-theme') !== 'light';
      if (toLight) {
        root.setAttribute('data-theme', 'light');
      } else {
        root.removeAttribute('data-theme');
      }
      try { localStorage.setItem('theme', toLight ? 'light' : 'dark'); } catch (e) {}
      syncThemeLabel();
    });
  }

  /* ---------- language switcher keeps the current section ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('a[data-keep-hash]'), function (link) {
    link.addEventListener('click', function () {
      var hash = window.location.hash;
      if (hash && hash.length > 1) {
        var base = link.getAttribute('href').split('#')[0];
        link.setAttribute('href', base + hash);
      }
    });
  });

  /* ---------- copy email ---------- */
  var copyBtn = document.getElementById('copyEmail');
  if (copyBtn) {
    var copyLabel = copyBtn.getAttribute('data-label') || 'Копировать';
    var copyDone = copyBtn.getAttribute('data-copied') || 'Скопировано';
    var copyFail = copyBtn.getAttribute('data-failed') || 'Выделите вручную';
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      var done = function (ok) {
        copyBtn.textContent = ok ? copyDone : copyFail;
        copyBtn.classList.toggle('is-copied', ok);
        setTimeout(function () {
          copyBtn.textContent = copyLabel;
          copyBtn.classList.remove('is-copied');
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  }
})();

/* ---------- motion: появление блоков при скролле, один раз ---------- */
(function () {
  'use strict';
  var root = document.documentElement;

  /* Без IntersectionObserver, без JS-класса или при reduced-motion ничего не прячем. */
  if (!('IntersectionObserver' in window)) return;
  if (!root.classList.contains('has-motion')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* Группы: селектор, шаг и потолок задержки (мс). Каскад короткий, не длиннее 260ms. */
  var groups = [
    { sel: '.hero__text > *', step: 70, max: 210 },
    { sel: '.section__head', step: 0, max: 0 },
    { sel: '.service', step: 60, max: 180 },
    { sel: '.bounds > div', step: 60, max: 60 },
    { sel: '.broad__intro', step: 0, max: 0 },
    { sel: '.directions li', step: 40, max: 160 },
    { sel: '.case', step: 55, max: 220 },
    { sel: '.stack__row', step: 55, max: 165 },
    { sel: '.faq details', step: 45, max: 135 },
    { sel: '.contact__text', step: 0, max: 0 },
    { sel: '.contact__list li', step: 50, max: 150 },
    { sel: '.terminal__bar, .terminal .t-line', step: 220, max: 440 },
    { sel: '.demo-list li', step: 40, max: 160 },
    { sel: '.demo-shot', step: 80, max: 80 }
  ];

  var targets = [];
  groups.forEach(function (group) {
    Array.prototype.slice.call(document.querySelectorAll(group.sel)).forEach(function (el, i) {
      if (el.hasAttribute('data-reveal')) return;
      if (group.step) {
        var delay = Math.min(i * group.step, group.max);
        if (delay) el.style.setProperty('--reveal-delay', delay + 'ms');
      }
      el.setAttribute('data-reveal', '');
      targets.push(el);
    });
  });

  if (!targets.length) return;

  var reveal = function (el) {
    el.classList.add('is-revealed');
    observer.unobserve(el);
  };

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) reveal(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  targets.forEach(function (el) { observer.observe(el); });

  /* Страховка: если через 3 секунды видимый во вьюпорте элемент всё ещё скрыт
     (сбой IO), показываем его. Ниже вьюпорта не трогаем: там анимация по скроллу. */
  setTimeout(function () {
    targets.forEach(function (el) {
      if (el.classList.contains('is-revealed')) return;
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) reveal(el);
    });
  }, 3000);
})();
/* ---------- фоновая анимация «течение» (flow field) ---------- */
(function () {
  'use strict';
  var canvas = document.getElementById('bg-flow');
  if (!canvas) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = 0, h = 0, raf = null, t = 0, running = false;
  var parts = [];
  var rgb = [208, 172, 106];
  var isLight = document.documentElement.getAttribute('data-theme') === 'light';

  function parseColor(str) {
    str = (str || '').trim();
    var m = /^#([0-9a-f]{6})$/i.exec(str);
    if (m) {
      var n = parseInt(m[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    m = /rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(str);
    if (m) return [+m[1], +m[2], +m[3]];
    return null;
  }

  function readAccent() {
    var c = parseColor(getComputedStyle(document.documentElement).getPropertyValue('--accent'));
    if (c) rgb = c;
    isLight = document.documentElement.getAttribute('data-theme') === 'light';
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  var TRAIL = 28;

  function spawn(p) {
    p.x = Math.random() * w;
    p.y = Math.random() * h;
    p.life = 140 + Math.random() * 260;
    p.trail = [{ x: p.x, y: p.y }];
  }

  function seed() {
    var count = Math.max(24, Math.min(80, Math.round((w * h) / 22000)));
    parts = [];
    for (var i = 0; i < count; i++) {
      var p = { len: 1.2 + Math.random() * 2.2, alpha: 0.65 + Math.random() * 0.35 };
      spawn(p);
      parts.push(p);
    }
  }

  function angleAt(x, y, t) {
    var k = 0.0022;
    var a =
      Math.sin(x * k + t * 0.00016) +
      Math.cos(y * k * 1.15 - t * 0.00013) +
      0.6 * Math.sin((x + y) * k * 0.62 + t * 0.00021);
    return a * Math.PI * 0.6;
  }

  function frame() {
    if (!running) return;
    t++;
    ctx.clearRect(0, 0, w, h);
    var baseA = isLight ? 0.24 : 0.31;
    var step = 1.55;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.life <= 0) spawn(p);
      var a = angleAt(p.x, p.y, t);
      p.x += Math.cos(a) * step * p.len;
      p.y += Math.sin(a) * step * p.len;
      p.life -= 1;
      if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) {
        spawn(p);
        continue;
      }
      var tr = p.trail;
      tr.push({ x: p.x, y: p.y });
      if (tr.length > TRAIL) tr.shift();
      if (tr.length < 2) continue;
      var fade = Math.min(1, p.life / 90);
      var grow = Math.min(1, tr.length / 16);
      ctx.strokeStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' +
        (baseA * p.alpha * fade * grow).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(tr[0].x, tr[0].y);
      for (var j = 1; j < tr.length; j++) ctx.lineTo(tr[j].x, tr[j].y);
      ctx.stroke();
    }
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    raf = window.requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = null;
  }

  readAccent();
  resize();
  start();

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      resize();
    }, 150);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  var mo = new MutationObserver(function () { readAccent(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
