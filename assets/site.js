/* Small progressive enhancements; the page is fully readable without JavaScript. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* Light/dark toggle: follows the system setting until the visitor chooses. */
  var btn = document.getElementById('theme-toggle');
  function current() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function paint() {
    if (btn) btn.setAttribute('aria-pressed', current() === 'dark' ? 'true' : 'false');
  }
  if (btn) {
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      paint();
    });
    paint();
  }

  /* E-mail address: assembled here, so it is not in the page source as plain text. */
  var mails = document.querySelectorAll('[data-mail]');
  for (var i = 0; i < mails.length; i++) {
    try {
      var addr = window.atob(mails[i].getAttribute('data-mail'));
      mails[i].setAttribute('href', 'mailto:' + addr);
      var text = mails[i].querySelector('.mail-text');
      if (text) text.textContent = addr;
      mails[i].removeAttribute('hidden');
    } catch (e) { /* leave the link hidden */ }
  }

  /* Copy a BibTeX entry (one button per publication). */
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (copy) {
    copy.addEventListener('click', function () {
      var src = document.getElementById(copy.getAttribute('data-copy'));
      var status = copy.nextElementSibling;
      var value = src ? src.textContent : '';
      function done() {
        if (!status) return;
        status.textContent = 'Copied';
        window.setTimeout(function () { status.textContent = ''; }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { /* nothing to do */ }
        document.body.removeChild(ta);
      }
    });
  });

  /* Mark the section in view in the section bar, and keep that item visible when the bar scrolls sideways. */
  var bar = document.querySelector('.toc');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reveal(a) {
    if (!bar || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  var links = document.querySelectorAll('.toc a[href^="#"]');
  if ('IntersectionObserver' in window && links.length) {
    var byId = {};
    Array.prototype.forEach.call(links, function (a) {
      var id = a.getAttribute('href').slice(1);
      (byId[id] = byId[id] || []).push(a);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(links, function (a) { a.removeAttribute('aria-current'); });
        (byId[e.target.id] || []).forEach(function (a) { a.setAttribute('aria-current', 'true'); reveal(a); });
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }
})();
