/* Control Flex Wiki — sidebar, active nav, copy buttons, language preference.
   Loaded with `defer`, so the DOM is parsed by the time this runs.

   Each language is a separate static tree (/en/..., /zh/...). Switching
   languages is a normal navigation, so there is nothing to swap at runtime;
   this file only remembers the visitor's choice so the redirect stubs that
   catch legacy URLs can honour it. */
(function () {
  var LANG_KEY = 'preferredLang';

  document.querySelectorAll('a[data-set-lang]').forEach(function (a) {
    a.addEventListener('click', function () {
      try { localStorage.setItem(LANG_KEY, a.getAttribute('data-set-lang')); } catch (e) { /* private mode */ }
    });
  });

  /* ---------- mobile sidebar ---------- */
  var sidebar = document.getElementById('sidebar');
  var navToggle = document.getElementById('nav-toggle');
  var backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  document.body.appendChild(backdrop);

  function closeNav() {
    if (sidebar) sidebar.classList.remove('open');
    backdrop.classList.remove('show');
    document.body.classList.remove('nav-open');
  }
  if (navToggle && sidebar) {
    navToggle.addEventListener('click', function () {
      var open = sidebar.classList.toggle('open');
      backdrop.classList.toggle('show', open);
      /* freeze the page behind the drawer so wheel/touch never scrolls it */
      document.body.classList.toggle('nav-open', open);
    });
  }
  backdrop.addEventListener('click', closeNav);
  window.addEventListener('hashchange', closeNav);
  window.addEventListener('resize', function () {
    if (window.innerWidth > 940) closeNav();
  });

  /* ---------- highlight the current page in the sidebar ---------- */
  function normPath(p) {
    return p.slice(-1) === '/' ? p + 'index.html' : p;
  }
  document.querySelectorAll('.sidebar a[href]').forEach(function (a) {
    try {
      var target = new URL(a.getAttribute('href'), location.href);
      if (target.origin === location.origin && normPath(target.pathname) === normPath(location.pathname)) {
        a.classList.add('active');
      }
    } catch (e) { /* ignore */ }
  });

  /* ---------- keep the URL on the section being read ----------
     Reference pages are shared section by section, so the hash follows the
     heading currently at the top of the viewport. replaceState is used on
     purpose: assigning location.hash would scroll the page and would add one
     history entry per heading, so the back button would stop working.
     Sites with no h2/h3 ids (or no headings) are left untouched. */
  var headings = document.querySelectorAll('.content h2[id], .content h3[id]');
  if (headings.length) {
    /* sticky topbar is 58px; a little air below it reads better */
    var SECTION_OFFSET = 88;
    var sectionTimer = null;

    var syncSection = function () {
      sectionTimer = null;
      var active = null;
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top > SECTION_OFFSET) break;
        active = headings[i];
      }
      /* the last heading may never reach the offset line on a short page, but
         only when there is something to scroll in the first place */
      var doc = document.documentElement;
      if (doc.scrollHeight > window.innerHeight + 4 &&
          window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
        active = headings[headings.length - 1];
      }
      var here = location.pathname + location.search;
      var next = active ? here + '#' + active.id : here;
      if (next !== here + location.hash) {
        history.replaceState(null, '', next);
      }
    };

    /* A short timer rather than requestAnimationFrame: the hash only has to
       keep up with the eye, and a timer still runs in a background tab where
       rAF is paused. */
    window.addEventListener('scroll', function () {
      if (sectionTimer) return;
      sectionTimer = setTimeout(syncSection, 80);
    }, { passive: true });
    window.addEventListener('resize', syncSection);
    syncSection();
  }

  /* ---------- copy buttons on code blocks ---------- */
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
    done();
  }

  document.querySelectorAll('pre').forEach(function (pre) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'copy-btn';
    b.textContent = 'Copy';
    b.addEventListener('click', function () {
      var code = pre.querySelector('code');
      var text = code ? code.innerText : pre.innerText;
      function done() {
        b.textContent = '✓';
        setTimeout(function () { b.textContent = 'Copy'; }, 1200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    });
    pre.appendChild(b);
  });
})();
