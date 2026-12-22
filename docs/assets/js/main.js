// UNA Envirotech — small site behaviours (menu, reveal on scroll, enquiry form)
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.parentElement.classList.add('menu-ready');
  }

  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.remove('pending'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) {
      io.observe(el);
      el.classList.add('pending');
    });
  }

  var form = document.getElementById('enquiry');
  if (form) {
    var sel = form.querySelector('select');
    var m = /[?&]interest=(\d+)/.exec(location.search);
    if (m && sel && sel.options[+m[1]]) sel.selectedIndex = +m[1];
    var pm = /[?&]product=([^&]*)/.exec(location.search);
    var msg = form.querySelector('textarea');
    if (pm && msg && !msg.value) {
      try { msg.value = form.getAttribute('data-quote') + ' ' + decodeURIComponent(pm[1].replace(/\+/g, ' ')).slice(0, 80) + '.'; } catch (e) {}
    }
    var via = 'wa';
    form.querySelectorAll('button[type=submit]').forEach(function (b) {
      b.addEventListener('click', function () { via = b.getAttribute('data-via'); });
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var lines = [form.getAttribute('data-intro'), ''];
      form.querySelectorAll('input, select, textarea').forEach(function (f) {
        if (f.value.trim()) lines.push(f.name + ': ' + f.value.trim());
      });
      var text = lines.join('\n');
      if (via === 'email') {
        location.href = 'mailto:' + form.getAttribute('data-email') +
          '?subject=' + encodeURIComponent('Enquiry: ' + (sel ? sel.value : '')) +
          '&body=' + encodeURIComponent(text);
      } else {
        window.open('https://wa.me/' + form.getAttribute('data-wa') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      }
    });
    // Prevent default GET submission of personal details if JS fails to load.
    document.getElementById('enquiry-panel').hidden = false;
  }
  // Health Check: open the price terms when arriving at #pricing-terms or clicking the offer badge
  var terms = document.getElementById('terms');
  if (terms) {
    var openTerms = function () { terms.open = true; };
    if (location.hash === '#pricing-terms' || location.hash === '#terms') openTerms();
    document.querySelectorAll('[data-open-terms]').forEach(function (a) { a.addEventListener('click', openTerms); });
  }

  // Product photo lightbox
  var lb = document.getElementById('lightbox');
  var metaEl = document.getElementById('lb-meta');
  if (lb && metaEl) {
    var photos = JSON.parse(metaEl.textContent), cur = 0;
    var img = lb.querySelector('img'), cap = lb.querySelector('.lb-cap'),
        credit = lb.querySelector('.lb-credit'), count = lb.querySelector('.lb-count');
    var esc = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
    var show = function (i) {
      cur = (i + photos.length) % photos.length;
      var p = photos[cur];
      img.src = p.src; img.alt = p.cap;
      cap.textContent = p.cap;
      credit.innerHTML = esc(lb.getAttribute('data-photo')) + ': <a href="' + p.source + '" target="_blank" rel="noopener nofollow">' +
        esc(p.author) + '</a>, <a href="' + p.license_url + '" target="_blank" rel="noopener nofollow">' + esc(p.license) + '</a>, Wikimedia Commons';
      count.textContent = photos.length > 1 ? (cur + 1) + ' / ' + photos.length : '';
      lb.classList.toggle('single', photos.length < 2);
    };
    var open = function (i) {
      show(i);
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
      document.documentElement.classList.add('lb-open');
    };
    var close = function () { if (lb.close) lb.close(); else lb.removeAttribute('open'); };
    lb.addEventListener('close', function () { document.documentElement.classList.remove('lb-open'); });
    document.querySelectorAll('[data-lb]').forEach(function (b) {
      b.addEventListener('click', function () { open(+b.getAttribute('data-lb')); });
    });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
    });
  }
})();

// Analytics: loads Google Analytics 4 and Microsoft Clarity only after the visitor accepts cookies.
// IDs are set in build.py (ANALYTICS). Click events are sent only when analytics has loaded.
(function () {
  var KEY = 'una_cookie_consent';
  var banner = document.getElementById('cookie-banner');
  var loaded = false;
  window.unaTrack = function (name, params) {
    if (window.gtag) window.gtag('event', name, params || {});
    if (window.clarity) window.clarity('event', name);
  };
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function load() {
    if (loaded || !banner) return;
    loaded = true;
    var ga = banner.getAttribute('data-ga4'), cl = banner.getAttribute('data-clarity');
    if (ga) {
      var s = document.createElement('script');
      s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', ga);
    }
    if (cl) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', cl);
      window.clarity('consent');
    }
  }
  if (banner) {
    var c = get();
    if (c === 'granted') load(); else if (c !== 'denied') banner.hidden = false;
    banner.querySelectorAll('[data-consent]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-consent');
        var was = get();
        set(v); banner.hidden = true;
        if (v === 'granted') load();
        else if (was === 'granted' && loaded) location.reload(); // stop tools already running
      });
    });
    document.querySelectorAll('[data-cookie-settings]').forEach(function (b) {
      b.addEventListener('click', function () { banner.hidden = false; });
    });
  }

  // Key events: WhatsApp, phone, email, quote and Health Check buttons
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '';
    var where = location.pathname;
    if (h.indexOf('https://wa.me/') === 0) window.unaTrack('whatsapp_click', { page_path: where });
    else if (h.indexOf('tel:') === 0) window.unaTrack('phone_click', { page_path: where });
    else if (h.indexOf('mailto:') === 0) window.unaTrack('email_click', { page_path: where });
    else if (/[?&]interest=7/.test(h)) window.unaTrack('quote_click', { page_path: where });
    else if (/[?&]interest=0/.test(h)) window.unaTrack('health_check_click', { page_path: where });
  }, true);
  var form = document.getElementById('enquiry');
  if (form) {
    form.querySelectorAll('button[type=submit]').forEach(function (b) {
      b.addEventListener('click', function () { form.setAttribute('data-last-via', b.getAttribute('data-via')); });
    });
    form.addEventListener('submit', function () {
      var sel = form.querySelector('select');
      window.unaTrack('form_submit', { method: form.getAttribute('data-last-via') || 'wa', interest: sel ? sel.value : '' });
    });
  }
})();
