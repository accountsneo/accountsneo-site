/* Hero story: You share -> AI prepares -> Accountants review -> Filed on time, played on the sample report. */


(function () {
  var card = document.getElementById('story'), flow = document.getElementById('flow');
  if (!card || !flow) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var steps = [].slice.call(flow.querySelectorAll('button'));
  var pills = [].slice.call(card.querySelectorAll('.pill'));
  var finalText = pills.map(function (p) { return p.textContent; });
  var status = [].slice.call(card.querySelectorAll('.sh-grid .st'));
  var HOLD = [2800, 3400, 3000, 5200], scene = 0, timer = 0, inView = false, held = false;

  function show(n) {
    scene = n;
    card.setAttribute('data-scene', n);
    steps.forEach(function (b, i) { b.classList.toggle('on', i === n - 1); b.classList.toggle('past', i < n - 1); });
    pills.forEach(function (p, i) {
      p.textContent = n === 2 ? 'Draft ready' : n === 3 ? 'Reviewed' : finalText[i];
      p.classList.toggle('wait', n === 2);
    });
    status.forEach(function (c) { c.textContent = n >= 3 ? 'Reviewed' : 'Draft'; });
  }
  function queue() {
    clearTimeout(timer);
    if (!inView || held || document.hidden) return;
    timer = setTimeout(function () { show(scene % 4 + 1); queue(); }, HOLD[scene - 1]);
  }
  steps.forEach(function (b, i) {
    b.addEventListener('click', function () { show(i + 1); held = true; clearTimeout(timer); setTimeout(function () { held = false; queue(); }, 9000); });
  });
  document.addEventListener('visibilitychange', queue);
  show(1);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; queue(); }, { threshold: 0.2 }).observe(card);
  } else { inView = true; queue(); }
})();
