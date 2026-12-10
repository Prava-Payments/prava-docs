(function () {
  var STOP_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'];

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href*="#"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target && link.target !== '_self') return;
    var url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !url.hash || url.pathname === location.pathname) return;
    var id = decodeURIComponent(url.hash.slice(1));
    var started = Date.now();
    (function wait() {
      var target = location.pathname === url.pathname && document.getElementById(id);
      if (target) return settle(target);
      if (Date.now() - started < 4000) setTimeout(wait, 80);
    })();
  }, true);

  function settle(target) {
    var stopped = false;
    var observer = new ResizeObserver(aim);
    function aim() { if (!stopped) target.scrollIntoView({ block: 'start' }); }
    function stop() {
      if (stopped) return;
      stopped = true;
      observer.disconnect();
      STOP_EVENTS.forEach(function (type) { window.removeEventListener(type, stop); });
    }
    observer.observe(document.body);
    STOP_EVENTS.forEach(function (type) { window.addEventListener(type, stop, { passive: true }); });
    requestAnimationFrame(aim);
    setTimeout(stop, 3000);
  }
})();
