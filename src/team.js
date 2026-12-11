// Planètes : l'équipe du bureau Shorts et son open space, dessinés en cubes.
// Repère du sol : x vers la droite-bas, y vers la gauche-bas, 22 × 16 cases, murs au fond (y = 0 et x = 0).
var TEAM_GFX = (function () {
  var K = 0.42, ORANGE = '#e2764c', DARK = '#1a1233';
  // Un jeu de fonctions de dessin par échelle (u) et par origine à l'écran (ox, oy).
  // trim : couleur du propriétaire du bureau (bandeau en haut des murs).
  // opt.night : bureau éteint (couleurs de nuit) ; opt.partition : mur de gauche en cloison vitrée (bureau voisin).
  function make(U, OX, OY, trim, opt) {
  opt = opt || {};
  var accent = ['#6b5fb0', '#7a6ec0'], LK = Math.max(0.5, U / 29);
  trim = trim || '#ffc23d';

  function local(ox, oy) {
    var s = new VOX.Scene(U, ox, oy); s.lk = LK;
    if (opt.night) {
      var add = s.box;
      s.box = function (x, y, z, w, d, h, c, o) {
        var q = {}; Object.keys(o || {}).forEach(function (k) { q[k] = o[k]; });
        ['top', 'left', 'right', 'lc'].forEach(function (k) { if (q[k]) q[k] = night(q[k]); });
        return add.call(s, x, y, z, w, d, h, night(c), q);
      };
    }
    return s;
  }
  function scene() { return local(OX, OY); }
  function P(x, y, z) { return scene().p(x, y, z || 0); }

  // ---------- Personnage ----------
  // Repère local : a = largeur (0..6), b = profondeur (0..3, 3 = face avant), c = hauteur.
  // face : sens du regard, 'y' et 'x' vers le spectateur, '-y' et '-x' de dos.
  function person(S, cx, cy, opt) {
    opt = opt || {};
    var k = K, f = opt.face || 'y', st = opt.state || 'idle', role = opt.role;
    var side = f === 'y' || f === '-y';
    var x0 = side ? cx - 3 * k : cx - 1.5 * k, y0 = side ? cy - 1.5 * k : cy - 3 * k;
    var bb = [Infinity, Infinity, -Infinity, -Infinity];
    function map(a, b, wa, wb) {
      if (f === 'y') return [x0 + a * k, y0 + b * k, wa * k, wb * k];
      if (f === '-y') return [x0 + (6 - a - wa) * k, y0 + (3 - b - wb) * k, wa * k, wb * k];
      if (f === 'x') return [x0 + b * k, y0 + (6 - a - wa) * k, wb * k, wa * k];
      return [x0 + (3 - b - wb) * k, y0 + a * k, wb * k, wa * k];
    }
    function part(a, b, c, wa, wb, hc, color, o) {
      var m = map(a, b, wa, wb);
      S.box(m[0], m[1], c * k, m[2], m[3], hc * k, color, o);
      [[m[0], m[1], c * k], [m[0] + m[2], m[1] + m[3], (c + hc) * k], [m[0] + m[2], m[1], c * k], [m[0], m[1] + m[3], c * k], [m[0], m[1], (c + hc) * k]].forEach(function (q) {
        var p = S.p(q[0], q[1], q[2]); bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]);
      });
    }
    function anchor(a, b, c) { var m = map(a, b, 0, 0); return S.p(m[0], m[1], c * k); }
    var flat = { line: false };

    if (opt.sel) part(-1, -1, 0, 8, 5, 0, '#ffc23d', { flat: true, line: false, top: 'rgba(255,194,61,0.55)' });
    // Corps commun : pattes, corps, bras, yeux.
    var lift = opt.step ? 0.35 : 0;
    [0.4, 3.2].forEach(function (a) { part(a, 1, lift, 1, 1, 1.6 - lift, ORANGE); });
    [1.8, 4.6].forEach(function (a) { part(a, 1, 0, 1, 1, 1.6, ORANGE); });
    part(0, 0, 1.6, 6, 3, 4, ORANGE);
    part(-1, 1, 2.6, 1, 1, 1.2, ORANGE);
    var up = opt.handUp || !!opt.hold;
    part(6, 1, up ? 4.2 : 2.6, 1, 1, up ? 2.8 : 1.2, ORANGE);
    var eye = st === 'err' ? '#ff5a5a' : DARK, ez = st === 'sleep' ? 3.9 : 3.4, eh = st === 'sleep' ? 0.3 : 1.5;
    part(1.5, 3, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye });
    part(3.8, 3, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye });
    var top = 5.6;

    if (role === 'ecrivain') {
      // Béret, écharpe, plume à la main.
      part(-0.2, -0.2, 5.6, 6.4, 3.4, 0.55, '#8c2a3c'); part(2.6, 1.1, 6.15, 0.8, 0.8, 0.4, '#8c2a3c');
      part(-0.15, -0.15, 4.65, 6.3, 3.3, 0.45, '#2bb3a0'); part(4.1, 3.15, 2.7, 0.9, 0.3, 1.95, '#2bb3a0');
      part(6.15, 1.7, 3.7, 0.4, 0.4, 2.3, '#fbf7ef', { lw: 1.6 }); part(6.2, 1.75, 3.3, 0.3, 0.3, 0.4, DARK, flat);
      top = 6.6;
      if (opt.idea) { part(2.3, 1, 7.7, 1.6, 1.6, 1.6, '#ffe066'); part(2.65, 1.35, 7.2, 0.9, 0.9, 0.5, '#9aa0b8'); top = 9.3; }
    } else if (role === 'son') {
      // Gros casque, enregistreur à la hanche, perche avec bonnette.
      var hp = '#5cc8ff';
      part(-0.8, 0.9, 3.9, 0.8, 1.2, 1.8, hp); part(6, 0.9, 3.9, 0.8, 1.2, 1.8, hp); part(-0.8, 1.1, 5.6, 7.6, 0.8, 0.65, hp);
      part(-1.1, 2.2, 1.5, 0.9, 1.7, 1.4, '#3a3f5c'); part(-1.05, 2.4, 2.9, 0.8, 0.5, 0.18, '#ff5d7a', flat); part(-1.05, 3.0, 2.9, 0.8, 0.5, 0.18, '#6fdc8c', flat);
      part(6.25, 1.3, 3.7, 0.35, 0.35, 5.2, '#8a93ad', { lw: 1.4 });
      part(6.25, 1.3, 8.9, 0.35, 4.6, 0.35, '#8a93ad', { lw: 1.4 });
      part(5.7, 5.4, 8.0, 1.5, 1.5, 1.2, '#a7adbf', { lc: '#4a4560' });
      top = 10.2;
    } else if (role === 'monteur') {
      // Casquette à l'envers, clap sous le bras.
      part(0.4, 0.3, 5.6, 5.2, 2.4, 0.8, '#9b7bff'); part(1.6, -1.1, 5.6, 2.8, 1.4, 0.25, '#7a5be0');
      part(-1.9, 1.6, 3.0, 1.8, 0.5, 1.1, DARK);
      [0, 1, 2].forEach(function (i) { part(-1.9 + i * 0.6, 1.6, 4.1, 0.6, 0.5, 0.35, i % 2 ? DARK : '#f4efe6'); });
      top = 6.4;
    } else if (role === 'publieur') {
      // Casquette verte, cravate, téléphone.
      part(0.4, 0.3, 5.6, 5.2, 2.4, 0.8, '#57c26a'); part(1.6, 2.6, 5.6, 2.8, 1.4, 0.25, '#3f9a50');
      part(2.6, 3, 2.2, 0.8, 0.15, 2.2, '#57c26a', flat); part(2.4, 3, 4.2, 1.2, 0.2, 0.5, '#3f9a50', flat);
      part(6.15, 2.1, 2.5, 0.8, 0.3, 1.5, DARK); part(6.25, 2.38, 2.7, 0.6, 0.06, 1.1, '#ff8fc4', flat);
      top = 6.4;
    } else if (role === 'biblio') {
      // Nœud papillon, lunettes rondes et chariot de bibliothèque.
      part(2.0, 3, 4.6, 0.9, 0.2, 0.7, '#ff5a5a'); part(3.1, 3, 4.6, 0.9, 0.2, 0.7, '#ff5a5a'); part(2.8, 3.05, 4.75, 0.4, 0.2, 0.4, '#c23a3a');
      part(1.2, 3.02, 3.2, 1.4, 0.1, 1.9, '#bdf0ff', { line: false, top: '#bdf0ff' }); part(3.4, 3.02, 3.2, 1.4, 0.1, 1.9, '#bdf0ff', { line: false, top: '#bdf0ff' });
      part(1.5, 3.12, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye }); part(3.8, 3.12, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye });
      part(1.0, 0.5, 5.6, 4, 2, 0.5, '#6b4228'); part(2.2, 0.9, 6.1, 1.6, 1.3, 0.9, '#6b4228');
      // Chariot devant lui.
      part(-1.2, 3.1, 2.9, 8.4, 0.4, 0.35, '#5a5f7a', { lw: 1.4 });
      part(0.6, 3.6, 0.6, 4.8, 3.2, 1.4, '#a0673f');
      [[0.8, 3.8], [4.6, 3.8], [0.8, 5.9], [4.6, 5.9]].forEach(function (w) { part(w[0], w[1], 0, 0.7, 0.7, 0.6, DARK); });
      (opt.load || []).forEach(function (c, i) { part(1.0 + i * 1.2, 4.0, 2.0, 1.0, 2.4, 1.6, c, { lw: 1.4 }); part(1.0 + i * 1.2, 4.0, 3.6, 1.0, 0.8, 0.3, '#ffc23d', flat); });
      top = 7.0;
    }
    if (opt.hold) { part(5.6, 0.7, 7.0, 2.0, 1.6, 1.5, opt.hold, { lw: 1.4 }); part(5.6, 0.7, 8.5, 2.0, 0.5, 0.35, '#ffc23d'); top = Math.max(top, 8.9); }
    if (st === 'err') {
      part(1, 1, top + 1.4, 1.2, 1.2, 1.2, '#9aa0b8', { lc: '#4a4560' }); part(2.6, 1.4, top + 3.0, 0.9, 0.9, 0.9, '#b5bacd', { lc: '#4a4560' });
      part(6.8, 2, top, 1.4, 1.4, 1.4, '#ff4d4d');
    }
    return { bbox: bb, head: anchor(3, 1.5, top + 0.6), err: st === 'err' ? anchor(7.5, 2.7, top + 0.7) : null };
  }

  // ---------- Open space ----------
  function room(shelfLoad, archived) {
    var base = scene(), WH = 7.5;
    base.box(0, -0.6, 0, 22, 0.6, WH, '#4b3f8f', { base: true });
    if (opt.partition) {
      // Cloison vitrée avec montants, côté bureau voisin.
      base.box(-0.6, -0.6, 0, 0.6, 16.6, 0.6, '#3f3582', { base: true, right: '#352c6e' });
      for (var g = 0; g < 4; g++) {
        base.box(-0.5, -0.6 + g * 4.15 + 0.3, 0.6, 0.4, 3.85, WH - 0.6, '#000', { base: true, line: false, left: 'rgba(170,225,255,0.10)', right: 'rgba(170,225,255,0.16)', top: 'rgba(170,225,255,0.3)' });
        base.box(-0.6, -0.6 + g * 4.15, 0.6, 0.6, 0.3, WH - 0.6, '#4b3f8f', { base: true, right: '#3f3582' });
      }
      base.box(-0.6, 15.7, 0.6, 0.6, 0.3, WH - 0.6, '#4b3f8f', { base: true, right: '#3f3582' });
    } else base.box(-0.6, -0.6, 0, 0.6, 16.6, WH, '#3f3582', { base: true, right: '#352c6e' });
    base.box(0, 0, -0.8, 22, 16, 0.8, '#b97a45', { base: true });
    // Parquet uniforme en lames.
    for (var i = 0; i < 22; i++) base.box(i, 0, 0, 1, 16, 0, '#000', { base: true, flat: true, line: false, top: i % 2 ? '#d49b63' : '#cf955d' });
    for (var j = 0; j < 4; j++) base.box(0, j * 4 + (j % 2 ? 2 : 0), 0, 22, 0.06, 0, '#000', { base: true, flat: true, line: false, top: 'rgba(110,60,25,0.35)' });
    base.box(0, -0.6, WH, 22, 0.6, 0.4, trim, { base: true });
    base.box(-0.6, -0.6, WH, 0.6, 16.6, 0.4, trim, { base: true, right: trim });
    base.box(0, 0, 0, 22, 0.12, 0.45, '#352c6e', { base: true, line: false });
    if (!opt.partition) base.box(0, 0, 0, 0.12, 16, 0.45, '#2c245c', { base: true, line: false });
    // Tapis de la table commune.
    base.box(7.2, 5.5, 0, 6.4, 4.8, 0, '#000', { base: true, flat: true, line: false, top: accent[0] });
    base.box(7.5, 5.8, 0, 5.8, 4.2, 0, '#000', { base: true, flat: true, line: false, top: accent[1] });

    // Murs : liège des sujets, écran des coûts, mousse acoustique, fenêtre, néon.
    base.box(1.5, 0, 3.1, 6, 0.25, 3.5, '#c98a4e');
    ['#ffd27a', '#ffd27a', '#9adcff', '#ffb3d6', '#9adcff', '#ffd27a'].forEach(function (c, n) { base.box(1.9 + (n % 3) * 1.9, 0.25, 3.4 + (n < 3 ? 1.5 : 0), 1.5, 0.08, 1.1, c, { lw: 1.2 }); });
    base.box(8.5, 0, 3.2, 5.6, 0.25, 3.4, '#151030');
    for (var a = 0; a < 3; a++) for (var b = 0; b < 2; b++) base.box(15 + a * 2, 0, 2.8 + b * 2, 1.8, 0.3, 1.8, (a + b) % 2 ? '#4a74c9' : '#5b8def');
    if (!opt.partition) {
      base.box(0, 6.8, 3, 0.2, 4.4, 3.6, '#e8e0ff');
      base.box(0.2, 7.1, 3.3, 0.05, 3.8, 3, '#0d0b1e', { line: false, right: '#0d0b1e' });
      [[7.6, 5.6], [8.4, 4.2], [9.3, 5.2], [10.2, 3.8], [10.5, 5.9], [8.9, 6.0]].forEach(function (s) { base.box(0.26, s[0], s[1], 0.02, 0.14, 0.14, '#fff', { line: false, right: '#fff' }); });
    }
    var NE = { line: false, right: '#ff5d9e', top: '#ff9cc7' };
    base.box(0, 12.2, 3.9, 0.15, 3.2, 0.25, '#ff5d9e', NE); base.box(0, 12.2, 7.0, 0.15, 3.2, 0.25, '#ff5d9e', NE);
    base.box(0, 12.2, 3.9, 0.15, 0.25, 3.35, '#ff5d9e', NE); base.box(0, 15.15, 3.9, 0.15, 0.25, 3.35, '#ff5d9e', NE);
    var CY = { line: false, right: '#5ff3ff' };
    base.box(0.05, 13.3, 4.7, 0.12, 0.3, 1.8, '#5ff3ff', CY); base.box(0.05, 13.6, 5.0, 0.12, 0.3, 1.2, '#5ff3ff', CY); base.box(0.05, 13.9, 5.3, 0.12, 0.3, 0.6, '#5ff3ff', CY);

    // Contre les murs : armoire des productions publiées, coin café, coin son.
    base.box(0, 1, 0, 1.8, 4.6, 6.2, '#8a5a3b');
    var FC = ['#57c26a', '#57c26a', '#9b7bff', '#57c26a', '#5cc8ff', '#57c26a', '#57c26a', '#e7e5e4'];
    [0.5, 2.4, 4.3].forEach(function (z, sh) {
      base.box(1.8, 1.1, z - 0.2, 0.2, 4.4, 0.2, '#6b4228', { line: false });
      var n = Math.min(8, Math.max(0, archived - sh * 8));
      for (var f = 0; f < n; f++) base.box(1.8, 1.2 + f * 0.53, z, 0.3, 0.42, 1.1 + ((f * 7 + sh) % 5) * 0.12, FC[(f + sh) % FC.length], { lw: 1.4 });
    });
    base.box(0, 7.3, 0, 1.3, 2.2, 1.7, '#c48a5a');
    base.box(0.15, 7.6, 1.7, 0.9, 0.9, 1.2, '#3a3f5c'); base.box(0.3, 7.75, 2.9, 0.6, 0.6, 0.2, '#5a5f7a');
    base.box(0.4, 8.75, 1.7, 0.45, 0.45, 0.5, '#fbf7ef'); base.box(0.4, 9.0, 1.7, 0.45, 0.45, 0.5, '#ff8fc4');
    // Coin son : table, console, enceintes, flight case.
    base.box(15.6, 1.4, 0, 0.35, 1.2, 1.8, '#9b6a43'); base.box(19.05, 1.4, 0, 0.35, 1.2, 1.8, '#9b6a43');
    base.box(15.5, 1.3, 1.8, 4, 1.4, 0.3, '#c48a5a');
    base.box(16.6, 1.5, 2.1, 1.8, 1.0, 0.35, '#3a3f5c');
    ['#ff5d7a', '#ffc23d', '#6fdc8c', '#5cc8ff'].forEach(function (c, n) { base.box(16.8 + n * 0.38, 1.7, 2.45, 0.22, 0.6, 0.12, c, { line: false }); });
    base.box(15.6, 1.5, 2.1, 0.8, 0.8, 1.3, DARK); base.box(15.75, 2.3, 2.3, 0.5, 0.04, 0.5, '#5a5f7a', { line: false });
    base.box(18.6, 1.5, 2.1, 0.8, 0.8, 1.3, DARK); base.box(18.75, 2.3, 2.3, 0.5, 0.04, 0.5, '#5a5f7a', { line: false });
    base.box(20.0, 1.0, 0, 1.4, 1.2, 1.0, '#5a5f7a'); base.box(20.0, 1.0, 1.0, 1.4, 1.2, 0.15, '#c9d3ee', { line: false });
    var baseFaces = VOX.render([base]);

    // Meubles devant lesquels ou derrière lesquels on passe : un calque chacun, trié en profondeur.
    var groups = [];
    function group(id, fn) { var S = scene(), box = [Infinity, Infinity, -Infinity, -Infinity]; var add = S.box; S.box = function (x, y, z, w, d) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x + w); box[3] = Math.max(box[3], y + d); return add.apply(S, arguments); }; fn(S); groups.push({ id: id, key: (box[0] + box[2]) / 2 + (box[1] + box[3]) / 2, faces: VOX.render([S]) }); }
    function desk(S, x, y, w, d) { S.box(x + 0.1, y + 0.1, 0, 0.35, d - 0.2, 2, '#9b6a43'); S.box(x + w - 0.45, y + 0.1, 0, 0.35, d - 0.2, 2, '#9b6a43'); S.box(x, y, 2, w, d, 0.35, '#c48a5a'); }

    group('pupitre', function (S) {
      S.box(5.3, 2.95, 0, 0.6, 0.5, 1.9, '#9b6a43'); S.box(5.0, 2.8, 0, 1.2, 0.8, 0.2, '#9b6a43');
      S.box(4.6, 2.7, 1.9, 2.0, 1.0, 0.3, '#c48a5a'); S.box(4.6, 2.7, 2.2, 2.0, 0.35, 0.25, '#c48a5a');
      S.box(4.85, 3.1, 2.2, 1.5, 0.5, 0.05, '#fbf7ef', { lw: 1.2 });
      S.box(6.1, 3.15, 2.2, 0.3, 0.3, 0.35, DARK);
    });
    group('livres', function (S) { S.box(2.0, 1.4, 0, 1.0, 0.8, 0.3, '#5cc8ff'); S.box(2.05, 1.45, 0.3, 0.9, 0.7, 0.3, '#ff8fc4'); S.box(2.0, 1.4, 0.6, 1.0, 0.8, 0.3, '#ffc23d'); });
    group('montage', function (S) {
      desk(S, 2.4, 9.6, 4.6, 1.4);
      S.box(3.4, 9.75, 2.35, 0.3, 0.3, 0.4, '#5a5f7a'); S.box(5.4, 9.75, 2.35, 0.3, 0.3, 0.4, '#5a5f7a');
      S.box(2.6, 9.7, 2.75, 2.0, 0.25, 1.45, DARK); S.box(2.75, 9.95, 2.9, 1.7, 0.06, 1.15, '#2a2160', { line: false });
      S.box(2.85, 10.01, 3.65, 1.0, 0.04, 0.22, '#5cc8ff', { line: false }); S.box(3.1, 10.01, 3.35, 0.9, 0.04, 0.22, '#ff8fc4', { line: false }); S.box(2.9, 10.01, 3.05, 1.3, 0.04, 0.22, '#ffc23d', { line: false });
      S.box(4.7, 9.7, 2.75, 2.0, 0.25, 1.45, DARK); S.box(4.85, 9.95, 2.9, 1.7, 0.06, 1.15, '#ffd1e3', { line: false }); S.box(5.5, 10.01, 3.25, 0.45, 0.04, 0.5, '#ff5d7a', { line: false });
      S.box(3.6, 10.35, 2.35, 1.6, 0.45, 0.1, '#e8e0ff');
      S.box(6.3, 9.8, 2.35, 0.6, 0.6, 0.18, '#5a5f7a'); S.box(6.3, 9.8, 2.53, 0.6, 0.6, 0.18, '#8a93ad');
      S.box(6.2, 10.5, 2.35, 0.75, 0.4, 0.5, DARK); [0, 1, 2].forEach(function (i) { S.box(6.2 + i * 0.25, 10.5, 2.85, 0.25, 0.4, 0.16, i % 2 ? DARK : '#f4efe6'); });
    });
    group('publication', function (S) {
      desk(S, 15.0, 9.6, 3.4, 1.4);
      S.box(16.5, 9.75, 2.35, 0.3, 0.3, 0.4, '#5a5f7a');
      S.box(15.6, 9.7, 2.75, 2.2, 0.25, 1.55, DARK); S.box(15.75, 9.95, 2.9, 1.9, 0.06, 1.25, '#c9f2d6', { line: false });
      S.box(16.55, 10.01, 3.05, 0.3, 0.04, 0.7, '#2f9e57', { line: false }); S.box(16.3, 10.01, 3.65, 0.8, 0.04, 0.25, '#2f9e57', { line: false });
      S.box(15.9, 10.35, 2.35, 1.5, 0.45, 0.1, '#e8e0ff');
      S.box(17.6, 9.8, 2.35, 0.4, 0.4, 0.45, '#fbf7ef');
      S.box(18.7, 9.8, 0, 0.7, 1.2, 1.7, '#3a3f5c'); S.box(19.4, 10.0, 1.3, 0.02, 0.2, 0.2, '#6fdc8c', { line: false, right: '#6fdc8c' });
    });
    group('table', function (S) {
      S.box(9.1, 6.8, 0, 0.4, 0.4, 1.6, '#9b6a43'); S.box(11.3, 6.8, 0, 0.4, 0.4, 1.6, '#9b6a43'); S.box(9.1, 8.0, 0, 0.4, 0.4, 1.6, '#9b6a43'); S.box(11.3, 8.0, 0, 0.4, 0.4, 1.6, '#9b6a43');
      S.box(8.8, 6.4, 1.6, 3.2, 2.2, 0.3, '#c48a5a');
      S.box(9.3, 6.8, 1.9, 1.3, 0.9, 0.08, '#8a93ad'); S.box(9.3, 6.75, 1.98, 1.3, 0.1, 0.8, '#5a5f7a');
      S.box(11.2, 7.6, 1.9, 0.35, 0.35, 0.4, '#fbf7ef'); S.box(10.9, 6.7, 1.9, 0.35, 0.35, 0.4, '#5cc8ff');
      S.box(10.3, 7.9, 1.9, 0.6, 0.5, 0.05, '#ffd27a', { lw: 1 }); S.box(9.6, 7.95, 1.9, 0.5, 0.5, 0.05, '#ffb3d6', { lw: 1 });
    });
    group('tube', function (S) {
      S.box(20.0, 12.9, 0, 1.5, 1.5, 0.6, '#5a5f7a');
      S.box(20.25, 13.15, 0.6, 1.0, 1.0, 2.7, '#9fe6ff', { top: '#d8f6ff' });
      S.box(20.0, 12.9, 3.3, 1.5, 1.5, 0.55, '#5a5f7a');
      S.box(20.45, 13.35, 3.85, 0.6, 0.6, 1.0, '#8a93ad');
      S.box(20.2, 14.4, 0.6, 0.9, 0.12, 0.9, '#2a2f48', { line: false });
      S.box(20.4, 14.52, 0.85, 0.5, 0.04, 0.4, '#6fdc8c', { line: false });
    });
    group('plante2', function (S) { S.box(20.5, 4.4, 0, 1.0, 1.0, 0.9, '#c0603f'); S.box(20.3, 4.2, 0.9, 1.4, 1.4, 1.1, '#4caf6a'); S.box(20.6, 4.5, 2.0, 0.8, 0.8, 0.7, '#5fc77c'); });
    groups.push(shelfGroup(shelfLoad));
    return { base: baseFaces, groups: groups };
  }

  // Étagère des reviews, contre le mur de gauche, ouverte vers la pièce.
  function shelfGroup(load) {
    var S = scene(), W = '#8a5a3b';
    S.box(0, 12.0, 0, 0.25, 3.6, 3.3, W);
    S.box(0, 12.0, 0, 1.4, 0.25, 3.3, W);
    S.box(0, 15.35, 0, 1.4, 0.25, 3.3, W);
    [0, 1.1, 2.2].forEach(function (z) { S.box(0.25, 12.25, z, 1.15, 3.1, 0.15, '#a0673f'); });
    S.box(0, 12.0, 3.3, 1.4, 3.6, 0.2, W);
    S.box(0.5, 12.5, 3.5, 0.2, 2.6, 0.8, '#ffc23d');
    (load || []).slice(0, 7).forEach(function (c, i) { S.box(0.45, 12.45 + i * 0.42, 2.35, 0.75, 0.32, 0.8, c, { lw: 1.4, bias: 3 }); });
    ['#57c26a', '#9b7bff', '#57c26a', '#5cc8ff', '#57c26a', '#e7e5e4'].forEach(function (c, i) { S.box(0.45, 12.45 + i * 0.45, 1.25, 0.75, 0.35, 0.75 + (i % 3) * 0.08, c, { lw: 1.4, bias: 3 }); });
    S.box(0.4, 12.5, 0.15, 0.9, 1.2, 0.5, '#c9d3ee', { bias: 3 }); S.box(0.4, 13.9, 0.15, 0.9, 1.2, 0.35, '#c9d3ee', { bias: 3 });
    return { id: 'etagere', key: 0.7 + 13.8, faces: VOX.render([S]) };
  }

  // Étiquettes peintes sur les murs ou les meubles (texte en perspective).
  var SC = U / 29;
  function decal(x, y, z, m) { var p = P(x, y, z); return 'left:' + p[0].toFixed(1) + 'px;top:' + p[1].toFixed(1) + 'px;transform:matrix(' + m.split(',').map(function (v) { return (+v * SC).toFixed(4); }).join(',') + ',0,0)' + (opt.night ? ';filter:brightness(.35)' : ''); }
  var WALL_Y = '0.866,0.5,0,1', WALL_X = '0.866,-0.5,0,1';
  var decals = {
    cork: decal(1.5, 0.25, 6.6, WALL_Y),
    cost: decal(8.5, 0.25, 6.6, WALL_Y),
    neon: decal(0, 15.4, 3.75, WALL_X),
    review: decal(0.7, 15.1, 4.3, WALL_X)
  };

  // Contour de la pièce à l'écran (pour l'éteindre d'un voile sombre).
  function outline() {
    return [[-0.6, -0.6, 7.9], [22, -0.6, 7.9], [22, -0.6, 0], [22, 16, 0], [22, 16, -0.8], [0, 16, -0.8], [-0.6, 16, 0], [-0.6, 16, 7.9]].map(function (q) { return P(q[0], q[1], q[2]); });
  }
  function floor() { return [[0, 0, 0], [22, 0, 0], [22, 16, 0], [0, 16, 0]].map(function (q) { return P(q[0], q[1], q[2]); }); }
  return { U: U, SC: SC, K: K, P: P, floor: floor, night: !!opt.night, scene: scene, local: local, person: person, room: room, shelfGroup: shelfGroup, decals: decals, outline: outline };
  }
  // Couleur de nuit : la teinte assombrie vers le bleu nuit.
  function night(c) {
    if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return c;
    var a = [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }), b = [11, 9, 32];
    return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * 0.62).toString(16)).slice(-2); }).join('');
  }
  return { make: make, K: K, night: night };
})();
