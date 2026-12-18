/* "Made for all note-takers" (scroll3d.html): the polaroids drop in when the board scrolls into view; with a mouse each one tilts in 3D
   towards the pointer; a tap/click (touch) or Enter/Space (keyboard) opens its thought bubble, a tap elsewhere or Escape closes it.
   Hover and focus are handled in CSS.                                                                                                  */
(function () {
  'use strict';
  var wrap = document.querySelector('.nt-wrap');
  if (!wrap) return;
  var cards = Array.prototype.slice.call(wrap.querySelectorAll('.nt-card'));

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var board = wrap.querySelector('.nt-board');
  board.classList.add('nt-js');                         // from here the polaroids wait, invisible, for their turn
  if (reduce || !('IntersectionObserver' in window)) {
    board.classList.add('nt-in');
  } else {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { board.classList.add('nt-in'); io.disconnect(); }
    }, { threshold: .2 });
    io.observe(board);
  }

  // keep the bubble on screen: below the sticky header, inside the window's sides (it is moved by --dx / --dy, measured when it is about to open)
  function topSafe() {
    var el = document.elementFromPoint(window.innerWidth / 2, 4);
    while (el && el !== document.body) {
      var pos = getComputedStyle(el).position;
      if (pos === 'fixed' || pos === 'sticky') return el.getBoundingClientRect().bottom + 12;
      el = el.parentElement;
    }
    return 12;
  }
  // `scroll`: for a tap or the keyboard, scroll the page so the bubble fits above the header; for a mouse, move the bubble down instead
  function place(card, scroll) {
    var b = card.querySelector('.nt-bubble');
    if (!b) return;
    b.style.removeProperty('--dx'); b.style.removeProperty('--dy');
    var r = card.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    var pz = parseFloat(getComputedStyle(b).getPropertyValue('--pz')) || 0;
    var grow = b.offsetWidth * (pz / (900 - pz)) + 6;      // the pop swells the bubble around its tail
    var growY = b.offsetHeight * (pz / (900 - pz)) + 4;
    var left = r.left + b.offsetLeft - grow, right = r.left + b.offsetLeft + b.offsetWidth + grow, top = r.top + b.offsetTop - growY;
    var dy = Math.max(0, topSafe() - top);
    var dx = left < 4 ? 4 - left : right > vw - 4 ? (vw - 4) - right : 0;
    // Not enough room above the head (the card is near the top of the window), so the bubble would be pushed down by --dy. In the scattered layout that
    // puts it on the face of the person it belongs to; there it moves to the side instead, far enough for its body to clear the head and hair, tail towards them.
    // A card with several people (data-group) has faces all over it, so there the bubble sits right beside the card, tail towards it, and only its body's
    // rim reaches over the card's corner (the frame and backdrop: the faces start further in), as far as data-reach times the card's width (8% unless the
    // card says otherwise: 0 where a face runs to the card's edge). The tail's tip is then the rest of the way (it is a fixed distance inside the body's
    // edge) from the card, as near as it can be without covering a face; the opened polaroid sticks out about 6px past its box, hence the + 6.
    // data-side="left" or "right" (Journal opens left, Research Works right), when the board is 1150px or wider: the bubble opens beside the polaroid, in the empty space to that side, instead
    // of above the head (where it lay over the polaroid above). A left one is the mirrored bubble (tail at its lower right), a right one is not. The tail's tip stays a
    // little way from the card's edge, as for a group card, and the bubble is lowered so that its tip is data-drop (half, unless the card says otherwise) of the way
    // down the polaroid. Nothing there needs the page to scroll, so a tap lowers it the same way.
    var sideAttr = card.getAttribute('data-side'), mirrored = b.classList.contains('is-flip');
    var sideOn = wrap.clientWidth >= 1150 && ((sideAttr === 'left' && mirrored) || (sideAttr === 'right' && !mirrored));   // narrower than this (a window under about 1280px) the empty strips at the sides are too thin: the bubble would lie over its own polaroid, and Research Works' over Teams' caption
    if (sideOn) {
      var sbw = b.offsetWidth, stip = parseFloat(getComputedStyle(b).getPropertyValue('--tip')) || 0;
      var sreach = parseFloat(card.getAttribute('data-reach')); if (isNaN(sreach)) sreach = .08;
      var sdrop = parseFloat(card.getAttribute('data-drop')); if (isNaN(sdrop)) sdrop = .5;
      var sgap = Math.max(10, stip * sbw - r.width * sreach + 6);
      if (mirrored) dx = Math.max((r.left - sgap) - (r.left + b.offsetLeft + sbw - stip * sbw), 4 - left);          // tip to the left of the card, as far left as the window allows
      else dx = Math.min((r.right + sgap) - (r.left + b.offsetLeft + stip * sbw), (vw - 4) - right);               // tip to the right of the card, as far right as the window allows
      var stipY = r.top + b.offsetTop + b.offsetHeight;                                          // the tip is the bubble's lowest point
      dy = Math.max((r.top + sdrop * r.height) - stipY, topSafe() - top);                       // never up under the sticky header
    } else if (dy > 14 && !scroll && wrap.clientWidth >= 1000) {
      var flipped = b.classList.contains('is-flip'), bw = b.offsetWidth, tip = parseFloat(getComputedStyle(b).getPropertyValue('--tip')) || 0;
      var bl = r.left + b.offsetLeft, tipX = flipped ? bl + bw - tip * bw : bl + tip * bw;      // the tail's tip is on the head
      var half = r.width * .18 + 8;                                                              // half the head and hair, with a little air
      var reach = parseFloat(card.getAttribute('data-reach')); if (isNaN(reach)) reach = .08;
      var gap = Math.max(10, tip * bw - r.width * reach + 6);                                    // tip to card box, for a group card
      var side = card.hasAttribute('data-group') ? (flipped ? (r.left - gap) - tipX : (r.right + gap) - tipX)
        : flipped ? (tipX - half) - right : (tipX + half) - left;                                 // body wholly to the left (tail on its right) / to the right
      dx = flipped ? Math.max(side, 4 - left) : Math.min(side, (vw - 4) - right);               // as far as the window allows, if the side is short of room
    }
    if (dy && scroll && !sideOn) window.scrollBy({ top: -Math.round(dy), behavior: reduce ? 'auto' : 'smooth' });
    else if (dy) b.style.setProperty('--dy', Math.round(dy) + 'px');
    if (dx) b.style.setProperty('--dx', Math.round(dx) + 'px');
  }
  cards.forEach(function (card) {
    card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') place(card, false); });
    card.addEventListener('focusin', function () { if (card.matches(':focus-visible')) place(card, true); });
  });

  // open / close by tap. A mouse uses hover instead, and the keyboard uses focus (both are CSS); Escape closes whatever is showing.
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  function closeAll(except) { cards.forEach(function (c) { if (c !== except) c.classList.remove('is-open'); }); }
  cards.forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (fine.matches) return;
      e.stopPropagation();
      var open = !card.classList.contains('is-open');
      closeAll(card);
      if (open) place(card, true);
      card.classList.toggle('is-open', open);
    });
  });
  document.addEventListener('click', function () { closeAll(null); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeAll(null);
    if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('nt-card')) document.activeElement.blur();
  });

  // pointer tilt: only for a real mouse, never for touch or reduced motion
  if (reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  cards.forEach(function (card) {
    var raf = 0, px = 0, py = 0;
    function apply() {
      raf = 0;
      card.style.setProperty('--rx', (-py * 12).toFixed(2) + 'deg');
      card.style.setProperty('--ry', (px * 14).toFixed(2) + 'deg');
    }
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      px = Math.max(-.5, Math.min(.5, (e.clientX - r.left) / r.width - .5));
      py = Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5));
      card.classList.add('is-tilting');
      if (!raf) raf = requestAnimationFrame(apply);
    });
    card.addEventListener('pointerleave', function () {
      card.classList.remove('is-tilting');
      card.style.removeProperty('--rx'); card.style.removeProperty('--ry');
    });
  });
})();
