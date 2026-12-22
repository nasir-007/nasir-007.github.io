/* Small progressive enhancements; every page is fully readable without JavaScript. */
(function () {
  'use strict';
  var root = document.documentElement;
  function all(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  /* Light/dark switch: follows the system setting until the visitor chooses. */
  var btn = document.getElementById('theme-toggle');
  function current() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function paint() { btn.setAttribute('aria-pressed', current() === 'dark' ? 'true' : 'false'); }
  if (btn) {
    btn.removeAttribute('hidden');
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      paint();
    });
    paint();
  }

  /* Menu of small screens: closes after a choice, on Escape and on a click elsewhere. */
  var menu = document.querySelector('.menu');
  if (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.removeAttribute('open'); });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) menu.removeAttribute('open'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.hasAttribute('open')) {
        menu.removeAttribute('open');
        menu.querySelector('summary').focus();
      }
    });
  }

  /* A hairline under the top bar once the page has moved. */
  var bar = document.querySelector('.bar');
  if (bar) {
    var stuck = function () { bar.classList.toggle('stuck', window.pageYOffset > 8); };
    window.addEventListener('scroll', stuck, { passive: true });
    stuck();
  }

  /* E-mail address: assembled here, so it is not in the page source as plain text. */
  function decode(el) {
    try { return window.atob(el.getAttribute('data-mail') || el.getAttribute('data-copy-mail')); } catch (e) { return ''; }
  }
  all('a[data-mail]').forEach(function (a) {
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
    var item = a.closest('li[hidden]');
    if (item) item.removeAttribute('hidden');
    a.removeAttribute('hidden');
  });

  /* Copy buttons: a BibTeX entry, the citation or the e-mail address. The result is announced next to the button. */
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
  all('[data-copy]').forEach(function (b) {
    b.removeAttribute('hidden');
    b.addEventListener('click', function () {
      var src = document.getElementById(b.getAttribute('data-copy'));
      copyText(src ? src.textContent.trim() : '', statusFor(b));
    });
  });
  all('[data-copy-mail]').forEach(function (b) {
    if (!decode(b)) return;
    b.removeAttribute('hidden');
    b.addEventListener('click', function () { copyText(decode(b), statusFor(b)); });
  });

  /* Mark the section in view in the top bar. */
  var links = all('.nav a[href^="#"], .menu-list a[href^="#"]');
  if ('IntersectionObserver' in window && links.length) {
    var seen = {};
    var mark = function (id) {
      links.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: '-22% 0px -70% 0px' });
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1), el = document.getElementById(id);
      if (el && !seen[id]) { seen[id] = true; io.observe(el); }
    });
    var top = document.getElementById('top');           // nothing is marked while the opening is in view
    if (top) io.observe(top);
  }
})();
