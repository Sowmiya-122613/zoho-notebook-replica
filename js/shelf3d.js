/* "Organize" section: the bookshelf clip as a scroll-driven 3D card.
   The clip (books jump off the floor onto the shelves and sort by colour) is split into frames (images/shelf/f000..f055.webp).
   As the card scrolls through the screen, the frame that goes with the scroll position is drawn on a canvas, and the card is turned in 3D
   (perspective, rotateX / rotateY / rotateZ, translateZ) with a sheen and a floor shadow that follow it. Scrolling back plays it backwards.
   Reduced motion, or ?static=1, shows the finished shelf flat. */
(function () {
  'use strict';
  var root = document.querySelector('.s3d-shelf');
  if (!root) return;
  var cv = root.querySelector('.s3d-shelf-cv');
  var ctx = cv.getContext('2d');
  var pattern = root.getAttribute('data-frames');
  var N = parseInt(root.getAttribute('data-count'), 10) || 1;
  var still = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]static=1\b/.test(location.search);

  var imgs = new Array(N), want = still ? N - 1 : 0, shown = -1, started = false;

  function url(i) { return pattern.replace('%03d', ('00' + i).slice(-3)); }

  // nearest frame that is already loaded, looking back first (so a gap never jumps ahead of the scroll)
  function nearest(i) {
    var k;
    for (k = i; k >= 0; k--) if (imgs[k] && imgs[k].ok) return k;
    for (k = i + 1; k < N; k++) if (imgs[k] && imgs[k].ok) return k;
    return -1;
  }
  function draw() {
    var i = nearest(want);
    if (i < 0 || i === shown) return;
    shown = i;
    ctx.drawImage(imgs[i], 0, 0, cv.width, cv.height);
  }
  function start() {
    if (started) return;
    started = true;
    // first and last frames first, then the rest in order
    var order = [0, N - 1], i;
    for (i = 1; i < N - 1; i++) order.push(i);
    if (still) order = [N - 1];
    // a few at a time, so the page's other downloads are not starved
    var next = 0, active = 0;
    (function pump() {
      while (active < 4 && next < order.length) {
        (function (idx) {
          active++;
          var im = new Image();
          im.decoding = 'async';
          im.onload = function () { im.ok = true; active--; draw(); pump(); };
          im.onerror = function () { active--; pump(); };
          im.src = url(idx);
          imgs[idx] = im;
        })(order[next++]);
      }
    })();
  }

  if (still) {
    root.className += ' is-static';
    start();
    return;
  }

  // load when it is near the screen
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { start(); io.disconnect(); }
    }, { rootMargin: '1000px 0px' });
    io.observe(root);
  } else {
    start();
  }

  // ---- scroll -> pose ----
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ss(a, b, x) { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }

  function pose(p, k) {
    var into = 1 - ss(.06, .5, p);            // 1 while it arrives, 0 when it is square on
    var out = ss(.5, .94, p);                 // 0 -> 1 as it leaves
    var s = out * .55 - into;                 // -1 (arriving, turned to the left) ... 0 ... +.55 (leaving, turned to the right)
    var bump = ss(.15, .5, p) * (1 - ss(.5, .95, p));
    return {
      ry: 30 * k * s,
      rx: 14 * k * (into - .6 * out),
      rz: -2.2 * k * s,
      tz: 70 * bump - 90 * (1 - ss(0, .4, p)),
      sc: .94 + .06 * ss(0, .5, p) - .03 * out,
      s: s
    };
  }

  var target = 0, cur = 0, raf = 0, wasAt = -1;
  function measure() {
    var r = root.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
    target = clamp01((vh - r.top) / (vh + r.height));
  }
  function render() {
    var k = window.innerWidth < 768 ? .55 : 1;
    var q = pose(cur, k);
    var st = root.style;
    st.setProperty('--rx', q.rx.toFixed(2) + 'deg');
    st.setProperty('--ry', q.ry.toFixed(2) + 'deg');
    st.setProperty('--rz', q.rz.toFixed(2) + 'deg');
    st.setProperty('--tz', q.tz.toFixed(1) + 'px');
    st.setProperty('--sc', q.sc.toFixed(4));
    st.setProperty('--gx', (50 + 62 * q.s).toFixed(1) + '%');
    st.setProperty('--shx', (-q.ry * 1.3).toFixed(1) + 'px');
    st.setProperty('--shs', (1 - Math.abs(q.s) * .12).toFixed(3));
    want = Math.round(ss(.2, .52, cur) * (N - 1));          // the books finish sorting about when the card is centred
    draw();
  }
  function tick() {
    raf = 0;
    measure();
    var d = target - cur;
    if (Math.abs(d) < .0004) { cur = target; render(); return; }
    cur += d * .16;                            // follow the scroll a little behind it, so the turn feels weighted
    render();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  window.addEventListener('load', function () { measure(); cur = target; render(); });
  measure(); cur = target; render();
})();
