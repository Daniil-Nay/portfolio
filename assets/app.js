/* Портфолио — анимации и микроинтеракции. Vanilla JS, без зависимостей. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll progress + sticky header border ---------- */
  var bar = document.getElementById('scrollBar');
  var topbar = document.getElementById('topbar');
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.scrollY || doc.scrollTop || 0;
      if (bar) {
        var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      if (topbar) topbar.classList.toggle('is-scrolled', y > 8);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll (once) ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- count-up metrics ---------- */
  function animateCount(el) {
    var to = parseFloat(el.getAttribute('data-count'));
    var from = parseFloat(el.getAttribute('data-from') || '0');
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var start = null;
    var dur = 900;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      var val = from + (to - from) * eased;
      el.textContent = prefix + val.toFixed(decimals);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var countEls = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    countEls.forEach(function (el) {
      var from = el.getAttribute('data-from') || '0';
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      var prefix = el.getAttribute('data-prefix') || '';
      el.textContent = prefix + parseFloat(from).toFixed(decimals);
      cio.observe(el);
    });
  }

  /* ---------- hero terminal typing (once) ---------- */
  var qEl = document.getElementById('tQuestion');
  var aEl = document.getElementById('tAnswer');
  var sEl = document.getElementById('tSource');
  if (qEl && aEl && sEl && !reduceMotion) {
    var qText = qEl.textContent;
    var aHTML = aEl.innerHTML;
    var sHTML = sEl.innerHTML;
    qEl.textContent = '';
    aEl.textContent = '';
    sEl.textContent = '';
    sEl.style.visibility = 'hidden';
    var caret = document.createElement('span');
    caret.className = 'caret';
    caret.setAttribute('aria-hidden', 'true');

    var typeInto = function (el, text, done) {
      el.appendChild(caret);
      var i = 0;
      var timer = setInterval(function () {
        i += 1;
        el.textContent = text.slice(0, i);
        el.appendChild(caret);
        if (i >= text.length) {
          clearInterval(timer);
          if (done) done();
        }
      }, 18);
    };

    setTimeout(function () {
      typeInto(qEl, qText, function () {
        setTimeout(function () {
          typeInto(aEl, aEl.getAttribute('data-plain') || aHTML.replace(/<[^>]+>/g, ''), function () {
            setTimeout(function () {
              caret.remove();
              aEl.innerHTML = aHTML;
              sEl.innerHTML = sHTML;
              sEl.style.visibility = '';
            }, 180);
          });
        }, 260);
      });
    }, 350);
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
