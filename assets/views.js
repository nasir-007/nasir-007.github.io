/* The thesis figure: one slider for both degradations and the chart beside them. One level is already in the page
   (scripts/site_thesis.py), so the figure is complete without this file. No library; only the pictures of the figure are loaded. */
(function () {
  'use strict';
  function setup(root) {
    var data;
    try { data = JSON.parse(root.querySelector('.views-data').textContent); } catch (e) { return; }
    var ctl = root.querySelector('.probe-ctl'), range = ctl.querySelector('input'), level = ctl.querySelector('.lvl');
    var svg = root.querySelector('.curves'), last = data.levels.length - 1;
    var parts = ['down', 'blur'].map(function (k) {
      var box = root.querySelector('.v-' + k);
      return { key: k, img: box.querySelector('img'), label: box.querySelector('.key'), line: svg.querySelector('.k-' + k) };
    });

    function show(n) {
      var lv = data.levels[n], said = parts.map(function (p) { return lv[p.key][1]; });
      parts.forEach(function (p, i) {
        p.img.src = data.folder + lv[p.key][0];
        p.img.alt = data.alt + ': ' + said[i];
        p.label.textContent = said[i];
        p.line.setAttribute('d', lv[p.key][2]);
      });
      svg.setAttribute('aria-label', lv.aria);
      level.textContent = 'Level ' + n + ' of ' + last;
      range.style.setProperty('--p', n / last * 100 + '%');
      range.setAttribute('aria-valuetext', level.textContent + '. ' + said.join('. '));
    }

    range.addEventListener('input', function () { show(+range.value); });
    ctl.removeAttribute('hidden');
    range.value = range.defaultValue;                      // a reload may restore the old position of the slider
    show(+range.value);

    /* The axis labels keep their size on screen when the chart is scaled. */
    function fit() {
      var w = svg.getBoundingClientRect().width;
      if (w) svg.style.setProperty('--axis', (11.5 * svg.viewBox.baseVal.width / w).toFixed(1) + 'px');
    }
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(svg);
    fit();

    /* The pictures of the other levels are requested when the figure comes close to the viewport. */
    function load() {
      data.levels.forEach(function (lv) { parts.forEach(function (p) { new Image().src = data.folder + lv[p.key][0]; }); });
    }
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { near.disconnect(); load(); }
      }, { rootMargin: '500px 0px' });
      near.observe(root);
    } else {
      load();
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-views]'), setup);
})();
