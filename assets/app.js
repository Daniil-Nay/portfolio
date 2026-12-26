/* Портфолио: переключатель языка сохраняет якорь и копирование email. Без анимаций. */
(function () {
  'use strict';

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
