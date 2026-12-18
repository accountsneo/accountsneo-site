/* Refuse to run inside another site's frame (clickjacking guard; GitHub Pages cannot send X-Frame-Options). */
if (window.top !== window.self) { try { window.top.location.replace(window.self.location.href); } catch (e) { document.documentElement.style.display = 'none'; } }

/* Book a call popup. Leads go to our Google Apps Script web app (bookkeepingneo account), which adds a row to the
   "Accountsneo - Callback leads" sheet and emails hello@accountsneo.com. Source: website/callback-leads.gs */
(function () {
  var CALLBACK_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyeaVyp3FSEj1su8VJLcORhuPDDtAfAPDSIJGIEKRnQze1mm5BE55HD03QJsmpDy_wySQ/exec';
  var dlg = document.getElementById('callback');
  var form = document.getElementById('cb-form');
  var err = document.getElementById('cb-err');
  var formView = document.getElementById('cb-form-view');
  var doneView = document.getElementById('cb-done-view');
  if (!dlg || !dlg.showModal) return;

  var about = document.getElementById('cb-about'), context = '', openedAt = 0;
  function open(e) {
    context = (e && e.currentTarget && e.currentTarget.getAttribute('data-context')) || '';
    about.textContent = context ? 'About: ' + context : ''; about.hidden = !context;
    formView.hidden = false; doneView.hidden = true; err.textContent = '';
    dlg.showModal(); openedAt = Date.now();
    form.elements.name.focus();
  }
  document.querySelectorAll('[data-callback]').forEach(function (b) { b.addEventListener('click', open); });
  dlg.querySelectorAll('[data-cb-close]').forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  form.elements.mobile.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 10); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    // Spam guard: bots fill the hidden field or submit instantly. Show success, send nothing.
    if (form.elements.website.value || Date.now() - openedAt < 2500) { formView.hidden = true; doneView.hidden = false; form.reset(); return; }
    var d = {
      name: form.elements.name.value.trim(),
      business: form.elements.business.value.trim(),
      mobile: form.elements.mobile.value.trim(),
      email: form.elements.email.value.trim(),
      when: form.elements.when.value.trim().slice(0, 60),
      context: context.slice(0, 120)
    };
    var bad = '';
    if (!d.name) bad = 'Please enter your name.';
    else if (!d.business) bad = 'Please enter your business name.';
    else if (!/^[6-9]\d{9}$/.test(d.mobile)) bad = 'Please enter a valid 10-digit mobile number.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) bad = 'Please enter a valid email address.';
    err.textContent = bad;
    if (bad) return;

    var btn = form.querySelector('button[type=submit]');
    function done(sent) {
      if (sent && window.anTrack) anTrack('generate_lead', { form: 'callback', context: d.context || '', page: location.pathname });
      document.getElementById('cb-who').textContent = ', ' + d.name.split(' ')[0];
      formView.hidden = true; doneView.hidden = false; form.reset();
      btn.disabled = false; btn.textContent = 'Talk to a CA';
    }
    if (!CALLBACK_ENDPOINT) { done(); return; }
    btn.disabled = true; btn.textContent = 'Sending...';
    d.mobile = '+91' + d.mobile; d.page = location.origin + location.pathname; d.at = new Date().toISOString();
    // text/plain keeps this a simple request (Apps Script cannot answer CORS preflights).
    fetch(CALLBACK_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw 0; done(true); }); })
      .catch(function () {
        btn.disabled = false; btn.textContent = 'Talk to a CA';
        err.textContent = 'That did not go through. Please try again, or call us directly.';
      });
  });
})();

(function () {
  var nav = document.getElementById('nav');
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* phone bottom bar: appears once the hero buttons scroll away, hides at the closing section */
  var bar = document.getElementById('mbar'), heroCta = document.querySelector('.hero .cta, .phero .cta'), closing = document.getElementById('contact');
  if (bar && heroCta && 'IntersectionObserver' in window) {
    var pastHero = false, atEnd = false;
    var upd = function () { bar.classList.toggle('show', pastHero && !atEnd); };
    new IntersectionObserver(function (e) { pastHero = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; upd(); }).observe(heroCta);
    if (closing) new IntersectionObserver(function (e) { atEnd = e[0].isIntersecting; upd(); }, { threshold: 0.25 }).observe(closing);
  }

  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || !('IntersectionObserver' in window)) return;
  var items = [].slice.call(document.querySelectorAll('[data-r]'));
  var vh = window.innerHeight;
  items = items.filter(function (el) { return el.getBoundingClientRect().top > vh * 0.9; });
  if (!items.length) return;
  document.documentElement.classList.add('motion');
  document.querySelectorAll('[data-r]').forEach(function (el) { if (items.indexOf(el) < 0) el.classList.add('in'); });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) { io.observe(el); });
})();

/* header menus: dropdown panels on desktop, full-screen list on phones */
(function () {
  var groups = [].slice.call(document.querySelectorAll('.menu .mi.has'));
  function closeAll(except) { groups.forEach(function (g) { if (g !== except) { g.classList.remove('open'); g.querySelector('button').setAttribute('aria-expanded', 'false'); } }); }
  groups.forEach(function (g) {
    var btn = g.querySelector('button');
    btn.addEventListener('click', function (e) { e.stopPropagation(); var on = !g.classList.contains('open'); closeAll(g); g.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); });
    g.querySelectorAll('.panel a').forEach(function (a) { a.addEventListener('click', function () { closeAll(); if (document.activeElement) document.activeElement.blur(); }); });
  });
  document.addEventListener('click', function () { closeAll(); });
  var burger = document.getElementById('burger'), mnav = document.getElementById('mnav');
  function setMenu(open) { if (!mnav) return; mnav.hidden = !open; burger.setAttribute('aria-expanded', open ? 'true' : 'false'); document.body.classList.toggle('menu-open', open); }
  if (burger && mnav) {
    burger.addEventListener('click', function () { setMenu(mnav.hidden); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a, [data-callback]')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); setMenu(false); } });
})();

/* cookie notice: analytics load only after the visitor accepts */
(function () {
  var GA = 'G-MHEJ6B88Y3', CL = 'znoz0qphlv', KEY = 'an-consent';
  var bar = document.getElementById('ck');
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    if (GA) {
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA; document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', GA, { anonymize_ip: true });
    }
    if (CL) {
      (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', CL);
      // Some Indian ISPs block www.clarity.ms (the tag host) at DNS. If the tag has not
      // started Clarity within 3 seconds, start it the way the tag would, straight from
      // scripts.clarity.ms, which is not blocked. The tag's own duplicate guard (clarity.t)
      // stops a double start if it arrives later.
      setTimeout(function () {
        var w = window;
        if (w.clarity.v || w.clarity.t) return;
        w.clarity.t = true;
        var s = document.createElement('script'); s.async = true; s.src = 'https://scripts.clarity.ms/0.8.78/clarity.js';
        document.head.appendChild(s);
        w.clarity('start', { projectId: CL, upload: 'https://l.clarity.ms/collect', expire: 365, cookies: ['_uetmsclkid', '_uetvid', '_clck'], track: true, content: true });
        w.clarity.q.unshift(w.clarity.q.pop());
        w.clarity('set', 'C_IS', '0');
      }, 3000);
    }
  }
  window.anTrack = function (name, params) { if (loaded && window.gtag) gtag('event', name, params || {}); };
  function show() { if (bar) bar.hidden = false; }
  var c = get();
  if (c === 'yes') load(); else if (c !== 'no') show();
  if (bar) bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ck]'); if (!b) return;
    var v = b.getAttribute('data-ck'); set(v); bar.hidden = true;
    if (v === 'yes') load(); else if (loaded) location.reload();
  });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-cookie-settings]')) show(); });
  /* contact actions -> GA4 events (sent only after consent) */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('a, [data-callback]'); if (!t) return;
    var where = (t.closest('header, footer, .hero, .closing, dialog, #mbar') || {}).id || (t.closest('footer') ? 'footer' : '');
    var p = { page: location.pathname, place: where || t.className.split(' ')[0] || '' };
    if (t.hasAttribute('data-callback')) { p.context = t.getAttribute('data-context') || ''; anTrack('callback_open', p); return; }
    var h = t.getAttribute('href') || '';
    if (h.indexOf('https://wa.me/') === 0) anTrack('whatsapp_click', p);
    else if (h.indexOf('tel:') === 0) anTrack('call_click', p);
    else if (h.indexOf('mailto:') === 0) anTrack('email_click', p);
  });
})();

/* Motion sections start when they come on screen and pause when they leave. */
(function () {
  var els = [].slice.call(document.querySelectorAll('[data-play]'));
  if (!els.length) return;
  if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('playing'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { var need = Math.min(e.boundingClientRect.height, window.innerHeight) * (e.target.classList.contains('ws') ? 0.6 : 0.3); e.target.classList.toggle('playing', e.isIntersecting && e.intersectionRect.height >= need); });
  }, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] });
  els.forEach(function (el) { io.observe(el); });
})();
