/* Zoho Notebook: scroll-linked 3D story.
   Scroll position -> time on a 23.7 s timeline -> every element's pose.
   The page starts with the replica's real full-screen hero; this story is the pinned section right under it.
   Story: a closed spiral notebook opens (the cover flexes as it swings), twelve
   feature icons stand up and float above the pages (each with a shadow on the paper); they are pulled back
   into the book with a swirl, the cover closes, and the book spins and turns into a phone that ends on the
   logo and the security shield on its screen, the security copy, and the sign-up button.
   Feel: scroll is smoothed with a critically damped spring (no stop-start), curves are sine / quart / back
   easings, and the scene breathes and leans a little with the pointer.
   Easing codes: 'o' = ease out (quart), 'i' = ease in (cubic), 'b' = ease out with a small overshoot,
   'l' = linear, default = sine in-out.
   Debug: open scroll3d.html#t=12.5 to jump to a moment on the timeline (counted from the start of the story). */
(function () {
  'use strict';

  var DUR = 23.7;          // seconds on the timeline
  var VH_PER_SEC = 42;     // viewport-heights of scrolling per timeline second
  var $ = function (s) { return document.querySelector(s); };
  var stage = $('#stage'), track = $('#track'), rig = $('#rig');
  var root = document.documentElement;
  // reduced motion (or ?static=1, handy for checking that layout): no pinning, no scroll animation
  var reduce = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]static=1/.test(location.search);
  var finePointer = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);

  // looping background video: fades in once it is really playing; under reduced motion it stays on one still frame
  (function () {
    var bgEl = $('#bg'), vid = $('#bgVideo');
    if (!bgEl || !vid) return;
    var show = function () { bgEl.classList.add('on'); };
    if (reduce) {
      vid.removeAttribute('autoplay'); vid.removeAttribute('loop'); vid.pause();
      var still = function () { try { vid.currentTime = 1.2; } catch (e) {} show(); };
      if (vid.readyState >= 2) still(); else vid.addEventListener('loadeddata', still, { once: true });
      return;
    }
    if (vid.readyState >= 3 && !vid.paused) show();
    vid.addEventListener('playing', show, { once: true });
    vid.addEventListener('loadeddata', function () { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () { show(); }); }, { once: true });
    // the opaque sections below the story (#rest) cover the video completely: stop decoding it while it is out of sight
    var rest = $('#rest'), covered = false, queued = false;
    if (rest) {
      var check = function () {
        queued = false;
        var c = rest.getBoundingClientRect().top <= 0;
        if (c === covered) return;
        covered = c;
        if (c) vid.pause(); else { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
      };
      window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(check); } }, { passive: true });
      window.addEventListener('load', check);
    }
  })();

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
    ['aimeeting', 'AI Meeting Notes', 'Notebook AI automatically transcribes your recordings and turns them into clear, structured notes you can actually use.', 100, 78],
    ['ainotebook', 'Notebook AI', 'Enhance your writing with Notebook’s advanced AI assistant with meaningful suggestions, grammar insights, and content generation.', 102, 92]
  ];
  // where each card's "Read more" goes: the same Zoho Notebook pages the site's own menu and feature sections use
  var FEAT_URL = {
    stories: 'text-card.html', sketch: 'sketch-card.html', reminders: 'organize-your-thoughts.html', collaborate: 'share-and-collaborate.html',
    palette: 'noteboards.html', voice: 'audio-card.html', scan: 'scan-documents.html', whiteboards: 'whiteboards.html',
    clipper: 'web-clipper.html', search: 'search-your-notes.html', aimeeting: 'ai-transcription.html', ainotebook: 'ai/'
  };
  var GRID_X = [466, 634, 802, 970], GRID_Y = [304, 456, 608];   // where the icons stand on the open book
  var TILT = [-3, 4, -2, 3, -4, 2, -3, 4, -2, 3, -4, 2];
  var STAND = 46;          // icons tip up by this much (= the rig's tilt) so they face the viewer
  var PAGE_Z = 36;         // icons start just above the pages (block top is z 26) and the wire loops (top z 38)
  var BASE_Y = 56;         // the icon's pivot / shadow sits this far below the middle of its cell

  /* where each text card sits. A feature card sits on the side of the book its icon stands on (the two left columns of icons ->
     the empty space on the left, the two right columns -> the right), level with the icon's row (top, middle or bottom of the
     book), and it is completely gone before the next icon's card starts, so one card is on screen at a time and the sides
     alternate (left, left, right, right...). Only the
     security card picks a random slot (left or right column, one of three heights); ?seed=7 repeats that pick. */
  var seedM = /[?&]seed=(\d+)/.exec(location.search);
  var rnd = (function () {
    var a = seedM ? (+seedM[1] >>> 0) : ((Math.random() * 4294967296) >>> 0);
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  var SLOTS = [['l', 0], ['l', 1], ['l', 2], ['r', 0], ['r', 1], ['r', 2]];
  var SIDE = function (i) { return (i % 4) < 2 ? 'l' : 'r'; };   // icon columns 0-1 stand left of the gutter, 2-3 right of it
  var PRIV = SLOTS[(rnd() * SLOTS.length) | 0];          // the security card too
  var privEl = $('#t-priv');
  if (privEl) privEl.className += ' at-' + PRIV[0] + ' v' + PRIV[1] + ' tone-4';
  var PDIR = PRIV[0] === 'l' ? 1 : -1;                  // slide-in direction: from the side it sits on

  var spotsEl = $('#spots');
  FEATS.forEach(function (f, i) {
    var key = f[0], w = f[3], h = f[4];
    var cx = GRID_X[i % 4], cy = GRID_Y[(i / 4) | 0];

    var sh = document.createElement('div');
    sh.className = 'p ishadow';
    sh.id = 'ish-' + key;
    sh.style.left = (cx - 62) + 'px';
    sh.style.top = (cy + BASE_Y - 17) + 'px';
    rig.appendChild(sh);

    var el = document.createElement('div');
    el.className = 'p icon';
    el.id = 'icon-' + key;
    el.style.left = (cx - 75) + 'px';
    el.style.top = (cy - 46) + 'px';
    el.style.setProperty('--i', i);
    var bob = document.createElement('div');
    bob.className = 'bob';
    var img = document.createElement('img');
    img.src = 'images/scroll3d/' + key + '.png';
    img.alt = '';
    img.width = w; img.height = h;
    img.style.left = ((150 - w) / 2) + 'px';
    img.style.top = ((92 - h) / 2) + 'px';
    var cap = document.createElement('b');
    cap.id = 'cap-' + key;
    cap.textContent = f[1];
    bob.appendChild(img); bob.appendChild(cap);
    el.appendChild(bob);
    rig.appendChild(el);

    var sp = document.createElement('div');
    sp.className = 'txt spot at-' + SIDE(i) + ' row' + ((i / 4) | 0) + ' tone-' + (i % 6);   // the tone cycles through the six pastel / nude colours
    sp.id = 'spot-' + key;
    var inner = document.createElement('div');
    inner.className = 'in';
    var h3 = document.createElement('h3'); h3.textContent = f[1];
    var p = document.createElement('p'); p.textContent = f[2];
    inner.appendChild(h3); inner.appendChild(p);
    var more = document.createElement('a');            // the site's own "Read more" link (a.btn-read), to this feature's page
    more.className = 'btn-read';
    more.href = 'https://www.zoho.com/notebook/' + FEAT_URL[key];
    more.textContent = 'Read more';
    more.setAttribute('aria-label', 'Read more about ' + f[1]);
    inner.appendChild(more);
    sp.appendChild(inner);
    spotsEl.appendChild(sp);
  });


  /* ---------------- spiral binding: real 3D wire loops ----------------
     Each ring is a circle in the plane across the spine (x-z), built from short strips; every strip is two crossed
     planes (a cross-shaped section) with a lit gradient, so it reads as a round wire from any side. The loop is
     centred inside the page block, so its upper arc rises out of the pages and the rest is buried in the paper. */
  (function () {
    var coils = document.getElementById('coils');
    if (!coils) return;
    var RR = 22, ZC = 16;
    for (var k = 0; k < 11; k++) {
      var ring = document.createElement('div');
      ring.className = 'ring';
      ring.style.top = (270 + 36 * k) + 'px';
      for (var th = -20; th <= 260; th += 20) {
        var a = th * Math.PI / 180;
        var x = RR * Math.cos(a), z = ZC + RR * Math.sin(a);
        var onCover = Math.cos(a) > .08;               // the half that sits under the cover while it is closed
        for (var pl = 0; pl < 2; pl++) {
          var w = document.createElement('i');
          w.className = 'w' + (onCover ? ' wr' : '');
          w.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,' + z.toFixed(2) + 'px) rotateY(' + (90 - th) + 'deg)' + (pl ? ' rotateX(90deg)' : '');
          ring.appendChild(w);
        }
      }
      coils.appendChild(ring);
    }
  })();

  /* ---------------- timeline ---------------- */
  var TR = {};   // id -> { prop: [[time, value, ease], ...] }
  function T(id, prop, kf) { (TR[id] = TR[id] || {})[prop] = kf; }
  // props: op opacity, tx/ty translate (design px), z translateZ, rx/ry 3D rotation (deg),
  //        rot flat rotation (deg, counter-clockwise), sc uniform scale
  var STEP = { parts: 1, phone: 1, lb1: 1, flw: 1 };   // on/off only (these keep their 3D, so they cannot be faded)

  // key moments
  var OPEN0 = .8, OPEN1 = 2.8;                         // the cover swings open
  var PULL0 = 15.0, PULL_STEP = .07, PULL_LEN = 1.0;   // icons are pulled into the gutter, one after another
  var CLOSE0 = 16.2, CLOSE1 = 17.6;                    // the cover swings shut
  var PAN0 = 16.4, PAN1 = 18.0;                        // closed book slides to the middle, camera flattens
  var SPIN0 = 18.0, SPIN1 = 19.9;                      // the book spins a full turn
  var SWAP = SPIN0 + (SPIN1 - SPIN0) / 3;              // ...and when it is edge-on (-90 deg) the book becomes the phone
  var PAN_X = -167.5;                                  // closed book centre (887.5) -> screen centre (720)

  // camera: the rig tilts like a table seen from above, then flattens to face the viewer
  T('rig', 'rx', [[OPEN0, 58], [3.2, 46], [PAN0, 46], [PAN1, 0]]);
  T('rig', 'rz', [[OPEN0, -28], [3.2, 0]]);
  // the book (closed, then open) sits lower on the stage, nearer the table and clear of the copy at the top;
  // it comes back to the middle as it closes and pans
  var BOOK_DY = 84;
  T('rig', 'ty', [[0, BOOK_DY], [PAN0, BOOK_DY], [PAN1, 0]]);
  // the cover swings open around the spine, and later closes again; its outer strips lag / lead a little so it flexes
  T('hinge', 'ry', [[OPEN0, 0], [OPEN1, -173.5], [CLOSE0, -173.5], [CLOSE1, 0]]);
  T('hinge', 'z',  [[OPEN0, 28.5], [OPEN1, 5.05], [CLOSE0, 5.05], [CLOSE1, 28.5]]);
  T('seg2', 'ry', [[OPEN0, 0], [OPEN0 + .7, -6], [OPEN0 + 1.3, -4], [OPEN1, -3.5], [CLOSE0, -3.5], [CLOSE0 + .6, 5], [CLOSE0 + 1.1, 3], [CLOSE1, 0]]);
  T('seg3', 'ry', [[OPEN0, 0], [OPEN0 + .7, -9], [OPEN0 + 1.3, -6], [OPEN1, -2.5], [CLOSE0, -2.5], [CLOSE0 + .6, 7], [CLOSE0 + 1.1, 4], [CLOSE1, 0]]);
  // the cover's shadow passes over the right-hand page as it lifts / lands
  T('pageShade', 'op', [[OPEN0, 0], [1.6, .5], [OPEN1, 0], [CLOSE0 - .1, 0], [CLOSE0 + .7, .5], [CLOSE1, 0]]);
  // the book group: slides to the middle, lifts, tips a little and spins
  T('book', 'tx', [[PAN0, 0], [PAN1, PAN_X]]);
  T('book', 'ry', [[SPIN0, 0], [SPIN1, -360]]);
  T('book', 'rx', [[SPIN0, 0], [SPIN0 + .95, -9], [SPIN1, 0]]);
  T('book', 'z',  [[SPIN0, 0], [SPIN0 + .95, 120], [SPIN1, 0]]);
  T('shadowR', 'tx', [[PAN0, 0], [PAN1, PAN_X]]);
  T('shadowR', 'op', [[SPIN0, 1], [SPIN0 + .5, 0]]);
  // the phone floats: a soft flat shadow under it once it has turned into the phone
  T('phoneShadow', 'tx', [[PAN0, 0], [PAN1, PAN_X]]);
  T('phoneShadow', 'op', [[SWAP + .2, 0], [SPIN1, 1]]);
  T('phoneShadow', 'sc', [[SWAP + .2, .5], [SPIN1, 1, 'o']]);
  T('shadowL', 'op', [[1.7, 0], [1.95, 1, 'l'], [16.85, 1], [17.15, 0]]);
  // phones only: pan + zoom so the closed book sits in the middle of a narrow screen
  var M_PAN = [[OPEN0, -118], [3.2, 0]];
  var M_ZOOM = [[OPEN0, .74], [3.2, 1]];

  // the book's parts stay until the swap; the phone takes over at the same instant
  T('parts', 'op', [[SWAP, 1], [SWAP + .01, 0]]);
  T('phone', 'op', [[SWAP, 0], [SWAP + .01, 1]]);

  // a page turns as the cover finishes opening: it lifts off the right-hand page, its outer edge lags behind (curl), and it
  // lands on the left page. It starts and ends looking exactly like the pages under it, so it appears and disappears unseen.
  T('flw', 'op', [[2.45, 0], [2.46, 1], [CLOSE0 - .2, 1], [CLOSE0 - .19, 0]]);
  T('flip', 'ry', [[2.5, -6.5], [3.6, -173.5]]);
  T('flip2', 'ry', [[2.5, 3.5], [2.95, 18], [3.3, 13], [3.6, -3.5]]);
  T('flip3', 'ry', [[2.5, 2.5], [2.95, 13], [3.3, 9], [3.6, -2.5]]);
  // the left-hand pages appear as the cover opens and tuck away as it closes
  ['leftBack', 'edgeLBb', 'edgeLBl', 'lb1', 'edgeBL', 'edgeBLl']
    .forEach(function (id) { T(id, 'op', [[1.7, 0], [1.95, 1, 'l'], [16.85, 1], [17.15, 0]]); });

  // twelve icons: each pops up and stands on the page one by one (with its caption, description and a
  // shadow on the page), floats there, then is pulled into the gutter with a swirl as the book closes
  FEATS.forEach(function (f, i) {
    var key = f[0], id = 'icon-' + key, sid = 'ish-' + key;
    var cx = GRID_X[i % 4], cy = GRID_Y[(i / 4) | 0];
    var tin = 3.7 + .9 * i, tp = tin + .75;
    var ps = PULL0 + PULL_STEP * i, pe = ps + PULL_LEN;
    var lift = 62 + 14 * (i % 3);                     // how high it floats above the page
    var dx = 720 - cx, dy = 450 - cy - BASE_Y;        // gutter, middle of the book
    var tilt = TILT[i];

    T(id, 'op',  [[tin, 0], [tin + .3, 1, 'o'], [pe - .35, 1], [pe, 0, 'l']]);
    T(id, 'z',   [[tin, PAGE_Z], [tp, PAGE_Z + lift, 'b'], [ps, PAGE_Z + lift], [pe, PAGE_Z, 'i']]);
    T(id, 'rx',  [[tin, 0], [tp, -STAND, 'b'], [ps, -STAND], [pe, -10, 'i']]);
    T(id, 'sc',  [[tin, .45], [tp, .9, 'b'], [ps, .9], [pe, .2, 'i']]);
    T(id, 'rot', [[tin, tilt * 3], [tp, tilt, 'o'], [ps, tilt], [pe, tilt + 150, 'i']]);
    T(id, 'ty',  [[tin, 24], [tp, 0, 'o'], [ps, 0], [pe, dy, 'i']]);
    T(id, 'tx',  [[tin, 0], [ps, 0], [pe, dx, 'i']]);
    T('cap-' + key, 'op', [[tin + .3, 0], [tin + .6, 1, 'o'], [ps - .25, 1], [ps, 0]]);

    // ground shadow: grows and drifts as the icon rises, shrinks as it sinks back
    T(sid, 'op', [[tin + .1, 0], [tp, 1, 'o'], [pe - .45, 1], [pe - .1, 0]]);
    T(sid, 'sc', [[tin, .45], [tp, 1, 'o'], [ps, 1], [pe, .3, 'i']]);
    T(sid, 'tx', [[tin, 0], [tp, 14, 'o'], [ps, 14], [pe, dx, 'i']]);
    T(sid, 'ty', [[tin, 0], [tp, 12, 'o'], [ps, 12], [pe, dy, 'i']]);

    // the card: it pops out of the book-facing edge of its side as the icon appears, and has faded and shrunk back towards the
    // book by the moment the next icon's card starts to pop, so the hand-over is seamless and two cards are never on screen
    // together (the render loop also enforces it, see 'lead'). The last card leaves before the icons are pulled in.
    var spot = 'spot-' + key;
    var kx = SIDE(i) === 'l' ? 1 : -1;                          // towards the book
    var cs = tin + .1;
    var last = i + 1 >= FEATS.length;
    var nextCs = 3.7 + .9 * (i + 1) + .1;                       // when the next card starts to pop
    var out = last ? 14.2 : nextCs - .18, olen = last ? .45 : .18;  // gone exactly as the next one starts to pop
    T(spot, 'op', [[cs, 0], [cs + .2, 1, 'o'], [out, 1], [out + olen, 0]]);
    T(spot, 'sc', [[cs, .5], [cs + .55, 1, 'b'], [out, 1], [out + olen, .85, 'i']]);
    T(spot, 'tx', [[cs, 50 * kx], [cs + .55, 0, 'b'], [out, 0], [out + olen, 30 * kx, 'i']]);
    // phones: one card at a time in the bottom panel, rising into place
    var lastM = i === FEATS.length - 1;
    T(spot, 'opM', [[tin + .1, 0], [tin + .4, 1, 'o'], [lastM ? 14.2 : tin + .65, 1], [lastM ? 14.6 : tin + .9, 0]]);
    T(spot, 'tyM', [[tin + .1, 26], [tin + .4, 0, 'b'], [lastM ? 14.2 : tin + .65, 0], [lastM ? 14.6 : tin + .9, -14]]);
    T(spot, 'scM', [[tin + .1, .94], [tin + .4, 1, 'b'], [lastM ? 14.2 : tin + .65, 1], [lastM ? 14.6 : tin + .9, .97]]);
  });

  // on the phone: the logo pops in once it has stopped spinning, then the copy follows
  T('logo', 'op', [[19.7, 0], [20.2, 1, 'o']]);
  T('logo', 'sc', [[19.7, .6], [20.4, 1, 'b']]);

  // text (only the inner element is animated; the wrapper's position comes from CSS)
  // the opening line sits on the blank wall beside the closed notebook and is gone with the first bit of scroll (it drifts up as it fades)
  T('t-hero', 'op', [[0, 1], [.45, 0, 'l']]);
  T('t-hero', 'ty', [[0, 0], [.45, -22, 'o']]);
  // the intro copy (no card) sits under the notebook for as long as the book is open: it is not there while the book is still closed
  // before the scroll starts, comes in as the cover begins to swing open, and fades as the cover closes
  T('t-imag', 'op', [[OPEN0, 0], [OPEN0 + .8, 1, 'o'], [CLOSE0, 1], [CLOSE0 + .8, 0]]);
  T('t-imag', 'ty', [[OPEN0, 16], [OPEN0 + .8, 0, 'o'], [CLOSE0, 0], [CLOSE0 + .8, 10]]);
  // phones: the feature cards use the same slot at the bottom, so there the intro copy shows whenever no card is up
  T('t-imag', 'opM', [[OPEN0, 0], [OPEN0 + .7, 1, 'o'], [3.3, 1], [3.7, 0], [14.6, 0], [15.0, 1, 'o'], [CLOSE0, 1], [CLOSE0 + .8, 0]]);
  T('t-imag', 'tyM', [[OPEN0, 16], [OPEN0 + .7, 0, 'o'], [3.3, 0], [3.7, -16], [14.6, 16], [15.0, 0, 'o'], [CLOSE0, 0], [CLOSE0 + .8, 10]]);
  // next scroll step, security: once the logo has settled it slides down and the shield pops in above it, on the phone screen
  T('logo', 'ty', [[21.0, 0], [21.8, 54, 'o']]);
  T('shield', 'op', [[21.1, 0], [21.6, 1, 'o']]);
  T('shield', 'sc', [[21.1, .4], [21.9, 1, 'b']]);
  T('shield', 'ty', [[21.1, 26], [21.8, 0, 'o']]);
  T('t-priv', 'op', [[21.1, 0], [21.7, 1, 'o']]);
  T('t-priv', 'tx', [[21.1, -40 * PDIR], [21.7, 0, 'o']]);
  T('t-final', 'op', [[22.7, 0], [23.4, 1, 'o']]);
  T('t-final', 'ty', [[22.7, 30], [23.4, 0, 'o']]);

  // resting height of the page on top of the block, and of the cover's shadow on it (the rest is in the CSS)
  var BASE = { shadowR: { z: -2 }, shadowL: { z: -2 }, pageShade: { z: 26.6 } };
  FEATS.forEach(function (f) { BASE['ish-' + f[0]] = { z: 27 }; });

  /* ---------------- sampling ---------------- */
  function ease(e, u) {
    var k;
    if (e === 'o') { k = 1 - u; return 1 - k * k * k * k; }
    if (e === 'i') return u * u * u;
    if (e === 'b') { k = u - 1; return 1 + 2.25 * k * k * k + 1.25 * k * k; }
    if (e === 'l') return u;
    return .5 - .5 * Math.cos(Math.PI * u);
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
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ---------------- elements ---------------- */
  var SCENE_IDS = [];
  var items = {};     // scene elements
  Object.keys(TR).concat(Object.keys(BASE)).forEach(function (id) {
    if (items[id] || id === 'rig' || id.indexOf('t-') === 0 || id.indexOf('spot-') === 0) return;
    var el = document.getElementById(id);
    if (el) { items[id] = el; SCENE_IDS.push(id); }
  });
  var textIds = ['t-hero', 't-imag', 't-priv', 't-final'].concat(FEATS.map(function (f) { return 'spot-' + f[0]; }));
  var texts = {};
  textIds.forEach(function (id) { var w = document.getElementById(id); texts[id] = { wrap: w, inn: w.querySelector('.in') }; });
  var hint = $('#hint'), coilsEl = $('#coils'), phoneEl = $('#phone'), partsEl = $('#parts');

  var ku = 1;               // text travel scales a little with the scene
  var shown = {}, lastT = {}, lastO = {};
  var lastR = -1, lastGx = '', lastOpen = -1;
  var px = 0, py = 0, pxs = 0, pys = 0;   // pointer (-1..1), raw and smoothed
  var ambient = !reduce;

  function render(t, now) {
    // camera: the timeline pose, plus a slow breathing and a lean toward the pointer
    var rx = get('rig', 'rx', t, 0), rz = get('rig', 'rz', t, 0), ry = 0;
    if (ambient) {
      rx += -pys * 2.4 + Math.sin(now / 1500) * .45;
      rz += Math.sin(now / 1900) * .4;
      ry = pxs * 3.2;
    }
    var pre = '';
    if (mobile) pre = 'translateX(' + sample(M_PAN, t).toFixed(1) + 'px) scale3d(' + sample(M_ZOOM, t).toFixed(4) + ',' + sample(M_ZOOM, t).toFixed(4) + ',1) ';
    else { var rty = get('rig', 'ty', t, 0); if (rty) pre = 'translateY(' + rty.toFixed(2) + 'px) '; }
    rig.style.transform = pre + 'rotateX(' + rx.toFixed(3) + 'deg) rotateZ(' + rz.toFixed(3) + 'deg)' + (ry ? ' rotateY(' + ry.toFixed(3) + 'deg)' : '');

    for (var n = 0; n < SCENE_IDS.length; n++) {
      var id = SCENE_IDS[n], el = items[id], b = BASE[id] || {};
      var op = get(id, 'op', t, 1);
      var vis = STEP[id] ? op > .5 : op > .004;
      if (shown[id] !== vis) { el.style.visibility = vis ? '' : 'hidden'; shown[id] = vis; }
      if (!vis) continue;
      if (!STEP[id]) {
        var os = op >= .999 ? '' : op.toFixed(3);
        if (lastO[id] !== os) { el.style.opacity = os; lastO[id] = os; }
      }
      var tx = get(id, 'tx', t, 0), ty = get(id, 'ty', t, 0), z = get(id, 'z', t, b.z || 0);
      var rX = get(id, 'rx', t, b.rx || 0), rY = get(id, 'ry', t, 0);
      var rot = get(id, 'rot', t, 0), sc = get(id, 'sc', t, 1);
      var s = '';
      if (tx || ty || z) s += 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,' + z.toFixed(2) + 'px) ';
      if (rX) s += 'rotateX(' + rX.toFixed(3) + 'deg) ';
      if (rY) s += 'rotateY(' + rY.toFixed(3) + 'deg) ';
      if (rot) s += 'rotate(' + (-rot).toFixed(3) + 'deg) ';
      if (sc !== 1) s += 'scale(' + sc.toFixed(4) + ')';
      if (lastT[id] !== s) { el.style.transform = s; lastT[id] = s; }
    }

    // the right half of each ring hides under the cover while the book is closed
    var hy = get('hinge', 'ry', t, 0);
    var r = clamp01((-hy - 78) / 24);
    if (r !== lastR) { coilsEl.style.setProperty('--r', r.toFixed(3)); lastR = r; }
    // the pages spring up into a valley at the spine as the cover rises past vertical, and flatten under it when it closes
    var ou = clamp01((-hy - 60) / 90), o = ou * ou * (3 - 2 * ou);
    if (Math.abs(o - lastOpen) > .0005) { partsEl.style.setProperty('--o', o.toFixed(4)); lastOpen = o; }
    // glass reflection on the phone slides as it turns and as the pointer moves
    var a = ((get('book', 'ry', t, 0) % 360) + 360) % 360;
    var gx = (25 + 70 * Math.sin(a * Math.PI / 180) + pxs * 14).toFixed(1) + '%';
    if (gx !== lastGx) { phoneEl.style.setProperty('--gx', gx); lastGx = gx; }

    // one feature card at a time: the moment a newer card has started to pop, every older one is removed
    var lead = -1;
    for (var k = 0; k < textIds.length; k++) {
      var tid = textIds[k], tx2 = texts[tid];
      if (!tx2 || tx2.static || tid.indexOf('spot-') !== 0) continue;
      var mq = mobile && TR[tid] && TR[tid].opM ? 'M' : '';
      if (get(tid, 'op' + mq, t, 1) > .01) lead = k;
    }
    for (var k = 0; k < textIds.length; k++) {
      var tid = textIds[k], tx2 = texts[tid];
      if (!tx2 || tx2.static) continue;
      var mv = mobile && TR[tid] && TR[tid].opM;      // phone-only variants of the tracks (opM, tyM, scM...), where there are any
      var q = mv ? 'M' : '';
      var o = (k < lead && tid.indexOf('spot-') === 0) ? 0 : get(tid, 'op' + q, t, 1);
      var v = o > .01;
      if (shown[tid] !== v) { tx2.wrap.style.visibility = v ? 'visible' : 'hidden'; shown[tid] = v; }
      if (!v) continue;
      tx2.inn.style.opacity = o >= .999 ? '' : o.toFixed(3);
      var dx = get(tid, 'tx' + q, t, 0) * ku, dy = get(tid, 'ty' + q, t, 0) * ku, ss = get(tid, 'sc' + q, t, 1);
      var ts = (dx || dy) ? 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)' : '';
      if (ss !== 1) ts += (ts ? ' ' : '') + 'scale(' + ss.toFixed(4) + ')';
      tx2.inn.style.transform = ts;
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
    // phones: the opening stamp (t-hero) sits on the wall above the closed notebook, so it is sized to the room there: its bottom edge, in px
    stage.style.setProperty('--hbot', (vh / 2 + sy - 135 * sc - 10).toFixed(1) + 'px');
    // real header height (hero fills the rest of the first screen) and the fixed bottom bar the mobile menu adds
    var hdrEl = document.querySelector('header'), ctaEl = document.querySelector('.z-bottom-cta-menu');
    root.style.setProperty('--s3d-hdr', (hdrEl ? hdrEl.getBoundingClientRect().height : 0).toFixed(1) + 'px');
    stage.style.setProperty('--cta', (ctaEl ? ctaEl.getBoundingClientRect().height : 0).toFixed(0) + 'px');
    // the site's top bar (it turns fixed and stays over the pinned scene): the top-left card docks right under it. It may not be
    // laid out yet at load time, so a missing or tiny reading falls back to its usual 66px.
    var fixEl = document.querySelector('.product-header-top');
    var fixH = fixEl ? fixEl.getBoundingClientRect().height : 0;
    if (fixH < 40 || fixH > 120) fixH = 66;
    stage.style.setProperty('--s3d-fix', fixH.toFixed(0) + 'px');
    if (!reduce) track.style.height = Math.round(vh + DUR * VH_PER_SEC * vh / 100) + 'px';
  }

  function trackTop() { return track.getBoundingClientRect().top + window.pageYOffset; }   // page offset of the story (below the hero)
  function progress() {
    var max = track.offsetHeight - vh;
    if (max <= 0) return 0;
    var p = -track.getBoundingClientRect().top / max;
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }

  /* ---------------- loop: scroll drives a critically damped spring, so motion eases in and out ---------------- */
  var cur = 0, target = 0, vel = 0, raf = 0, lastNow = 0, onScreen = true;
  var OMEGA = 10.5;   // spring stiffness: about 0.45 s to settle
  function loop(now) {
    raf = 0;
    var dt = lastNow ? Math.min(.05, (now - lastNow) / 1000) : 1 / 60;
    lastNow = now;
    var d = target - cur;
    vel += (OMEGA * OMEGA * d - 2 * OMEGA * vel) * dt;
    cur += vel * dt;
    if (Math.abs(target - cur) < .0007 && Math.abs(vel) < .004) { cur = target; vel = 0; }
    var f = Math.min(1, dt * 3.5);
    pxs += (px - pxs) * f; pys += (py - pys) * f;
    render(cur, now);
    if (onScreen && !document.hidden) raf = requestAnimationFrame(loop); else lastNow = 0;
  }
  function kick() { if (!raf) { lastNow = 0; raf = requestAnimationFrame(loop); } }
  var bootUntil = performance.now() + 2000;   // just after load the browser restores / jumps the scroll: take it as is, no spring
  function onScroll() {
    target = progress() * DUR;
    if (!onScreen || performance.now() < bootUntil) { cur = target; vel = 0; }
    kick();
  }

  /* ---------------- start ---------------- */
  var FINAL_T = DUR - .1;
  if (reduce) {
    // no pinning or scene motion: the copy becomes a normal page, the scene shows its final state
    root.classList.add('s3d-static');
    var list = document.createElement('section');
    list.className = 's3d-list';
    texts['t-hero'].static = true;                    // the opening line is only for the animated story (the heading is in the list below)
    ['t-imag'].forEach(function (id) { list.appendChild(texts[id].wrap); texts[id].static = true; });
    list.appendChild(spotsEl);
    FEATS.forEach(function (f) { texts['spot-' + f[0]].static = true; });
    track.parentNode.insertBefore(list, track);
    layout();
    render(FINAL_T, 0);
    window.addEventListener('resize', function () { layout(); render(FINAL_T, 0); });
    return;
  }

  layout();
  var m = /[#&]t=([\d.]+)/.exec(location.hash);
  if (m) {
    var tt = Math.min(DUR, Math.max(0, parseFloat(m[1])));
    var jump = function () { window.scrollTo(0, Math.round(trackTop() + (track.offsetHeight - vh) * tt / DUR)); };
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    jump();
    window.addEventListener('load', function () { jump(); target = progress() * DUR; cur = target; vel = 0; render(cur, performance.now()); kick(); });
  }
  target = progress() * DUR;
  cur = target;
  render(cur, performance.now());
  window.addEventListener('scroll', onScroll, { passive: true });
  if (finePointer) {
    window.addEventListener('pointermove', function (e) {
      px = (e.clientX / (vw || 1) - .5) * 2;
      py = (e.clientY / (vh || 1) - .5) * 2;
    }, { passive: true });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      onScreen = es[0].isIntersecting;
      if (onScreen) kick();
    }).observe(stage);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  window.addEventListener('resize', function () {
    // keep the same moment of the story when the window changes size, once the story is pinned
    // (small height changes are the mobile address bar showing/hiding: leave the scroll alone)
    var pinned = track.getBoundingClientRect().top <= 0;
    var p = progress(), dW = Math.abs(root.clientWidth - vw), dH = Math.abs(window.innerHeight - vh);
    layout();
    if (pinned && (dW > 0 || dH > 120)) window.scrollTo(0, Math.round(trackTop() + p * (track.offsetHeight - vh)));
    target = progress() * DUR; cur = target; vel = 0; render(cur, performance.now()); kick();
  });
  kick();
})();
