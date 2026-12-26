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
