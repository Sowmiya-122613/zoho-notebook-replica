/* "Organize" section: the bookshelf clip, cut out and played on a loop as a 3D object.
   The clip (books jump off the floor onto the shelves and sort by colour) is 63 transparent frames (images/organize-shelf/f000..f062.webp,
   24 fps). The loop is: a beat on the messy shelf, the action, a hold on the sorted shelf, then a cross-fade back to the start.
   It plays only while the block is on screen. The 3D look (fixed pose, depth slab, shadow) is in css/shelf3d.css; on a desktop with a mouse
   this script also leans the object a few degrees toward the pointer. Reduced motion, or ?static=1, shows the sorted shelf and nothing moves. */
(function () {
  'use strict';
  var root = document.querySelector('.s3d-shelf');
  if (!root) return;
  var cv = root.querySelector('.s3d-shelf-cv');
  var ctx = cv.getContext('2d');
  var pattern = root.getAttribute('data-frames');
  var N = parseInt(root.getAttribute('data-count'), 10) || 1;
  var FPS = parseFloat(root.getAttribute('data-fps')) || 24;
  var still = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]static=1\b/.test(location.search);

  // loop timeline, in seconds
  var HOLD0 = .35, PLAY = N / FPS, HOLD1 = 1.5, FADE = .55, PERIOD = HOLD0 + PLAY + HOLD1 + FADE;

  var imgs = new Array(N), started = false, visible = false, raf = 0, t0 = 0, lastKey = '';

  function url(i) { return pattern.replace('%03d', ('00' + i).slice(-3)); }
  function ok(i) { return imgs[i] && imgs[i].ok; }
  function best(i) { for (var k = i; k >= 0; k--) if (ok(k)) return k; return -1; }   // newest loaded frame at or before i

  function show(a, b, k) {
    var key = a + '|' + b + '|' + (k * 40 | 0);
    if (key === lastKey) return;
    lastKey = key;
    var w = cv.width, h = cv.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    if (b < 0 || k <= 0) { ctx.drawImage(imgs[a], 0, 0, w, h); return; }
    // cross-fade (premultiplied, so the result stays right where only one of the two frames has paint)
    ctx.globalAlpha = 1 - k; ctx.drawImage(imgs[a], 0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.drawImage(imgs[b], 0, 0, w, h);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  function frameAt(t) {
    var a, b = -1, k = 0;
    if (t < HOLD0) { a = 0; }
    else if (t < HOLD0 + PLAY) { a = Math.min(N - 1, Math.floor((t - HOLD0) * FPS)); }
    else if (t < HOLD0 + PLAY + HOLD1) { a = N - 1; }
    else { a = N - 1; b = 0; k = (t - HOLD0 - PLAY - HOLD1) / FADE; k = k * k * (3 - 2 * k); }
    var ba = best(a);
    if (ba < 0) return;
    if (b >= 0 && (!ok(0) || ba !== a)) b = -1;       // no fade until both ends are loaded
    show(ba, b, k);
  }

  // load the frames a few at a time: the first and last first, then the rest in order
  function start() {
    if (started) return;
    started = true;
    var order = [0, N - 1], i;
    for (i = 1; i < N - 1; i++) order.push(i);
    if (still) order = [N - 1];
    var next = 0, active = 0;
    (function pump() {
      while (active < 4 && next < order.length) {
        (function (idx) {
          active++;
          var im = new Image();
          im.decoding = 'async';
          im.onload = function () { im.ok = true; active--; if (still) show(N - 1, -1, 0); pump(); };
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

  // ---- a gentle lean toward the pointer (mouse only) ----
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var gx = 0, gy = 0, cx = 0, cy = 0;
  if (fine) {
    window.addEventListener('pointermove', function (e) {
      var r = root.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth * .5);
      var dy = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight * .5);
      gx = Math.max(-1, Math.min(1, dx)); gy = Math.max(-1, Math.min(1, dy));
    }, { passive: true });
  }
  function tilt() {
    if (!fine) return;
    cx += (gx - cx) * .07; cy += (gy - cy) * .07;
    var st = root.style;
    st.setProperty('--px', (cx * 7).toFixed(2) + 'deg');          // left / right
    st.setProperty('--py', (cy * -4.5).toFixed(2) + 'deg');       // up / down
    st.setProperty('--shx', (cx * -14).toFixed(1) + 'px');
  }

  // ---- playback: only while the block is on screen ----
  function loop(now) {
    raf = 0;
    if (!visible) return;
    if (!t0) t0 = now;
    frameAt(((now - t0) / 1000) % PERIOD);
    tilt();
    raf = requestAnimationFrame(loop);
  }
  function wake() { if (visible && !raf) { t0 = 0; raf = requestAnimationFrame(loop); } }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[es.length - 1].isIntersecting;
      if (visible) { start(); wake(); }
    }, { rootMargin: '120px 0px' }).observe(root);
    new IntersectionObserver(function (es, o) {           // start loading well before it comes into view
      if (es[es.length - 1].isIntersecting) { start(); o.disconnect(); }
    }, { rootMargin: '1200px 0px' }).observe(root);
  } else { visible = true; start(); wake(); }
})();
