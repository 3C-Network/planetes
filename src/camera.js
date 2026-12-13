// Planètes : caméra d'un plateau plus grand que l'écran. On glisse pour se déplacer, on zoome à la molette.
// CAMERA.attach(vp, world, { w, h, min, max, area: [x, y, largeur, hauteur] }) → { fit, show(box, s), zoom(f), dragged() }
var CAMERA = (function () {
  function stageK() { return window.STAGE ? STAGE.k : 1; }
  function attach(vp, world, opt) {
    var cam = { s: 1, x: 0, y: 0 }, drag = null, moved = false;
    // opt.area : zone visible [x, y, largeur, hauteur], ou une fonction qui la donne (elle suit la taille de la fenêtre).
    var area = function () { return typeof opt.area === 'function' ? opt.area() : opt.area || [0, 0, 1440, 900]; };
    function apply(anim) {
      world.style.transition = anim ? 'transform .55s cubic-bezier(.4,0,.2,1)' : 'none';
      world.style.transform = 'translate(' + cam.x.toFixed(1) + 'px,' + cam.y.toFixed(1) + 'px) scale(' + cam.s.toFixed(3) + ')';
    }
    // Cadre la zone [x0, y0, x1, y1] du plateau dans la zone visible, à l'échelle s (ou au mieux).
    function show(b, s, anim) {
      var bw = b[2] - b[0], bh = b[3] - b[1], A = area();
      cam.s = s || Math.min(A[2] / bw, A[3] / bh);
      cam.s = Math.max(opt.min || 0.3, Math.min(opt.max || 1.8, cam.s));
      cam.x = A[0] + A[2] / 2 - (b[0] + bw / 2) * cam.s;
      cam.y = A[1] + A[3] / 2 - (b[1] + bh / 2) * cam.s;
      apply(anim !== false);
    }
    function fit(anim) { show([0, 0, opt.w, opt.h], null, anim); }
    function zoomAt(sx, sy, f, anim) {
      var ns = Math.max(opt.min || 0.3, Math.min(opt.max || 1.8, cam.s * f));
      cam.x = sx - (sx - cam.x) * ns / cam.s; cam.y = sy - (sy - cam.y) * ns / cam.s; cam.s = ns;
      apply(anim);
    }
    vp.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('textarea,input,[data-nodrag]')) return;
      drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; moved = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var k = stageK(), dx = (e.clientX - drag.x) / k, dy = (e.clientY - drag.y) / k;
      if (Math.abs(dx) + Math.abs(dy) > 5) { moved = true; vp.classList.add('grabbing'); }
      if (!moved) return;
      cam.x = drag.cx + dx; cam.y = drag.cy + dy; apply(false);
    });
    window.addEventListener('pointerup', function () { if (!drag) return; drag = null; vp.classList.remove('grabbing'); setTimeout(function () { moved = false; }, 0); });
    vp.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = document.getElementById('stage').getBoundingClientRect(), k = stageK();
      zoomAt((e.clientX - r.left) / k, (e.clientY - r.top) / k, e.deltaY < 0 ? 1.12 : 1 / 1.12, false);
    }, { passive: false });
    return {
      cam: cam, apply: apply, fit: fit, show: show,
      zoom: function (f) { var A = area(); zoomAt(A[0] + A[2] / 2, A[1] + A[3] / 2, f, true); },
      dragged: function () { return moved; }
    };
  }
  return { attach: attach };
})();
