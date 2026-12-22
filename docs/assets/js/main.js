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
        if (f.name === 'website' || f.type === 'checkbox') return;
        if (f.value.trim()) lines.push(f.name + ': ' + f.value.trim());
      });
      var text = lines.join('\n');
      if (window.unaSaveLead) {
        window.unaSaveLead(form, {
          type: 'contact', via: via,
          name: form.querySelector('#f-name').value, company: form.querySelector('#f-company').value,
          phone: form.querySelector('#f-phone').value, email: form.querySelector('#f-email').value,
          interest: sel ? sel.value : '', message: msg ? msg.value : ''
        });
      }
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
    if (a.hasAttribute('data-track')) { window.unaTrack(a.getAttribute('data-track'), { page_path: where }); return; }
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

// Lead capture: saves form submissions to the Google Sheet behind the Apps Script endpoint (set in build.py LEADS).
(function () {
  var t0 = Date.now();
  window.unaSaveLead = function (form, data) {
    var url = form.getAttribute('data-endpoint');
    if (!url) return false;
    var hp = form.querySelector('[name=website]'), mk = form.querySelector('[name=marketing]');
    data.website = hp ? hp.value : '';
    data.marketing = !!(mk && mk.checked);
    data.page = location.pathname; data.lang = form.getAttribute('data-lang') || '';
    data.t = Date.now() - t0;
    try {
      fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
    } catch (e) { return false; }
    if (window.unaTrack) window.unaTrack('lead_saved', { form: data.type });
    return true;
  };

  // Environmental Readiness Self-Check
  var sc = document.getElementById('selfcheck');
  var metaEl = document.getElementById('sc-meta');
  if (!sc || !metaEl) return;
  var meta = JSON.parse(metaEl.textContent);
  var result = document.getElementById('sc-result');
  var state = { score: 0, band: '', answers: '' };
  sc.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var qs = sc.querySelectorAll('.sc-q'), total = 0, missing = 0, gaps = [], ans = [];
    qs.forEach(function (q, i) {
      var c = q.querySelector('input:checked');
      q.classList.toggle('missing', !c);
      if (!c) { missing++; return; }
      var v = +c.value; total += v; ans.push((i + 1) + ':' + v);
      if (v < 2) gaps.push(meta.questions[i]);
    });
    var err = document.getElementById('sc-error');
    if (missing) { err.hidden = false; var first = sc.querySelector('.sc-q.missing'); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    err.hidden = true;
    var b = total >= 16 ? 2 : total >= 10 ? 1 : 0;
    state = { score: total, band: meta.bands[b][0], answers: ans.join(' ') };
    document.getElementById('sc-num').textContent = total;
    document.getElementById('sc-band').textContent = meta.bands[b][0];
    document.getElementById('sc-band-text').textContent = meta.bands[b][1];
    var ul = document.getElementById('sc-gaps'); ul.innerHTML = '';
    var tick = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 8v5"/><circle cx="12" cy="16.5" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9"/></svg>';
    gaps.forEach(function (g) {
      var li = document.createElement('li'); li.innerHTML = tick;
      var sp = document.createElement('span'); sp.innerHTML = '<b></b> '; sp.querySelector('b').textContent = g[0] + ':';
      sp.appendChild(document.createTextNode(g[1])); li.appendChild(sp); ul.appendChild(li);
    });
    if (!gaps.length) { var li1 = document.createElement('li'); li1.textContent = result.getAttribute('data-no-gaps'); ul.appendChild(li1); }
    result.hidden = false; result.focus(); result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.unaTrack) window.unaTrack('self_check_complete', { score: total, band: state.band });
  });
  var lf = document.getElementById('sc-lead');
  if (lf) lf.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!lf.reportValidity()) return;
    var el = lf.elements;
    var d = { type: 'self-check', name: el['name'].value, company: el['company'].value, phone: el['phone'].value, email: el['email'].value,
      interest: lf.getAttribute('data-interest'), score: state.score, band: state.band, answers: state.answers, via: 'form' };
    if (window.unaSaveLead(lf, d)) {
      lf.hidden = true; document.getElementById('sc-thanks').hidden = false;
    } else {
      var text = [lf.getAttribute('data-intro'), '', lf.getAttribute('data-score-word') + ': ' + state.score + '/20 (' + state.band + ')',
        d.name, d.company, d.phone, d.email].filter(Boolean).join('\n');
      if (window.unaTrack) window.unaTrack('form_submit', { method: 'wa', interest: 'self-check' });
      window.open('https://wa.me/' + lf.getAttribute('data-wa') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }
  });
})();

// v2: project pop-ups (native <dialog>) + category filter
(function () {
  function visibleCards(group) {
    return Array.prototype.filter.call(group.querySelectorAll('.pj-card'), function (c) { return !c.hidden; });
  }
  function openModal(id) {
    var d = document.getElementById(id);
    if (!d) return;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    document.documentElement.classList.add('pj-lock');
    var box = d.querySelector('.pj-modal__box'); if (box) box.scrollTop = 0;
  }
  function closeModal(d) {
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  }
  document.querySelectorAll('[data-pj-group]').forEach(function (group) {
    group.addEventListener('click', function (e) {
      var card = e.target.closest('.pj-card');
      if (card) { group._last = card; openModal(card.getAttribute('data-open')); }
    });
  });
  document.querySelectorAll('.pj-modal').forEach(function (d) {
    d.addEventListener('close', function () {
      document.documentElement.classList.remove('pj-lock');
      var g = document.querySelector('[data-open="' + d.id + '"]');
      if (g && !document.querySelector('.pj-modal[open]')) g.focus({ preventScroll: true });
    });
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-close]')) { closeModal(d); return; }
      var step = e.target.closest('[data-step]');
      if (step) {
        var card = document.querySelector('[data-open="' + d.id + '"]');
        var group = card && card.closest('[data-pj-group]');
        if (!group) return;
        var list = visibleCards(group), i = list.indexOf(card);
        var next = list[(i + parseInt(step.getAttribute('data-step'), 10) + list.length) % list.length];
        closeModal(d); openModal(next.getAttribute('data-open'));
      }
    });
  });
  var bar = document.querySelector('.pj-filter');
  if (bar) bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var f = b.getAttribute('data-filter');
    bar.querySelectorAll('button').forEach(function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.pj-grid .pj-card').forEach(function (c) { c.hidden = !(f === 'all' || c.getAttribute('data-cat') === f); });
  });
})();
