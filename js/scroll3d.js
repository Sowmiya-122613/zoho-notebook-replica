/* Zoho Notebook: scroll-linked 3D story.
   Scroll position -> time on a 20.5 s timeline -> every element's pose.
   The keyframes below are the ones authored in the Figma file
   "Zoho Notebook - 3D scroll animation" (frame "Scroll Stage"), same times, values and easings.
   Easing codes: 'o' = ease out, 'io' = ease in-out (default), 'l' = linear.
   Debug: open scroll3d.html#t=12.5 to jump to a moment on the timeline. */
(function () {
  'use strict';

  var DUR = 20.5;          // seconds on the timeline
  var VH_PER_SEC = 46;     // viewport-heights of scrolling per timeline second
  var $ = function (s) { return document.querySelector(s); };
  var stage = $('#stage'), track = $('#track'), scene = $('#scene'), rig = $('#rig');
  var root = document.documentElement;
  // reduced motion (or ?static=1, handy for checking that layout): no pinning, no scroll animation
  var reduce = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]static=1/.test(location.search);

  /* ---------------- content: twelve features, with the page's own wording ---------------- */
  // key, caption/title, description, icon width, icon height (design px)
  var FEATS = [
    ['stories', 'Journal', 'From daily reflections to niche topics, use Notebook to journal creatively. Add clips, images, tables, or convert voice to text using built-in transcription tools.', 130, 78],
    ['sketch', 'Sketch', 'Take handwritten notes or create visual ideas.', 90, 92],
    ['reminders', 'Organize', 'Organize your notes within notebooks. Add tags and reminders to your notecards to get back to them with ease.', 94, 92],
    ['collaborate', 'Share and collaborate', 'Share notebooks with collaborators and control access: read, write, or share. Perfect for teams, students, educators, and everyone who loves note-making.', 104, 92],
    ['palette', 'Noteboards', 'Manage all your projects and documents with Noteboard, a Kanban-style solution to keep track of your progress and help you complete your tasks before the due date.', 121, 92],
    ['voice', 'Audio', 'Record meetings or lectures, then use the audio to text converter to make them searchable.', 130, 69],
    ['scan', 'Scan and Save', 'Scan anything (documents, books, business cards) using your camera. Export them as PDFs. Just shoot your camera, and it is done.', 92, 92],
    ['whiteboards', 'Whiteboards', 'Brainstorm ideas and sketch your thoughts on the pages of Whiteboard. Share the boards and collaborate on your ideas with your colleagues.', 90, 92],
    ['clipper', 'Web Clipper', 'Use the Notebook Web Clipper to save articles and images from Chrome, Firefox, Safari, and Edge. Bookmark your favorite websites and read them later.', 101, 92],
    ['search', 'Search Smarter', 'Search across your business folders using just a keyword, even within documents and images. Quickly find content, no matter how it was saved: typed, spoken, or scanned.', 92, 92],
    ['aimeeting', 'AI Meeting Notes', 'Notebook AI automatically transcribes your recordings and turns them into clear, structured notes you can actually use.', 118, 92],
    ['ainotebook', 'Notebook AI', 'Enhance your writing with Notebook’s advanced AI assistant with meaningful suggestions, grammar insights, and content generation.', 102, 92]
  ];
  var GRID_X = [466, 634, 802, 970], GRID_Y = [316, 456, 596];   // where the icons sit on the open book
  var PH_X = [650, 721, 792], PH_Y = [320, 400, 480, 560];        // where they land on the phone
  var TILT = [-4, 5, -3, 4, -5, 3, -4, 5, -3, 4, -5, 3];

  var spotsEl = $('#spots');
  FEATS.forEach(function (f, i) {
    var key = f[0], w = f[3], h = f[4];
    var el = document.createElement('div');
    el.className = 'p icon';
    el.id = 'icon-' + key;
    el.style.left = (GRID_X[i % 4] - 75) + 'px';
    el.style.top = (GRID_Y[(i / 4) | 0] - 46) + 'px';
    var img = document.createElement('img');
    img.src = 'images/scroll3d/' + key + '.png';
    img.alt = '';
    img.width = w; img.height = h;
    img.style.left = ((150 - w) / 2) + 'px';
    img.style.top = ((92 - h) / 2) + 'px';
    var cap = document.createElement('b');
    cap.id = 'cap-' + key;
    cap.textContent = f[1];
    el.appendChild(img); el.appendChild(cap);
    rig.appendChild(el);

    var sp = document.createElement('div');
    sp.className = 'txt spot';
    sp.id = 'spot-' + key;
    var inner = document.createElement('div');
    inner.className = 'in';
    var h3 = document.createElement('h3'); h3.textContent = f[1];
    var p = document.createElement('p'); p.textContent = f[2];
    inner.appendChild(h3); inner.appendChild(p); sp.appendChild(inner);
    spotsEl.appendChild(sp);
  });

  /* ---------------- timeline ---------------- */
  var TR = {};   // id -> { prop: [[time, value, ease], ...] }
  function T(id, prop, kf) { (TR[id] = TR[id] || {})[prop] = kf; }
  // props: op opacity, tx/ty translate (design px), z translateZ, rx/ry/rz 3D rotation (deg),
  //        rot flat rotation (deg, counter-clockwise), sc uniform scale

  // camera: the whole rig tilts like a table seen from above, then flattens to face the viewer
  T('rig', 'rx', [[.8, 58], [3, 46], [14.6, 46], [16.8, 0]]);
  T('rig', 'rz', [[.8, -28], [3, 0]]);
  // the cover swings open around the spine
  T('hinge', 'ry', [[.8, 0], [2.6, -180]]);
  // phones only: pan + zoom so the closed book sits in the middle of a narrow screen
  var M_PAN = [[.8, -118], [3, 0]];
  var M_ZOOM = [[.8, .74], [3, 1]];

  var BOOK_OUT = [[15, 1], [16.2, 0]];
  ['shadow', 'backCover', 'page1', 'page2', 'page3', 'page4', 'bookmark', 'coverFront', 'coverBorder', 'coverInside']
    .forEach(function (id) { T(id, 'op', BOOK_OUT); });
  ['leftBack', 'leftPage1', 'leftPage2', 'leftPage3']
    .forEach(function (id) { T(id, 'op', [[1.7, 0], [1.95, 1, 'l'], [15, 1], [16.2, 0]]); });

  // colour burst out of the spine
  T('splash', 'op', [[3.3, 0], [3.8, 1, 'o'], [5.2, 1], [6.8, 0]]);
  T('splash', 'sc', [[3.3, .55], [4.2, 1, 'o']]);

  // twelve icons rise one by one, each with its own caption + description, then fly into the phone
  FEATS.forEach(function (f, i) {
    var key = f[0], id = 'icon-' + key, tin = 3.7 + .9 * i, tp = tin + .6;
    var dx = PH_X[i % 3] - GRID_X[i % 4];
    var dy = PH_Y[(i / 3) | 0] - GRID_Y[(i / 4) | 0] - 7;
    T(id, 'op',  [[tin, 0], [tin + .35, 1, 'o'], [16.8, 1], [17.2, 0]]);
    T(id, 'z',   [[tin, 20], [tp, 95, 'o'], [15.2, 95], [16.6, 30]]);
    T(id, 'sc',  [[tin, .6], [tp, 1, 'o'], [15.2, 1], [16.6, .5]]);
    T(id, 'rot', [[tin, TILT[i] * 3], [tp, TILT[i], 'o'], [15.2, TILT[i]], [16.6, 0]]);
    T(id, 'ty',  [[tin, 24], [tp, 0, 'o'], [15.2, 0], [16.6, dy]]);
    T(id, 'tx',  [[tin, 0], [15.2, 0], [16.6, dx]]);
    T('cap-' + key, 'op', [[tin + .3, 0], [tin + .6, 1, 'o'], [14.6, 1], [15, 0]]);
    var sid = 'spot-' + key;
    if (i < FEATS.length - 1) {
      T(sid, 'op', [[tin + .1, 0], [tin + .4, 1, 'o'], [tin + .65, 1], [tin + .9, 0]]);
      T(sid, 'tx', [[tin + .1, -28], [tin + .4, 0, 'o'], [tin + .65, 0], [tin + .9, 20]]);
    } else {
      T(sid, 'op', [[tin + .1, 0], [tin + .4, 1, 'o'], [14.2, 1], [14.6, 0]]);
      T(sid, 'tx', [[tin + .1, -28], [tin + .4, 0, 'o'], [14.2, 0], [14.6, 20]]);
    }
  });

  // phone, logo, badges
  T('phone', 'op', [[15.2, 0], [16.1, 1, 'o']]);
  T('phone', 'sc', [[15.2, .85], [16.4, 1, 'o']]);
  T('phone', 'z',  [[15.2, -40], [16.4, 0, 'o']]);
  T('logo', 'op', [[17, 0], [17.4, 1, 'o']]);
  T('logo', 'sc', [[17, .6], [17.8, 1, 'o']]);
  T('lock', 'op', [[17.8, 0], [18.3, 1, 'o']]);
  T('lock', 'tx', [[17.8, 70], [18.5, 0, 'o']]);
  T('lock', 'z',  [[17.8, 10], [18.5, 70, 'o']]);
  T('collabBadge', 'op', [[17.9, 0], [18.4, 1, 'o']]);
  T('collabBadge', 'tx', [[17.9, -70], [18.6, 0, 'o']]);
  T('collabBadge', 'z',  [[17.9, 10], [18.6, 70, 'o']]);

  // text (only the inner element is animated; the wrapper's position comes from CSS)
  T('t-hero', 'op', [[.5, 1], [1.3, 0]]);
  T('t-hero', 'tx', [[.5, 0], [1.3, -80]]);
  T('t-imag', 'op', [[2.2, 0], [2.9, 1, 'o'], [3.4, 1], [3.8, 0], [14.7, 0], [15.3, 1, 'o'], [16, 1], [16.5, 0]]);
  T('t-imag', 'ty', [[2.2, 24], [2.9, 0, 'o'], [3.4, 0], [3.8, -24], [14.7, 24], [15.3, 0, 'o'], [16, 0], [16.5, -24]]);
  T('t-priv', 'op', [[18, 0], [18.6, 1, 'o']]);
  T('t-priv', 'tx', [[18, -40], [18.6, 0, 'o']]);
  T('t-collab', 'op', [[18.1, 0], [18.7, 1, 'o']]);
  T('t-collab', 'tx', [[18.1, 40], [18.7, 0, 'o']]);
  T('t-final', 'op', [[19, 0], [19.7, 1, 'o']]);
  T('t-final', 'ty', [[19, 30], [19.7, 0, 'o']]);

  // resting pose of the parts that are not animated in z
  var BASE = {
    shadow: { z: -2 }, page1: { z: 3 }, page2: { z: 6 }, page3: { z: 9 }, page4: { z: 12 },
    leftPage1: { z: 3 }, leftPage2: { z: 6 }, leftPage3: { z: 9 }, bookmark: { z: 10 },
    hinge: { z: 18 }, splash: { z: 6, rx: -46 }, logo: { z: 4 }
  };

  /* ---------------- sampling ---------------- */
  function ease(e, u) {
    if (e === 'o') { var k = 1 - u; return 1 - k * k * k; }
    if (e === 'l') return u;
    return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }
  function sample(kf, t) {
    if (t <= kf[0][0]) return kf[0][1];
    for (var i = 1; i < kf.length; i++) {
      if (t <= kf[i][0]) {
        var a = kf[i - 1], b = kf[i];
        return a[1] + (b[1] - a[1]) * ease(b[2], (t - a[0]) / (b[0] - a[0]));
      }
    }
    return kf[kf.length - 1][1];
  }
  function get(id, prop, t, dflt) { var tr = TR[id]; return tr && tr[prop] ? sample(tr[prop], t) : dflt; }

  /* ---------------- elements ---------------- */
  var SCENE_IDS = [];
  var items = {};     // scene elements
  Object.keys(TR).concat(Object.keys(BASE)).forEach(function (id) {
    if (items[id] || id === 'rig' || id.indexOf('t-') === 0 || id.indexOf('spot-') === 0) return;
    var el = document.getElementById(id);
    if (el) { items[id] = el; SCENE_IDS.push(id); }
  });
  var textIds = ['t-hero', 't-imag', 't-priv', 't-collab', 't-final'].concat(FEATS.map(function (f) { return 'spot-' + f[0]; }));
  var texts = {};
  textIds.forEach(function (id) { var w = document.getElementById(id); texts[id] = { wrap: w, inn: w.querySelector('.in') }; });
  var hint = $('#hint'), bar = $('#bar');

  var ku = 1;   // text travel scales a little with the scene
  var shown = {};

  function render(t) {
    // camera (on phones the closed book is re-centred and a little smaller until it has opened)
    var pre = mobile ? 'translateX(' + sample(M_PAN, t).toFixed(1) + 'px) scale3d(' + sample(M_ZOOM, t).toFixed(4) + ',' + sample(M_ZOOM, t).toFixed(4) + ',1) ' : '';
    rig.style.transform = pre + 'rotateX(' + get('rig', 'rx', t, 0).toFixed(3) + 'deg) rotateZ(' + get('rig', 'rz', t, 0).toFixed(3) + 'deg)';
    for (var n = 0; n < SCENE_IDS.length; n++) {
      var id = SCENE_IDS[n], el = items[id], b = BASE[id] || {};
      var op = get(id, 'op', t, 1);
      var vis = op > .004;
      if (shown[id] !== vis) { el.style.visibility = vis ? 'visible' : 'hidden'; shown[id] = vis; }
      if (!vis) continue;
      el.style.opacity = op >= .999 ? '' : op.toFixed(3);
      var tx = get(id, 'tx', t, 0), ty = get(id, 'ty', t, 0), z = get(id, 'z', t, b.z || 0);
      var rx = get(id, 'rx', t, b.rx || 0), ry = get(id, 'ry', t, 0);
      var rot = get(id, 'rot', t, 0), sc = get(id, 'sc', t, 1);
      var s = '';
      if (tx || ty || z) s += 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,' + z.toFixed(2) + 'px) ';
      if (rx) s += 'rotateX(' + rx.toFixed(3) + 'deg) ';
      if (ry) s += 'rotateY(' + ry.toFixed(3) + 'deg) ';
      if (rot) s += 'rotate(' + (-rot).toFixed(3) + 'deg) ';
      if (sc !== 1) s += 'scale(' + sc.toFixed(4) + ')';
      el.style.transform = s;
    }
    for (var k = 0; k < textIds.length; k++) {
      var tid = textIds[k], tx2 = texts[tid];
      if (!tx2 || tx2.static) continue;
      var o = get(tid, 'op', t, 1);
      var v = o > .01;
      if (shown[tid] !== v) { tx2.wrap.style.visibility = v ? 'visible' : 'hidden'; shown[tid] = v; }
      if (!v) continue;
      tx2.inn.style.opacity = o >= .999 ? '' : o.toFixed(3);
      var dx = get(tid, 'tx', t, 0) * ku, dy = get(tid, 'ty', t, 0) * ku;
      tx2.inn.style.transform = (dx || dy) ? 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)' : '';
    }
    hint.style.opacity = Math.max(0, 1 - t / .4).toFixed(3);
  }

  /* ---------------- layout ---------------- */
  var vw = 0, vh = 0, mobile = false;
  function layout() {
    vw = root.clientWidth; vh = window.innerHeight;
    mobile = vw < 900 || vw / vh < 1;
    var sc, sy = 0;
    if (mobile) { sc = Math.min(vw / 770, (vh * .56) / 560); sy = vh * (.37 - .5); }
    else { sc = Math.min(vw / 1440, vh / 900); }
    root.classList.toggle('is-mobile', mobile);
    stage.style.setProperty('--sc', sc.toFixed(4));
    stage.style.setProperty('--u', sc.toFixed(4) + 'px');
    stage.style.setProperty('--sy', sy.toFixed(1) + 'px');
    ku = Math.max(.6, sc);
    if (!reduce) track.style.height = Math.round(vh + DUR * VH_PER_SEC * vh / 100) + 'px';
  }

  function progress() {
    var max = track.offsetHeight - vh;
    if (max <= 0) return 0;
    var p = -track.getBoundingClientRect().top / max;
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }

  /* ---------------- loop ---------------- */
  var cur = 0, target = 0, raf = 0, last = -1;
  function frame() {
    var d = target - cur;
    cur = Math.abs(d) < .0006 ? target : cur + d * .16;
    if (cur !== last) { render(cur); last = cur; }
    raf = cur !== target ? requestAnimationFrame(frame) : 0;
  }
  function onScroll() {
    var p = progress();
    target = p * DUR;
    bar.style.width = (p * 100).toFixed(2) + '%';
    if (!raf) raf = requestAnimationFrame(frame);
  }

  /* ---------------- start ---------------- */
  if (reduce) {
    // no pinning or scene motion: the copy becomes a normal page, the scene shows its final state
    root.classList.add('s3d-static');
    var list = document.createElement('section');
    list.className = 's3d-list';
    ['t-hero', 't-imag'].forEach(function (id) { list.appendChild(texts[id].wrap); texts[id].static = true; });
    list.appendChild(spotsEl);
    FEATS.forEach(function (f) { texts['spot-' + f[0]].static = true; });
    track.parentNode.insertBefore(list, track);
    layout();
    render(19.8);
    window.addEventListener('resize', function () { layout(); render(19.8); });
    return;
  }

  layout();
  var m = /[#&]t=([\d.]+)/.exec(location.hash);
  if (m) {
    var tt = Math.min(DUR, Math.max(0, parseFloat(m[1])));
    var jump = function () { window.scrollTo(0, Math.round((track.offsetHeight - vh) * tt / DUR)); };
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    jump();
    window.addEventListener('load', function () { jump(); onScroll(); cur = target; render(cur); last = cur; });
  }
  onScroll();
  cur = target; render(cur); last = cur;
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    // keep the same moment of the story when the window changes size
    // (small height changes are the mobile address bar showing/hiding: leave the scroll alone)
    var p = progress(), dW = Math.abs(root.clientWidth - vw), dH = Math.abs(window.innerHeight - vh);
    layout();
    if (dW > 0 || dH > 120) window.scrollTo(0, Math.round(p * (track.offsetHeight - vh)));
    onScroll(); cur = target; render(cur); last = cur;
  });
})();
