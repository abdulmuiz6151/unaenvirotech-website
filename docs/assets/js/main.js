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
})();
