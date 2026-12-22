/* Small progressive enhancements; the page is fully readable without JavaScript. */
(function () {
  'use strict';
  var root = document.documentElement;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  function decode(el) {
    try { return window.atob(el.getAttribute('data-mail') || el.getAttribute('data-copy-mail')); } catch (e) { return ''; }
  }
  Array.prototype.forEach.call(document.querySelectorAll('a[data-mail]'), function (a) {
    var addr = decode(a);
    if (!addr) return;                                  // leave the link hidden
    var subject = a.getAttribute('data-subject');
    a.setAttribute('href', 'mailto:' + addr + (subject ? '?subject=' + encodeURIComponent(subject) : ''));
    var text = a.querySelector('.mail-text');
    if (text) {
      var at = addr.indexOf('@');
      text.textContent = '';
      text.appendChild(document.createTextNode(addr.slice(0, at + 1)));
      text.appendChild(document.createElement('wbr'));
      text.appendChild(document.createTextNode(addr.slice(at + 1)));
    }
    a.removeAttribute('hidden');
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy-mail]'), function (b) {
    if (decode(b)) b.removeAttribute('hidden');
  });

  /* Copy buttons: a BibTeX entry, the IEEE citation, or the e-mail address. The status is announced next to the button. */
  function copyText(value, status) {
    function done(ok) {
      if (!status) return;
      status.textContent = ok ? 'Copied' : 'Copy failed: select the text and copy it';
      window.setTimeout(function () { status.textContent = ''; }, 2400);
    }
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () { done(true); }, legacy);
    } else {
      legacy();
    }
  }
  function statusFor(button) {
    var box = button.closest('[data-copy-scope]') || button.parentElement;
    return box ? box.querySelector('.copied') : null;
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (copy) {
    copy.removeAttribute('hidden');
    copy.addEventListener('click', function () {
      var src = document.getElementById(copy.getAttribute('data-copy'));
      copyText(src ? src.textContent.trim() : '', statusFor(copy));
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy-mail]'), function (copy) {
    copy.addEventListener('click', function () { copyText(decode(copy), statusFor(copy)); });
  });

  /* Mark the section in view in the section bar, and keep that item visible when the bar scrolls sideways. */
  var bar = document.querySelector('.toc');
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

  /* Reading progress: a thin strip under the top bar (the viridis colour map, as in scientific figures). */
  var prog = document.querySelector('.progress span');
  if (prog) {
    var queued = false;
    var paintProgress = function () {
      queued = false;
      var max = root.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.pageYOffset / max)) : 0;
      prog.style.width = (p * 100).toFixed(2) + '%';
    };
    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; window.requestAnimationFrame(paintProgress); }
    }, { passive: true });
    window.addEventListener('resize', paintProgress);
    paintProgress();
  }

  /* Back-to-top button: appears after the first screens of a long page. */
  var top = document.querySelector('.to-top');
  if (top) {
    var shown = false;
    function toggleTop() {
      var want = window.pageYOffset > Math.max(700, window.innerHeight);
      if (want !== shown) { shown = want; if (want) top.removeAttribute('hidden'); else top.setAttribute('hidden', ''); }
    }
    window.addEventListener('scroll', toggleTop, { passive: true });
    toggleTop();
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      var name = document.querySelector('.hero h1');       // keyboard users continue from the top of the page
      if (name) name.focus({ preventScroll: true });
    });
  }
})();
