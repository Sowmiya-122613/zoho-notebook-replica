/* "Note. The cards." pinboard (scroll3d.html): the notes stick on one after another when the page scrolls into view, and, with a
   mouse, each note tilts in 3D towards the pointer. Everything else (layout, tilt at rest, lift on hover/focus) is CSS.      */
(function () {
  'use strict';
  var board = document.querySelector('.pin-board');
  if (!board) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  board.classList.add('pin-js');                       // from here the notes wait, invisible, for their turn
  if (reduce || !('IntersectionObserver' in window)) {
    board.classList.add('is-in');
  } else {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { board.classList.add('is-in'); io.disconnect(); }
    }, { threshold: .25 });
    io.observe(board);
  }

  // pointer tilt: only for a real mouse, never for touch or reduced motion
  if (reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  Array.prototype.forEach.call(board.querySelectorAll('.pin-note'), function (note) {
    var card = note.querySelector('.pin-card'), raf = 0, px = 0, py = 0;
    function apply() {
      raf = 0;
      card.style.setProperty('--tx', (-py * 11).toFixed(2) + 'deg');
      card.style.setProperty('--ty', (px * 13).toFixed(2) + 'deg');
    }
    note.addEventListener('pointermove', function (e) {
      var r = note.getBoundingClientRect();
      px = Math.max(-.5, Math.min(.5, (e.clientX - r.left) / r.width - .5));
      py = Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5));
      card.classList.add('is-tilting');
      if (!raf) raf = requestAnimationFrame(apply);
    });
    note.addEventListener('pointerleave', function () {
      card.classList.remove('is-tilting');
      card.style.removeProperty('--tx'); card.style.removeProperty('--ty');
    });
  });
})();
