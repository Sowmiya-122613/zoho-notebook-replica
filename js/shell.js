/* Zoho Notebook replica: header / scroll / video behaviour (vanilla JS, no tracking, no network calls). */
(function () {
  'use strict';
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var on = function (ev, sel, fn) {
    document.addEventListener(ev, function (e) {
      var t = e.target.closest && e.target.closest(sel);
      if (t) fn.call(t, e, t);
    });
  };

  /* 1. scroll-in classes: same thresholds as zohocustom.js (bottom = entering viewport, middle = half way, top = passed) */
  function reveal() {
    var st = window.pageYOffset, vh = window.innerHeight;
    qa('.content-wrap').forEach(function (el) {
      var top = el.getBoundingClientRect().top + st;
      if (st > top - vh) el.classList.add('bottom-animated');
      if (st > top) el.classList.add('top-animated');
      if (st > top - vh / 2) el.classList.add('middle-animated');
    });
  }
  window.addEventListener('scroll', reveal, { passive: true });
  window.addEventListener('resize', reveal);
  document.addEventListener('DOMContentLoaded', reveal);
  window.addEventListener('load', reveal);

  /* 1b. sticky product bar: the original adds .slide-active to .product-header-top once scrollTop > 200 */
  function stickyBar() {
    var b = q('.product-header-top');
    if (b) b.classList.toggle('slide-active', window.pageYOffset > 200);
  }
  window.addEventListener('scroll', stickyBar, { passive: true });
  window.addEventListener('load', stickyBar);
  stickyBar();

  /* 2. All Products mega menu */
  var menu = q('#zwc-global-menu-container');
  function setDetails(cat) {
    if (!cat) return;
    qa('.zwc-product-category[data-class]').forEach(function (c) {
      var a = c === cat;
      c.classList.toggle('active', a);
      c.setAttribute('aria-expanded', a ? 'true' : 'false');
    });
    qa('.zwc-product-details').forEach(function (d) {
      d.classList.toggle('active', d.classList.contains(cat.getAttribute('data-class')));
    });
  }
  function setTab(i) {
    qa('.zwc-tab-category .zwc-tab-category-list-item').forEach(function (t, k) { t.classList.toggle('active', k === i); });
    qa('.zwc-tab-category-wrap .zwc-tab-category-list').forEach(function (t, k) { t.classList.toggle('active', k === i); });
  }
  function openMenu() {
    if (!menu) return;
    var btn = q('.zwc-all-product');
    btn.classList.add('active');
    btn.setAttribute('aria-expanded', 'true');
    menu.classList.add('active');
    setTab(0);
    setDetails(q('.zwc-product-category[data-class]'));
    document.body.classList.add('zwc-body-hidden');
    if (!q('.zwc-globalmenu-open')) {
      var o = document.createElement('div');
      o.className = 'zwc-globalmenu-open';
      q('main').appendChild(o);
    }
  }
  function closeMenu() {
    if (!menu) return;
    var btn = q('.zwc-all-product');
    btn.classList.remove('active');
    btn.setAttribute('aria-expanded', 'false');
    menu.classList.remove('active');
    document.body.classList.remove('zwc-body-hidden');
    var o = q('.zwc-globalmenu-open');
    if (o) o.remove();
  }
  on('click', '.zwc-all-product', function () { this.classList.contains('active') ? closeMenu() : openMenu(); });
  on('keydown', '.zwc-all-product', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.click(); } });
  on('click', '.zwc-gh-close-btn, .zwc-globalmenu-open', closeMenu);
  on('click', '.zwc-tab-category .zwc-tab-category-list-item:not(a)', function () { setTab(qa('.zwc-tab-category .zwc-tab-category-list-item').indexOf(this)); });
  on('mouseover', '.zwc-product-category[data-class]', function () { setDetails(this); });
  on('click', '.zwc-product-category[data-class]', function () { setDetails(this); });

  /* 3. Notebook product nav dropdowns: open on hover/focus (desktop), tap on touch */
  /* Zoho's CSS shows a dropdown via `li.dropdown.active` and a sub-menu via `.sub-dropdown.active` */
  qa('.product-nav-links li.dropdown').forEach(function (li) {
    li.addEventListener('mouseenter', function () { li.classList.add('active'); });
    li.addEventListener('mouseleave', function () {
      li.classList.remove('active');
      qa('.sub-dropdown.active', li).forEach(function (x) { x.classList.remove('active'); });
    });
  });
  qa('.product-nav-links li.sub-level').forEach(function (li) {
    var sub = q('.sub-dropdown', li);
    if (!sub) return;
    li.addEventListener('mouseenter', function () { sub.classList.add('active'); });
    li.addEventListener('mouseleave', function () { sub.classList.remove('active'); });
  });
  on('click', '.product-nav-links .dropdown-toggle', function () {
    var li = this.parentNode, open = li.classList.contains('active');
    if (li.classList.contains('sub-level')) {
      var sub = q('.sub-dropdown', li);
      if (sub) sub.classList.toggle('active', !open);
      li.classList.toggle('active', !open);
    } else {
      qa('.product-nav-links li.dropdown.active').forEach(function (x) { if (x !== li) x.classList.remove('active'); });
      li.classList.toggle('active', !open);
    }
    this.setAttribute('aria-expanded', String(!open));
  });

  /* 4. search + language dropdowns */
  on('click', '.zgh-search-icon', function (e) {
    e.preventDefault();
    var s = this.closest('.zgh-search');
    s.classList.toggle('active');
    document.body.classList.toggle('zgh-search-active', s.classList.contains('active'));
    var f = q('.zgh-search-field', s); if (f && s.classList.contains('active')) f.focus();
  });
  on('click', '.zgh-search-overlay, .zgh-search-clear', function () {
    var s = this.closest('.zgh-search'); s.classList.remove('active'); document.body.classList.remove('zgh-search-active');
  });
  on('click', '.zgh-localSelect', function (e) { e.preventDefault(); this.parentNode.classList.toggle('active'); });
  on('click', '.zlang-text', function (e) {
    e.preventDefault();
    var box = q('.zlang-container-inner', this.parentNode), open = this.getAttribute('aria-expanded') === 'true';
    this.setAttribute('aria-expanded', String(!open));
    box.classList.toggle('hide', open);
    box.style.display = open ? 'none' : 'block';
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.zgh-localization')) qa('.zgh-localization.active').forEach(function (x) { x.classList.remove('active'); });
    if (!e.target.closest('.product-nav-links')) qa('.product-nav-links .active, .product-nav-links .sub-dropdown.active').forEach(function (x) { x.classList.remove('active'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeMenu(); closeVideo();
    qa('.zgh-search.active').forEach(function (x) { x.classList.remove('active'); });
    document.body.classList.remove('zgh-search-active');
    mobileMenu(false);
  });

  /* 5. mobile menu */
  /* Zoho's CSS: panel is display:none until shown, .zbg adds the backdrop, .active turns the hamburger into a cross */
  function mobileMenu(open) {
    var panel = q('.zmobile-menu-new');
    if (!panel) return;
    document.body.classList.toggle('zmobile-menu-open', open);
    panel.style.display = open ? 'block' : 'none';
    panel.classList.toggle('zbg', open);
    qa('.mobile-menu-icon1, .zhamburger').forEach(function (e) { e.classList.toggle('active', open); });
    var wrap = q('.z-mobile-menu-v2');
    if (wrap) wrap.classList.toggle('moveup', open);
    var inner = q('.zmobile-menu-new-inner');
    if (inner) {
      if (open) requestAnimationFrame(function () { requestAnimationFrame(function () { inner.classList.add('zshow'); }); });
      else inner.classList.remove('zshow');
    }
  }
  on('click', '.zgh-menu, .mobile-menu-icon1', function () { mobileMenu(!document.body.classList.contains('zmobile-menu-open')); });
  on('click', '.zmobile-menu-new', function (e) { if (e.target === this) mobileMenu(false); });
  on('click', '.zmobile-menu-new-content .dropdown-toggle', function () {
    var li = this.parentNode; li.classList.toggle('open');
    this.setAttribute('aria-expanded', String(li.classList.contains('open')));
  });

  /* 6. autoplay videos only while on screen (data-onscroll) */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); }
      });
    }, { threshold: 0.35 });
    qa('video[data-onscroll]').forEach(function (v) { v.muted = true; v.loop = true; io.observe(v); });
  }

  /* 7. "Watch video" modal (WorkDrive embeds load only when clicked) */
  var modal;
  function closeVideo() { if (modal) { modal.remove(); modal = null; document.body.classList.remove('zvideo-open'); } }
  on('click', '[data-video]', function (e) {
    e.preventDefault();
    closeVideo();
    modal = document.createElement('div');
    modal.className = 'zr-video-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = '<div class="zr-video-box"><button class="zr-video-close" aria-label="Close video">&times;</button><iframe allow="autoplay; fullscreen" allowfullscreen title="Video"></iframe></div>';
    q('iframe', modal).src = this.getAttribute('data-video');
    modal.addEventListener('click', function (ev) { if (ev.target === modal || ev.target.className === 'zr-video-close') closeVideo(); });
    document.body.appendChild(modal);
    document.body.classList.add('zvideo-open');
  });
})();
