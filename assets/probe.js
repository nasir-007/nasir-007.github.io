/* The interactive figure: slider, play button, example switch and the moving playhead. The first frame and both curves are
   already in the page (scripts/site_figures.py); this file only adds the movement. No library, no network access beyond
   the frames of the figure. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var FRAME_MS = 290;                                    // one pass stays below five seconds
  function media(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }
  var calm = media('(prefers-reduced-motion: reduce)');
  var thrifty = !!(navigator.connection && navigator.connection.saveData);
  function f2(v) { return v.toFixed(2); }

  function setup(root) {
    var data;
    try { data = JSON.parse(root.querySelector('.probe-data').textContent); } catch (e) { return; }
    var stage = root.querySelector('.probe-frame'), shown = stage.querySelector('img');
    var boxes = stage.querySelector('.boxes'), chip = stage.querySelector('.probe-state');
    var ctl = root.querySelector('.probe-ctl'), play = root.querySelector('.play');
    var range = root.querySelector('input[type="range"]'), level = root.querySelector('.lvl');
    var seg = root.querySelector('.seg'), tabs = Array.prototype.slice.call(seg.querySelectorAll('button'));
    var conf = root.querySelector('.r-conf dd'), risk = root.querySelector('.r-risk dd');
    var svg = root.querySelector('.curves');
    var clip = svg.querySelector('.clip'), line = svg.querySelector('.ph');
    var dotC = svg.querySelector('.d-conf'), dotR = svg.querySelector('.d-risk');
    var geo = {};
    ['x0', 'x1', 'y0', 'y1', 'steps'].forEach(function (k) { geo[k] = +svg.getAttribute('data-' + k); });
    var sizes = shown.getAttribute('sizes');
    var cur = 0, k = 0, timer = 0, playing = false, cache = [];

    function X(step) { return geo.x0 + (geo.x1 - geo.x0) * step / geo.steps; }
    function Y(v) { return geo.y1 - (geo.y1 - geo.y0) * v; }
    function at(list, step) {                             // value between two recorded steps
      var i = Math.min(list.length - 1, Math.floor(step)), j = Math.min(list.length - 1, i + 1);
      return list[i] + (list[j] - list[i]) * (step - i);
    }

    /* Frames are requested once the figure is close to the viewport (first example) or chosen (second example). */
    function load(n) {
      if (cache[n]) return cache[n];
      var e = data.examples[n];
      cache[n] = e.frames.map(function (f, i) {
        if (n === 0 && i === 0) return shown;
        var im = new Image();
        im.width = e.w;
        im.height = e.h;
        im.alt = e.alt;
        im.decoding = 'sync';                              // the swap shows the new frame at once, without a gap
        if (sizes) im.sizes = sizes;
        if (f[2]) im.srcset = data.folder + f[2] + ' ' + data.small + 'w, ' + data.folder + f[0] + ' ' + e.w + 'w';
        im.src = data.folder + f[0];
        return im;
      });
      return cache[n];
    }
    function ready(im) { return im.complete && im.naturalWidth > 0; }

    function drawBoxes(e, list) {
      while (boxes.firstChild) boxes.removeChild(boxes.firstChild);
      list.forEach(function (b) {
        var x = b[0] * e.w, y = b[1] * e.h;
        var r = document.createElementNS(NS, 'rect');
        r.setAttribute('class', 'bx' + (b[5] < data.below ? ' weak' : ''));
        r.setAttribute('x', x); r.setAttribute('y', y);
        r.setAttribute('width', (b[2] - b[0]) * e.w); r.setAttribute('height', (b[3] - b[1]) * e.h);
        r.setAttribute('rx', 3);
        boxes.appendChild(r);
        if (b[6]) {                                       // 1 = label, 2 = no room for it on phones
          var t = document.createElementNS(NS, 'text'), roomy = y > 34;
          t.setAttribute('class', b[6] === 2 ? 'bt tight' : 'bt');
          t.setAttribute('x', x + (roomy ? 2 : 8)); t.setAttribute('y', y + (roomy ? -9 : 26));
          t.textContent = b[4] + ' ' + f2(b[5]);
          boxes.appendChild(t);
        }
      });
    }

    function words(n, best) {                             // the same wording as state_text() in site_figures.py
      if (n === 0) return 'Detector fails: nothing found';
      if (best < data.below) return 'Detector fails: best confidence ' + f2(best);
      return n + ' object' + (n === 1 ? '' : 's') + ' found';
    }

    function head(step) {
      var e = data.examples[cur], x = X(step);
      clip.setAttribute('width', x);
      line.setAttribute('x1', x); line.setAttribute('x2', x);
      dotC.setAttribute('cx', x); dotC.setAttribute('cy', Y(at(e.conf, step)));
      dotR.setAttribute('cx', x); dotR.setAttribute('cy', Y(at(e.risk, step)));
    }

    function show(i) {
      var e = data.examples[cur], last = e.frames.length - 1;
      k = Math.max(0, Math.min(last, i));
      var s = k * data.every, im = load(cur)[k], c = e.conf[s], r = e.risk[s], n = e.n[s];
      if (im !== shown) {
        var put = function () {
          if (load(cur)[k] !== im || im === shown) return;  // the visitor has moved on
          stage.replaceChild(im, shown);
          shown = im;
        };
        if (ready(im)) put(); else im.addEventListener('load', put, { once: true });
      }
      drawBoxes(e, e.frames[k][1]);
      var text = words(n, c), lv = (s * data.step).toFixed(1);
      chip.firstElementChild.textContent = text;
      chip.classList.toggle('fail', c < data.below);
      conf.textContent = f2(c);
      risk.textContent = f2(r);
      level.textContent = 'Level ' + lv;
      range.max = last;
      range.value = k;
      range.style.setProperty('--p', (last ? k / last * 100 : 0) + '%');
      range.setAttribute('aria-valuetext', 'Level ' + lv + '. ' + text + '. Detector confidence ' + f2(c) + ', predicted failure risk ' + f2(r));
      if (!playing) head(s);
    }

    function stop() {
      if (timer) window.cancelAnimationFrame(timer);
      timer = 0;
      if (!playing) return;
      playing = false;
      play.classList.remove('on');
      play.setAttribute('aria-label', 'Play the degradation');
      head(k * data.every);
    }

    function start() {
      var e = data.examples[cur], last = e.frames.length - 1, list = load(cur);
      stop();
      if (k >= last) show(0);
      playing = true;
      play.classList.add('on');
      play.setAttribute('aria-label', 'Pause');
      var pos = k, before = null;
      (function tick(now) {
        if (!playing) return;
        if (now && before !== null) {
          var next = Math.min(last, pos + Math.min(now - before, 60) / FRAME_MS);
          if (Math.floor(next) > k && !ready(list[Math.floor(next)])) next = pos;       // wait for the frame
          pos = next;
          if (Math.floor(pos) !== k) show(Math.floor(pos));
          head(pos * data.every);
        }
        if (now) before = now;
        if (pos >= last) { stop(); return; }
        timer = window.requestAnimationFrame(tick);
      })(0);
    }

    function choose(n, run) {
      stop();
      cur = n;
      tabs.forEach(function (t, i) { t.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
      var e = data.examples[n], d = {};
      [['conf', 'c-conf'], ['risk', 'c-risk']].forEach(function (p) {
        d[p[1]] = 'M' + e[p[0]].map(function (v, i) { return X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('L');
        Array.prototype.forEach.call(svg.querySelectorAll('.' + p[1]), function (el) { el.setAttribute('d', d[p[1]]); });
      });
      svg.setAttribute('aria-label', e.aria);
      show(0);
      if (run && !calm) start();
    }

    ctl.removeAttribute('hidden');
    seg.removeAttribute('hidden');
    root.classList.add('live');
    play.addEventListener('click', function () { if (playing) stop(); else start(); });
    range.addEventListener('input', function () { stop(); show(+range.value); });
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { if (i !== cur) choose(i, true); }); });

    /* The chart itself can be dragged, too. */
    function scrub(ev) {
      var box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      var x = (ev.clientX - box.left) / box.width * vb.width;
      var step = (x - geo.x0) / (geo.x1 - geo.x0) * geo.steps;
      stop();
      show(Math.round(step / data.every));
    }
    svg.addEventListener('pointerdown', function (ev) {
      if (ev.button) return;
      scrub(ev);
      svg.setPointerCapture(ev.pointerId);
      svg.addEventListener('pointermove', scrub);
    });
    ['pointerup', 'pointercancel'].forEach(function (n) {
      svg.addEventListener(n, function () { svg.removeEventListener('pointermove', scrub); });
    });

    /* Box labels and axis labels keep their size on screen when the frame and the chart are scaled. */
    function fit() {
      var w = stage.clientWidth, c = svg.getBoundingClientRect().width;
      if (w) boxes.style.setProperty('--label', (11.5 * data.examples[cur].w / w).toFixed(1) + 'px');
      if (c) svg.style.setProperty('--axis', (11.5 * svg.viewBox.baseVal.width / c).toFixed(1) + 'px');
    }
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(root);
    fit();
    show(0);

    /* The first example plays once when most of the figure is visible; never with reduced motion or a data saver. */
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { near.disconnect(); if (!thrifty) load(0); }
      }, { rootMargin: '500px 0px' });
      near.observe(stage);
      if (!calm && !thrifty) {
        var touched = false;
        ['pointerdown', 'keydown', 'input'].forEach(function (n) { root.addEventListener(n, function () { touched = true; }); });
        var once = new IntersectionObserver(function (es) {
          if (!es.some(function (e) { return e.isIntersecting; })) return;
          once.disconnect();
          window.setTimeout(function () { if (!touched && cur === 0 && k === 0) start(); }, 700);
        }, { threshold: 0.7 });
        once.observe(stage);
      }
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-probe]'), setup);
})();
