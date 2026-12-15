(function () {
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var X = 4;
  var BULGE = 7;
  var LEAD = 360;
  var TRAIL = 520;
  var TRAIL_DELAY = 90;

  var svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'pv-toc-rail');
  svg.setAttribute('aria-hidden', 'true');
  var rail = document.createElementNS(SVG_NS, 'path');
  rail.setAttribute('class', 'pv-toc-rail-line');
  var active = document.createElementNS(SVG_NS, 'path');
  active.setAttribute('class', 'pv-toc-rail-bump');
  var end = document.createElementNS(SVG_NS, 'circle');
  end.setAttribute('class', 'pv-toc-rail-end');
  end.setAttribute('cx', X);
  end.setAttribute('r', 3);
  svg.appendChild(rail);
  svg.appendChild(active);
  svg.appendChild(end);

  var state = { top: 0, bottom: 0, frame: 0, list: null, path: null, key: null, queued: false };

  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function progress(now, start, delay, duration) {
    return ease(Math.min(1, Math.max(0, (now - start - delay) / duration)));
  }

  function curve(top, bottom, amp) {
    var span = bottom - top;
    var mid = top + span / 2;
    var k = span * 0.275;
    var c = X + amp;
    return (
      'C' + X + ' ' + (top + k) + ' ' + c + ' ' + (mid - k) + ' ' + c + ' ' + mid +
      'C' + c + ' ' + (mid + k) + ' ' + X + ' ' + (bottom - k) + ' ' + X + ' ' + bottom
    );
  }

  function draw(top, bottom, restSpan) {
    var height = state.list.clientHeight;
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', '0 0 15 ' + height);
    end.setAttribute('cy', height - 3);
    if (bottom - top <= 0) {
      rail.setAttribute('d', 'M' + X + ' 0V' + height);
      active.setAttribute('d', '');
      return;
    }
    var amp = BULGE * Math.min(1, restSpan / (bottom - top));
    var c = curve(top, bottom, amp);
    rail.setAttribute('d', 'M' + X + ' 0V' + top + c + 'V' + height);
    active.setAttribute('d', 'M' + X + ' ' + top + c);
  }

  function atEnd() {
    var doc = document.scrollingElement || document.documentElement;
    return doc.scrollTop > 0 && doc.scrollTop + window.innerHeight >= doc.scrollHeight - 4;
  }

  function markEnd(list) {
    var items = list.querySelectorAll('[data-layout-item="toc-item"]');
    var last = items[items.length - 1];
    var end = atEnd() && last;
    for (var i = 0; i < items.length; i++) items[i].classList.toggle('pv-toc-end', items[i] === last && !!end);
    if (end) list.setAttribute('data-pv-end', 'true');
    else list.removeAttribute('data-pv-end');
    return end ? last : null;
  }

  function target() {
    var list = state.list;
    var item = markEnd(list) || list.querySelector('.toc-item[data-active-deepest="true"], [data-layout-item="toc-item"][data-active-deepest="true"]') ||
      list.querySelector('.toc-item[data-active="true"], [data-layout-item="toc-item"][data-active="true"]');
    if (!item) return null;
    var link = item.querySelector('a') || item;
    var box = link.getBoundingClientRect();
    var mid = box.top - list.getBoundingClientRect().top + box.height / 2;
    var half = Math.max(8, box.height / 2 - 2);
    return { key: (link.getAttribute('href') || '') + ':' + Math.round(mid), top: mid - half, bottom: mid + half };
  }

  function update() {
    state.queued = false;
    var list = document.querySelector('[data-layout-item="toc-list"], #table-of-contents-content');
    if (!list) return;
    state.list = list;
    if (svg.parentNode !== list) list.appendChild(svg);
    var newPage = state.path !== location.pathname;
    state.path = location.pathname;
    var to = target();
    if (!to) return;
    if (to.key === state.key && !newPage) return;
    state.key = to.key;
    cancelAnimationFrame(state.frame);
    var restSpan = to.bottom - to.top;
    var still = newPage || state.bottom === 0 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      state.top = to.top;
      state.bottom = to.bottom;
      draw(state.top, state.bottom, restSpan);
      return;
    }
    var from = { top: state.top, bottom: state.bottom };
    var down = to.top > from.top;
    var start = performance.now();
    function step(now) {
      var lead = progress(now, start, 0, LEAD);
      var trail = progress(now, start, TRAIL_DELAY, TRAIL);
      var pTop = down ? trail : lead;
      var pBottom = down ? lead : trail;
      state.top = from.top + (to.top - from.top) * pTop;
      state.bottom = from.bottom + (to.bottom - from.bottom) * pBottom;
      draw(state.top, state.bottom, restSpan);
      if (lead < 1 || trail < 1) state.frame = requestAnimationFrame(step);
    }
    state.frame = requestAnimationFrame(step);
  }

  function queue() {
    if (state.queued) return;
    state.queued = true;
    requestAnimationFrame(update);
  }

  new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      if (!svg.contains(records[i].target)) {
        queue();
        return;
      }
    }
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-active', 'data-active-deepest', 'aria-current'],
  });
  window.addEventListener('scroll', queue, { passive: true, capture: true });
  window.addEventListener('resize', queue);
  queue();
})();
