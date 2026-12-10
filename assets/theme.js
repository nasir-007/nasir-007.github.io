/* Applies a saved light/dark choice before the first paint. Without a saved choice the system setting decides (see style.css). */
(function () {
  try {
    var t = localStorage.getItem('theme');
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();
