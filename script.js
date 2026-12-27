(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  // ---- Appearance: theme (mono | ink) + mode (light | dark) ----
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var settings = document.getElementById('settings');
  var settingsBtn = document.getElementById('settingsBtn');

  function syncUI() {
    // browser bar colour follows the page background
    themeMeta.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#0a0a0a');
    var pal = root.getAttribute('data-palette'), mode = root.getAttribute('data-theme');
    document.querySelectorAll('[data-set-palette]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.setPalette === pal); });
    document.querySelectorAll('[data-set-theme]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.setTheme === mode); });
  }
  function setMode(m) { root.setAttribute('data-theme', m); localStorage.setItem('pf-theme', m); syncUI(); }
  function setPalette(p) { root.setAttribute('data-palette', p); localStorage.setItem('pf-palette', p); syncUI(); }
  syncUI();

  document.getElementById('themeToggle').addEventListener('click', function () {
    setMode(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });
  document.querySelectorAll('[data-set-theme]').forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.setTheme); });
  });
  document.querySelectorAll('[data-set-palette]').forEach(function (b) {
    b.addEventListener('click', function () { setPalette(b.dataset.setPalette); });
  });

  function openSettings(open) {
    settings.classList.toggle('open', open);
    settingsBtn.setAttribute('aria-expanded', open);
  }
  settingsBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    openSettings(!settings.classList.contains('open'));
  });
  document.getElementById('settingsClose').addEventListener('click', function () { openSettings(false); });
  document.addEventListener('click', function (e) {
    if (settings.classList.contains('open') && !settings.contains(e.target)) openSettings(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') openSettings(false); });

  // ---- Top bar turns solid; dock appears once the profile buttons scroll away ----
  var bar = document.getElementById('bar');
  var dock = document.getElementById('dock');
  addEventListener('scroll', function () { bar.classList.toggle('solid', scrollY > 8); }, { passive: true });
  new IntersectionObserver(function (entries) {
    var e = entries[0];
    dock.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0);
  }).observe(document.getElementById('heroActions'));

  // ---- Reveal sections on scroll ----
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('.sec, .cta').forEach(function (el) {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal'); io.observe(el); }
  });

  // ---- Count-up numbers ----
  if (!reduce) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
      var start = null, dur = 1300, delay = 600;
      el.textContent = (0).toFixed(dec);
      (function tick(t) {
        if (start === null) start = t + delay;
        var p = Math.max(0, Math.min((t - start) / dur, 1));
        el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(dec);
        if (p < 1) requestAnimationFrame(tick);
      })(performance.now());
    });
  }

  // ---- Show more: long lists start with their first few items ----
  document.querySelectorAll('[data-more]').forEach(function (list) {
    var limit = +list.dataset.more, items = [].slice.call(list.children);
    if (items.length <= limit) return;
    items.slice(limit).forEach(function (el) { el.classList.add('extra'); });
    var hidden = items.length - limit;
    var btn = document.createElement('button');
    btn.className = 'more-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span>Show ' + hidden + ' more</span><i class="ph ph-caret-down"></i>';
    btn.addEventListener('click', function () {
      var open = list.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      btn.firstChild.textContent = open ? 'Show less' : 'Show ' + hidden + ' more';
    });
    list.after(btn);
  });

  // ---- Toast ----
  var toast = document.getElementById('toast'), timer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('show'); }, 2000);
  }

  // ---- Placeholder links (resume) ----
  document.querySelectorAll('[data-placeholder]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); say('Coming soon'); });
  });

  // ---- Documents: view (sheet) + download ----
  // Local files (docs/…) are checked first, so a missing file says
  // "not uploaded yet" instead of opening an error page.
  function exists(url) {
    if (/^https?:/.test(url)) return Promise.resolve(true);
    return fetch(url, { method: 'HEAD' }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }
  function download(url, name) {
    exists(url).then(function (ok) {
      if (!ok) { say('Not uploaded yet'); return; }
      fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
        var ext = (b.type.split('/')[1] || 'pdf').replace('jpeg', 'jpg');
        var a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = /\.\w+$/.test(name) ? name : name + '.' + ext;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        say('Downloading…');
      }).catch(function () { window.open(url, '_blank', 'noopener'); });
    });
  }

  var viewer = document.getElementById('viewer');
  var viewerBody = document.getElementById('viewerBody');
  var viewerDl = document.getElementById('viewerDl');
  var lastFocus;

  function openModal(m) { lastFocus = document.activeElement; m.hidden = false; document.body.style.overflow = 'hidden'; m.querySelector('[data-close]').focus(); }
  function closeModal(m) {
    m.hidden = true; document.body.style.overflow = '';
    if (m === viewer) viewerBody.innerHTML = '';
    if (lastFocus) lastFocus.focus();
  }
  viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target.closest('[data-close]')) closeModal(viewer); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!viewer.hidden) closeModal(viewer);
  });

  document.querySelectorAll('[data-doc]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = b.dataset.doc, name = b.dataset.docName || 'document';
      exists(url).then(function (ok) {
        if (!ok) { say(b.dataset.docTitle + ' — not uploaded yet'); return; }
        document.getElementById('viewerTitle').textContent = b.dataset.docTitle;
        viewerBody.innerHTML = '';
        if (b.dataset.docKind === 'pdf') {
          var f = document.createElement('iframe'); f.src = url; f.title = b.dataset.docTitle; viewerBody.appendChild(f);
        } else {
          var img = document.createElement('img'); img.src = url; img.alt = b.dataset.docTitle; viewerBody.appendChild(img);
        }
        viewerDl.onclick = function () { download(url, name); };
        openModal(viewer);
      });
    });
  });

  document.querySelectorAll('[data-download]').forEach(function (b) {
    b.addEventListener('click', function () { download(b.dataset.download, b.dataset.docName || 'document'); });
  });

  // ---- Share ----
  document.getElementById('shareBtn').addEventListener('click', function () {
    var data = { title: 'Selamawit Tesfaye', text: 'FinTech product leader', url: location.href };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    navigator.clipboard.writeText(location.href).then(function () { say('Link copied'); });
  });

  // ---- Save contact (vCard) ----
  var vcard = [
    'BEGIN:VCARD', 'VERSION:3.0',
    'N:Tesfaye;Selamawit;;;', 'FN:Selamawit Tesfaye',
    'TITLE:Senior FinTech Product Manager', 'ORG:Lemlem Pay',
    'TEL;TYPE=CELL:+251911482736', 'EMAIL:selamawit.tesfaye@example.com',
    'URL:' + location.origin + location.pathname, 'ADR;TYPE=WORK:;;;Addis Ababa;;;Ethiopia',
    'END:VCARD'
  ].join('\r\n');
  document.querySelectorAll('[data-vcard]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([vcard], { type: 'text/vcard' }));
      a.download = 'Selamawit-Tesfaye.vcf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      say('Contact saved');
    });
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
