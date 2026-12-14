// Planètes : l'équipe et son usine, dessinées en cubes.
// Une usine = deux étages de 36 × 24 cases, montrés en vue éclatée (l'étage flotte au-dessus du rez-de-chaussée)
// et reliés par un ascenseur vitré. Repère du sol : x vers la droite-bas, y vers la gauche-bas, murs au fond (x = 0, y = 0).
//   Étage (production) : Écriture (Plume), Son (Écho), Relecture (Loupe), Montage (Raccord, et Bobine qui trouve les médias), Publication (Buzz).
//   Rez-de-chaussée (accueil) : bibliothèque des validations et archives, cafétéria, salle de réunion, expédition.
var TEAM_GFX = (function () {
  var K = 0.36, ORANGE = '#e2764c', DARK = '#1a1233';
  var W = 36, D = 24, FZ = 34, WH = 4.2;
  var EY = 16.4; // ascenseur : cabine contre le mur de gauche, y = EY .. EY + 3.2

  // ---------- Plan de circulation : [étage, x, y, regard à l'arrivée] ----------
  // Couloir central (y = 10 .. 13.5) ; pièces du fond (y < 10) et de devant (y > 13.5), une porte chacune.
  var NODES = {
    // Étage 1 : couloir, palier de l'ascenseur, cinq studios.
    C1a: [1, 4.2, 11.75], PLd: [1, 7.0, 11.75], RAd: [1, 13.8, 11.75], ECd: [1, 18.6, 11.75], BZd: [1, 28.0, 11.75], RLd: [1, 31.0, 11.75],
    L1: [1, 4.2, 18.0], A1: [1, 1.5, 18.0, 'x'],
    PLi: [1, 7.0, 8.4], PLh: [1, 8.1, 4.7, '-y'], PLp: [1, 10.9, 7.2, '-y'], PLq: [1, 4.4, 8.4], PLr: [1, 4.4, 2.6, '-y'],
    ECi: [1, 18.6, 8.4], ECh: [1, 17.2, 4.7, '-y'], ECp: [1, 14.2, 7.2, '-y'], ECb: [1, 22.2, 8.4], ECr: [1, 22.2, 2.7, 'y'],
    RLi: [1, 31.0, 8.4], RLh: [1, 29.5, 4.7, '-y'], RLp: [1, 26.2, 7.2, '-y'], RLr: [1, 33.8, 4.6, '-y'],
    RAi: [1, 13.8, 17.4], RAh: [1, 10.2, 17.4, '-y'], RAp: [1, 19.4, 16.4, '-y'], RAr: [1, 16.0, 21.6, 'x'],
    // Bobine partage la salle de montage : son bureau longe la cloison de gauche.
    BOh: [1, 8.9, 19.8, '-x'], BOp: [1, 8.0, 17.1, '-x'], BOr: [1, 8.4, 22.5, '-x'],
    BZi: [1, 28.0, 18.6], BZh: [1, 31.2, 17.4, '-y'], BZp: [1, 22.4, 16.6, '-y'], BZr: [1, 25.4, 16.8, '-y'],
    // Rez-de-chaussée : couloir, hall, bibliothèque, cafétéria, réunion, expédition.
    C0a: [0, 4.2, 11.75], LBd: [0, 6.6, 11.75], MTd: [0, 16.0, 11.75], CFd: [0, 20.0, 11.75], EXd: [0, 28.0, 11.75],
    L0: [0, 4.2, 18.0], A0: [0, 1.5, 18.0, 'x'],
    LBi: [0, 6.6, 8.4], LBm: [0, 3.6, 8.4], VAL: [0, 3.6, 2.6, '-y'], LBn: [0, 10.6, 8.4], ARC: [0, 10.6, 2.6, '-y'],
    CFi: [0, 20.0, 8.4], CFM: [0, 21.2, 2.9, '-y'], CFa: [0, 15.7, 8.4], CF1: [0, 15.7, 5.5, 'x'], CF2: [0, 19.3, 5.5, '-x'],
    CFc: [0, 22.7, 8.4], CF3: [0, 22.7, 5.5, 'x'], CFe: [0, 26.3, 8.4], CF4: [0, 26.3, 5.5, '-x'],
    CFf: [0, 28.7, 8.4], CF5: [0, 28.7, 5.5, 'x'], CFg: [0, 32.3, 8.4], CF6: [0, 32.3, 5.5, '-x'],
    MTi: [0, 16.0, 15.8], MT2: [0, 13.0, 15.8, 'y'], MT1: [0, 10.0, 15.8, 'y'], MTj: [0, 16.0, 20.4], MT4: [0, 13.0, 20.4, '-y'], MT3: [0, 10.0, 20.4, '-y'],
    EXi: [0, 28.0, 16.2], EXm: [0, 28.0, 19.6], EXn: [0, 28.0, 21.8], TB: [0, 31.2, 21.8, 'x'], D1: [0, 24.0, 16.2, 'x'], D2: [0, 24.0, 19.6, 'x']
  };
  var EDGES = ('C1a-PLd PLd-RAd RAd-ECd ECd-BZd BZd-RLd C1a-L1 L1-A1 A1-A0 ' +
    'PLd-PLi PLi-PLh PLi-PLp PLi-PLq PLq-PLr ECd-ECi ECi-ECh ECi-ECp ECi-ECb ECb-ECr RLd-RLi RLi-RLh RLi-RLp RLi-RLr ' +
    'RAd-RAi RAi-RAh RAi-RAp RAi-RAr RAi-BOh BOh-BOp BOh-BOr BZd-BZi BZi-BZh BZi-BZp BZi-BZr ' +
    'C0a-LBd LBd-MTd MTd-CFd CFd-EXd C0a-L0 L0-A0 LBd-LBi LBi-LBm LBm-VAL LBi-LBn LBn-ARC ' +
    'CFd-CFi CFi-CFa CFa-CF1 CFi-CF2 CFi-CFM CFi-CFc CFc-CF3 CFc-CFe CFe-CF4 CFe-CFf CFf-CF5 CFf-CFg CFg-CF6 ' +
    'MTd-MTi MTi-MT2 MT2-MT1 MTi-MTj MTj-MT4 MT4-MT3 EXd-EXi EXi-EXm EXm-EXn EXn-TB EXi-D1 EXm-D2').split(' ').map(function (e) { return e.split('-'); });
  var PLAN = { W: W, D: D, FZ: FZ, WH: WH, EY: EY, nodes: NODES, edges: EDGES };

  // Couleur de nuit : la teinte assombrie vers le bleu nuit.
  function night(c) {
    if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return c;
    var a = [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }), b = [11, 9, 32];
    return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * 0.62).toString(16)).slice(-2); }).join('');
  }

  // Un jeu de fonctions de dessin par échelle (U) et par origine à l'écran (OX, OY).
  // trim : couleur du propriétaire de l'usine. opt.night : usine éteinte (couleurs de nuit).
  function make(U, OX, OY, trim, opt) {
  opt = opt || {};
  var LK = Math.max(0.5, U / 29);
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
  function scene(f) { var s = local(OX, OY); s.dz = (f || 0) * FZ; return s; }
  function P(x, y, z) { return scene().p(x, y, z || 0); }

  // ---------- Personnage ----------
  // Repère local : a = largeur (0..6), b = profondeur (0..3, 3 = face avant), c = hauteur.
  // face : sens du regard, 'y' et 'x' vers le spectateur, '-y' et '-x' de dos.
  function person(S, cx, cy, o2) {
    o2 = o2 || {};
    var k = K, f = o2.face || 'y', st = o2.state || 'idle', role = o2.role;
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

    if (o2.lift) part(-1.6, -1.2, -0.5, 9.2, 8.6, 0.5, '#8a93ad', { lw: 1.4 });
    if (o2.sel) part(-1, -1, 0, 8, 5, 0, '#ffc23d', { flat: true, line: false, top: 'rgba(255,194,61,0.55)' });
    // Corps commun : pattes, corps, bras, yeux.
    var lift = o2.step ? 0.35 : 0;
    [0.4, 3.2].forEach(function (a) { part(a, 1, lift, 1, 1, 1.6 - lift, ORANGE); });
    [1.8, 4.6].forEach(function (a) { part(a, 1, 0, 1, 1, 1.6, ORANGE); });
    part(0, 0, 1.6, 6, 3, 4, ORANGE);
    part(-1, 1, 2.6, 1, 1, 1.2, ORANGE);
    var up = o2.handUp || !!o2.hold;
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
      if (o2.idea) { part(2.3, 1, 7.7, 1.6, 1.6, 1.6, '#ffe066'); part(2.65, 1.35, 7.2, 0.9, 0.9, 0.5, '#9aa0b8'); top = 9.3; }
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
      // Nœud papillon (couleur propre à chaque bibliothécaire), lunettes rondes et chariot.
      var tie = o2.tint || '#ff5a5a', cart = o2.cart || '#a0673f';
      part(2.0, 3, 4.6, 0.9, 0.2, 0.7, tie); part(3.1, 3, 4.6, 0.9, 0.2, 0.7, tie); part(2.8, 3.05, 4.75, 0.4, 0.2, 0.4, VOX.mix(tie, '#000000', 0.25));
      part(1.2, 3.02, 3.2, 1.4, 0.1, 1.9, '#bdf0ff', { line: false, top: '#bdf0ff' }); part(3.4, 3.02, 3.2, 1.4, 0.1, 1.9, '#bdf0ff', { line: false, top: '#bdf0ff' });
      part(1.5, 3.12, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye }); part(3.8, 3.12, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye });
      part(1.0, 0.5, 5.6, 4, 2, 0.5, '#6b4228'); part(2.2, 0.9, 6.1, 1.6, 1.3, 0.9, '#6b4228');
      // Chariot devant lui.
      part(-1.2, 3.1, 2.9, 8.4, 0.4, 0.35, '#5a5f7a', { lw: 1.4 });
      part(0.6, 3.6, 0.6, 4.8, 3.2, 1.4, cart);
      [[0.8, 3.8], [4.6, 3.8], [0.8, 5.9], [4.6, 5.9]].forEach(function (w) { part(w[0], w[1], 0, 0.7, 0.7, 0.6, DARK); });
      (o2.load || []).slice(0, 4).forEach(function (c, i) { part(1.0 + i * 1.1, 4.0, 2.0, 0.95, 2.4, 1.6, c, { lw: 1.4 }); part(1.0 + i * 1.1, 4.0, 3.6, 0.95, 0.8, 0.3, '#ffc23d', flat); });
      top = 7.0;
    } else if (role === 'documentaliste') {
      // Chapeau d'explorateur, jumelles sur la poitrine, bobine de film à la main.
      part(-0.6, -0.6, 5.6, 7.2, 4.2, 0.22, '#c9ad72'); part(0.55, 0.25, 5.82, 4.9, 2.5, 0.3, '#6b4228'); part(0.6, 0.3, 6.12, 4.8, 2.4, 0.75, '#d9c08a');
      part(1.5, 3.0, 2.3, 1.2, 0.55, 1.0, '#2a2f48'); part(3.3, 3.0, 2.3, 1.2, 0.55, 1.0, '#2a2f48'); part(2.7, 3.1, 2.6, 0.6, 0.35, 0.4, '#2a2f48');
      part(1.75, 3.55, 2.55, 0.7, 0.04, 0.5, '#9fe6ff', flat); part(3.55, 3.55, 2.55, 0.7, 0.04, 0.5, '#9fe6ff', flat);
      part(6.05, 0.4, 2.0, 0.35, 2.2, 2.2, '#3a3f5c'); part(5.95, 1.25, 2.85, 0.55, 0.5, 0.5, '#c9d3ee');
      top = 6.9;
    } else if (role === 'relecteur') {
      // Bonnet à pompon, lunettes rondes, loupe dans une main et carnet dans l'autre.
      part(0.2, 0.2, 5.6, 5.6, 2.6, 0.9, '#3f7d8c'); part(-0.05, -0.05, 5.6, 6.1, 3.1, 0.35, '#57a7b8'); part(2.6, 1.0, 6.5, 0.8, 0.8, 0.5, '#ffc23d');
      part(1.2, 3.02, 3.2, 1.4, 0.1, 1.9, '#ffe9a8', { line: false, top: '#ffe9a8' }); part(3.4, 3.02, 3.2, 1.4, 0.1, 1.9, '#ffe9a8', { line: false, top: '#ffe9a8' });
      part(1.5, 3.12, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye }); part(3.8, 3.12, ez, 0.7, 0.2, eh, eye, { line: false, top: eye, right: eye });
      part(6.15, 1.4, 4.2, 0.35, 0.35, 1.0, '#6b4228');
      part(5.6, 1.3, 5.2, 1.5, 0.3, 0.25, '#8a93ad'); part(5.6, 1.3, 6.7, 1.5, 0.3, 0.25, '#8a93ad');
      part(5.6, 1.3, 5.2, 0.25, 0.3, 1.75, '#8a93ad'); part(6.85, 1.3, 5.2, 0.25, 0.3, 1.75, '#8a93ad');
      part(5.85, 1.4, 5.45, 1.0, 0.1, 1.25, '#bdf0ff', { line: false, top: '#bdf0ff' });
      part(-1.7, 1.4, 2.4, 1.0, 1.3, 1.5, '#ff8fc4'); part(-1.65, 1.5, 3.9, 0.9, 1.1, 0.08, '#fbf7ef', { line: false });
      top = 7.2;
    }
    if (o2.hold) { part(5.6, 0.7, 7.0, 2.0, 1.6, 1.5, o2.hold, { lw: 1.4 }); part(5.6, 0.7, 8.5, 2.0, 0.5, 0.35, '#ffc23d'); top = Math.max(top, 8.9); }
    if (st === 'err') {
      part(1, 1, top + 1.4, 1.2, 1.2, 1.2, '#9aa0b8', { lc: '#4a4560' }); part(2.6, 1.4, top + 3.0, 0.9, 0.9, 0.9, '#b5bacd', { lc: '#4a4560' });
      part(6.8, 2, top, 1.4, 1.4, 1.4, '#ff4d4d');
    }
    return { bbox: bb, head: anchor(3, 1.5, top + 0.6) };
  }

  // ---------- Intérieur de l'usine ----------
  var B = { base: true }, FLAT = function (c) { return { base: true, flat: true, line: false, top: c }; };
  var GLASS = { line: false, left: 'rgba(170,225,255,0.13)', right: 'rgba(170,225,255,0.22)', top: 'rgba(205,238,255,0.55)' };
  function tiles(S, x0, y0, x1, y1, step, c1, c2, axis) {
    for (var x = x0; x < x1 - 1e-6; x += step) for (var y = y0; y < y1 - 1e-6; y += step) {
      var w = Math.min(step, x1 - x), d = Math.min(step, y1 - y);
      var odd = axis === 'x' ? Math.round((x - x0) / step) % 2 : axis === 'y' ? Math.round((y - y0) / step) % 2 : (Math.round((x - x0) / step) + Math.round((y - y0) / step)) % 2;
      S.box(x, y, 0, w, d, 0, '#000', FLAT(odd ? c2 : c1));
    }
  }
  function plant(S, x, y, s) { s = s || 1; S.box(x, y, 0, 0.9 * s, 0.9 * s, 0.8 * s, '#c0603f'); S.box(x - 0.15 * s, y - 0.15 * s, 0.8 * s, 1.2 * s, 1.2 * s, 1.0 * s, '#4caf6a'); S.box(x + 0.15 * s, y + 0.15 * s, 1.8 * s, 0.6 * s, 0.6 * s, 0.6 * s, '#5fc77c'); }
  function desk(S, x, y, w, d, top) { var h = 1.5; S.box(x + 0.1, y + 0.1, 0, 0.3, d - 0.2, h, '#9b6a43'); S.box(x + w - 0.4, y + 0.1, 0, 0.3, d - 0.2, h, '#9b6a43'); S.box(x, y, h, w, d, 0.3, top || '#c48a5a'); return h + 0.3; }
  function screenY(S, x, y, z, w, h, c, glow) { S.box(x, y, z, w, 0.2, h, DARK); S.box(x + 0.12, y + 0.2, z + 0.12, w - 0.24, 0.04, h - 0.24, c, { line: false, left: glow || c }); }
  // Cloison : soubassement plein, vitrage, lisse haute.
  function glassWall(S, x, y, w, d) {
    S.box(x, y, 0, w, d, 0.9, '#3f3582', { lw: 1.4 });
    S.box(x, y, 0.9, w, d, 1.75, '#000', GLASS);
    S.box(x, y, 2.65, w, d, 0.15, '#c9d3ee', { line: false });
  }

  // Un étage : le sol, les murs du fond (calque de base) et les meubles (un groupe chacun, pour l'ordre de dessin).
  // st : { shelf: [couleurs], archived, running }
  function floor(f, st) {
    st = st || {};
    var base = scene(f), groups = [];
    function group(id, fn) {
      var S = scene(f), b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], add = S.box;
      S.box = function (x, y, z, w, d, h) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], x + w); b[4] = Math.max(b[4], y + d); b[5] = Math.max(b[5], z + h); return add.apply(S, arguments); };
      fn(S);
      groups.push({ id: id, f: f, box: { x: b[0], y: b[1], z: b[2] + f * FZ, w: b[3] - b[0], d: b[4] - b[1], h: b[5] - b[2], o: {} }, faces: VOX.render([S]) });
    }
    // Cloisons vitrées : une rangée le long de y (segments [x0, x1]) ou de x (segments [y0, y1]).
    function wallsY(y, segs) { segs.forEach(function (s, i) { group('cy' + y + '-' + i, function (S) { glassWall(S, s[0], y - 0.12, s[1] - s[0], 0.25); }); }); }
    function wallsX(x, segs) { segs.forEach(function (s, i) { group('cx' + x + '-' + i, function (S) { glassWall(S, x - 0.12, s[0], 0.25, s[1] - s[0]); }); }); }
    function rug(x, y, w, d, c1, c2) { base.box(x, y, 0, w, d, 0, '#000', FLAT(c1)); base.box(x + 0.3, y + 0.3, 0, w - 0.6, d - 0.6, 0, '#000', FLAT(c2)); }
    function windowX(y0, y1) {
      base.box(0, y0, 1.2, 0.15, y1 - y0, 2.4, '#e8e0ff', B);
      base.box(0.15, y0 + 0.2, 1.4, 0.04, y1 - y0 - 0.4, 2.0, '#16123a', { base: true, line: false, right: '#16123a' });
      base.box(0.17, y0 + 0.6, 2.6, 0.03, 0.35, 0.35, '#fff6c9', { base: true, line: false, right: '#fff6c9' });
    }
    var wallC = f ? '#4b3f8f' : '#55479c';
    // Dalle, murs du fond, bandeau à la couleur du propriétaire.
    base.box(0, 0, -0.7, W, D, 0.7, f ? '#3a3170' : '#463a86', B);
    base.box(0, -0.5, 0, W, 0.5, WH, wallC, B);
    base.box(-0.5, -0.5, 0, 0.5, D + 0.5, WH, VOX.mix(wallC, '#140c2e', 0.12), { base: true, right: VOX.mix(wallC, '#140c2e', 0.3) });
    base.box(0, -0.5, WH, W, 0.5, 0.3, trim, B);
    base.box(-0.5, -0.5, WH, 0.5, D + 0.5, 0.3, trim, { base: true, right: trim });
    // Plinthes.
    base.box(0, 0, 0, W, 0.1, 0.35, '#2c245c', { base: true, line: false });
    base.box(0, 0, 0, 0.1, D, 0.35, '#2c245c', { base: true, line: false });
    windowX(2.5, 7.5); windowX(20.8, 23.4);

    if (f === 1) {
      // ----- Étage : production -----
      tiles(base, 0, 0, 12, 10, 1, '#d9a066', '#cf955b', 'x');            // Écriture : parquet
      tiles(base, 12, 0, 24, 10, 2, '#34477f', '#3a4e8a');                // Son : moquette
      tiles(base, 24, 0, W, 10, 2, '#3e6670', '#447079');                 // Relecture : moquette canard
      tiles(base, 0, 10, W, 13.5, 2, '#bdb5e0', '#b2a9d8');               // Couloir
      tiles(base, 0, 13.5, 6, D, 2, '#bdb5e0', '#b2a9d8');                // Palier
      tiles(base, 6, 13.5, 21, D, 2, '#4a3a6e', '#53437c');               // Montage
      tiles(base, 21, 13.5, W, D, 2, '#8fd8b3', '#84cfa9');               // Publication
      rug(6.0, 3.8, 5.2, 3.6, '#57b8a8', '#63c6b5');
      rug(8.0, 18.6, 5.0, 3.4, '#2c2152', '#33275f');
      rug(28.8, 19.4, 6.2, 4.0, '#ffd27a', '#ffe09e');
      rug(27.4, 3.8, 4.4, 3.2, '#2d4f58', '#355b65');
      // Murs du fond : liège des sujets, mousse acoustique, grand écran de relecture.
      base.box(5.6, 0, 1.6, 6.2, 0.15, 2.2, '#c98a4e', B);
      ['#ffd27a', '#9adcff', '#ffb3d6', '#ffd27a', '#b8f2c9', '#9adcff'].forEach(function (c, n) { base.box(5.9 + (n % 3) * 2.0, 0.15, 1.85 + (n < 3 ? 1.05 : 0), 1.5, 0.05, 0.8, c, { base: true, lw: 1.1 }); });
      for (var a = 0; a < 5; a++) for (var b2 = 0; b2 < 2; b2++) base.box(13.4 + a * 1.4, 0, 1.4 + b2 * 1.5, 1.25, 0.22, 1.35, (a + b2) % 2 ? '#4a74c9' : '#5b8def', B);
      base.box(31.6, 0, 1.2, 4.0, 0.2, 2.5, DARK, B); base.box(31.8, 0.2, 1.4, 3.6, 0.04, 2.1, '#20343a', { base: true, line: false });
      base.box(32.2, 0.24, 2.6, 1.4, 0.03, 0.7, '#ffc23d', { base: true, line: false }); base.box(33.8, 0.24, 1.8, 1.2, 0.03, 0.5, '#6fdc8c', { base: true, line: false });
      // Cloisons vitrées entre les pièces (une porte par pièce).
      wallsY(10, [[0, 5.6], [8.4, 17.2], [20, 29.6], [32.4, W]]);
      wallsX(12, [[0, 9.9]]); wallsX(24, [[0, 9.9]]);
      wallsY(13.5, [[6, 12.4], [15.2, 26.6], [29.4, W]]);
      wallsX(6, [[13.6, D]]); wallsX(21, [[13.6, D]]);
      // Écriture : bibliothèque, pupitre, fauteuil et lampe, bac de sortie, plante.
      group('pl-biblio', function (S) {
        S.box(0.8, 0.1, 0, 4.2, 0.8, 3.4, '#8a5a3b');
        [0.25, 1.3, 2.35].forEach(function (z, r) {
          S.box(0.8, 0.9, z, 4.2, 0.06, 0.08, '#6b4228', { line: false });
          for (var i = 0; i < 9; i++) S.box(0.95 + i * 0.44, 0.45, z + 0.08, 0.36, 0.45, 0.7 + ((i * 5 + r) % 4) * 0.07, ['#57c26a', '#9b7bff', '#ff8fc4', '#5cc8ff', '#ffc23d', '#e7e5e4'][(i + r * 2) % 6], { lw: 1 });
        });
      });
      group('pl-bureau', function (S) {
        var h = desk(S, 6.6, 2.3, 3.0, 1.0);
        S.box(6.9, 2.45, h, 1.0, 0.7, 0.12, '#fbf7ef', { lw: 1 }); S.box(7.0, 2.5, h + 0.12, 0.9, 0.6, 0.1, '#fbf7ef', { lw: 1 });
        S.box(8.4, 2.5, h, 0.8, 0.55, 0.35, '#3a3f5c'); S.box(8.45, 2.95, h + 0.12, 0.7, 0.1, 0.2, '#fbf7ef', { line: false });
        S.box(9.2, 2.45, h, 0.2, 0.2, 0.9, '#5a5f7a'); S.box(8.95, 2.3, h + 0.9, 0.6, 0.5, 0.3, '#ffd27a');
      });
      group('pl-fauteuil', function (S) { S.box(0.8, 6.4, 0, 1.6, 1.6, 0.7, '#8c2a3c'); S.box(0.8, 6.4, 0.7, 0.4, 1.6, 0.9, '#8c2a3c'); });
      group('pl-lampe', function (S) { S.box(2.8, 6.6, 0, 0.2, 0.2, 2.2, '#5a5f7a'); S.box(2.5, 6.3, 2.2, 0.8, 0.8, 0.6, '#ffe066'); });
      group('pl-bac', function (S) { S.box(10.3, 5.2, 0, 1.2, 0.8, 1.0, '#9b6a43'); S.box(10.4, 5.3, 1.0, 1.0, 0.6, 0.25, '#ffd27a', { lw: 1 }); });
      group('pl-plante', function (S) { plant(S, 10.8, 0.7); });
      // Son : console et enceintes, cabine d'enregistrement, bac, flight case.
      group('ec-console', function (S) {
        var h = desk(S, 14.8, 2.3, 4.8, 1.0);
        S.box(15.9, 2.45, h, 2.4, 0.7, 0.25, '#3a3f5c');
        ['#ff5d7a', '#ffc23d', '#6fdc8c', '#5cc8ff', '#ff8fc4'].forEach(function (c, n) { S.box(16.05 + n * 0.45, 2.55, h + 0.25, 0.22, 0.45, 0.1, c, { line: false }); });
        S.box(14.95, 2.4, h, 0.7, 0.7, 1.1, DARK); S.box(15.05, 3.1, h + 0.25, 0.5, 0.03, 0.5, '#5a5f7a', { line: false });
        S.box(18.75, 2.4, h, 0.7, 0.7, 1.1, DARK); S.box(18.85, 3.1, h + 0.25, 0.5, 0.03, 0.5, '#5a5f7a', { line: false });
      });
      group('ec-bac', function (S) { S.box(13.6, 5.2, 0, 1.2, 0.8, 1.0, '#3a3f5c'); S.box(13.7, 5.3, 1.0, 1.0, 0.6, 0.25, '#9adcff', { lw: 1 }); });
      group('ec-cabine', function (S) {
        S.box(20.6, 0.6, 0, 3.2, 4.0, 0.15, '#2a2f48');
        S.box(20.6, 0.6, 0.15, 0.15, 4.0, 3.0, '#000', GLASS); S.box(20.75, 4.45, 0.15, 0.65, 0.15, 3.0, '#000', GLASS); S.box(23.0, 4.45, 0.15, 0.8, 0.15, 3.0, '#000', GLASS);
        S.box(20.6, 0.6, 3.15, 3.2, 4.0, 0.3, '#5a5f7a');
        S.box(23.2, 1.3, 0.15, 0.15, 0.15, 1.6, '#8a93ad'); S.box(23.05, 1.15, 1.75, 0.45, 0.45, 0.6, '#a7adbf');
        S.box(21.4, 0.75, 2.6, 1.6, 0.1, 0.4, '#ff5a5a', { line: false, left: '#ff7a7a' });
      });
      group('ec-case', function (S) { S.box(12.5, 0.6, 0, 1.3, 1.0, 1.0, '#5a5f7a'); S.box(12.5, 0.6, 1.0, 1.3, 1.0, 0.12, '#c9d3ee', { line: false }); });
      // Relecture : bureau de Loupe, grand écran au mur, pouf, bac de sortie.
      group('rl-bureau', function (S) {
        var h = desk(S, 27.6, 2.3, 3.8, 1.0, '#e8e0ff');
        screenY(S, 28.0, 2.45, h + 0.3, 1.9, 1.2, '#20343a'); S.box(28.3, 2.66, h + 0.6, 1.2, 0.04, 0.2, '#ffc23d', { line: false }); S.box(28.3, 2.66, h + 0.95, 0.8, 0.04, 0.15, '#6fdc8c', { line: false });
        S.box(30.2, 2.5, h, 0.9, 0.65, 0.12, '#fbf7ef', { lw: 1 }); S.box(30.3, 2.6, h + 0.12, 0.1, 0.45, 0.06, '#ff5d7a', { line: false });
      });
      group('rl-bac', function (S) { S.box(25.6, 5.2, 0, 1.2, 0.8, 1.0, '#2d4f58'); S.box(25.7, 5.3, 1.0, 1.0, 0.6, 0.25, '#ffe09e', { lw: 1 }); });
      group('rl-pouf', function (S) { S.box(34.4, 7.4, 0, 1.3, 1.3, 0.8, '#ffb347'); S.box(34.6, 7.6, 0.8, 0.9, 0.9, 0.2, '#ffd08a', { line: false }); });
      group('rl-plante', function (S) { plant(S, 24.7, 0.7); });
      // Montage : bureau à deux écrans, télé de la timeline, baie de serveurs, pouf.
      group('ra-bureau', function (S) {
        var h = desk(S, 8.0, 14.6, 4.4, 1.1, '#6b5b8f');
        screenY(S, 8.3, 14.75, h + 0.3, 1.9, 1.2, '#2a2160'); S.box(8.5, 14.96, h + 0.85, 1.0, 0.04, 0.18, '#5cc8ff', { line: false }); S.box(8.7, 14.96, h + 0.6, 1.2, 0.04, 0.18, '#ffc23d', { line: false });
        screenY(S, 10.35, 14.75, h + 0.3, 1.9, 1.2, '#ffd1e3'); S.box(11.0, 14.96, h + 0.6, 0.45, 0.04, 0.5, '#ff5d7a', { line: false });
      });
      group('ra-tele', function (S) {
        S.box(15.8, 14.0, 0, 0.25, 0.25, 1.1, '#5a5f7a'); S.box(17.9, 14.0, 0, 0.25, 0.25, 1.1, '#5a5f7a');
        screenY(S, 15.4, 14.0, 1.1, 3.1, 1.7, '#1d1640');
        ['#5cc8ff', '#ffc23d', '#ff8fc4', '#6fdc8c'].forEach(function (c, i) { S.box(15.7 + i * 0.65, 14.22, 1.5 + (i % 2) * 0.45, 0.55, 0.04, 0.25, c, { line: false }); });
      });
      group('ra-bac', function (S) { S.box(18.8, 14.4, 0, 1.2, 0.8, 1.0, '#231a4a'); S.box(18.9, 14.5, 1.0, 1.0, 0.6, 0.25, '#ffb3d6', { lw: 1 }); });
      // Bobine : bureau contre la cloison, écran de recherche (vignettes de résultats), bobines, bac d'arrivée.
      group('bo-bureau', function (S) {
        var h = desk(S, 6.4, 18.2, 1.2, 3.3, '#3d5a80');
        S.box(6.5, 18.55, h + 0.3, 0.2, 2.5, 1.4, DARK); S.box(6.7, 18.67, h + 0.42, 0.04, 2.26, 1.16, '#1d2a44', { line: false, right: '#1d2a44' });
        ['#ffc23d', '#5cc8ff', '#ff8fc4', '#6fdc8c', '#ff5d7a', '#ffd27a'].forEach(function (c, i) { S.box(6.75, 18.8 + (i % 3) * 0.7, h + 0.55 + (i < 3 ? 0.5 : 0), 0.03, 0.55, 0.38, c, { line: false, right: c }); });
        S.box(6.8, 21.0, h, 0.7, 0.7, 0.16, '#3a3f5c'); S.box(7.0, 21.2, h + 0.16, 0.3, 0.3, 0.06, '#c9d3ee', { line: false });
        S.box(6.85, 21.05, h + 0.22, 0.6, 0.6, 0.14, '#3a3f5c');
      });
      group('bo-bac', function (S) { S.box(6.4, 16.5, 0, 0.9, 1.2, 1.0, '#3d5a80'); S.box(6.5, 16.6, 1.0, 0.7, 1.0, 0.25, '#ffe09e', { lw: 1 }); });
      group('ra-serveurs', function (S) { S.box(6.5, 21.6, 0, 1.0, 1.8, 2.8, '#231a4a'); [0.5, 1.1, 1.7, 2.3].forEach(function (z, i) { S.box(6.5, 23.4, z, 1.0, 0.04, 0.2, i % 2 ? '#6fdc8c' : '#5cc8ff', { line: false }); }); });
      group('ra-pouf', function (S) { S.box(17.4, 21.0, 0, 1.3, 1.3, 0.7, '#ff8fc4'); S.box(17.6, 21.2, 0.7, 0.9, 0.9, 0.2, '#ffb3d6', { line: false }); });
      group('ra-plante', function (S) { plant(S, 19.6, 22.6); });
      // Publication : écran des statistiques, poste de Buzz, canapé, bac, plantes.
      group('bz-ecran', function (S) {
        S.box(24.3, 14.0, 0, 0.25, 0.25, 1.0, '#5a5f7a'); S.box(26.3, 14.0, 0, 0.25, 0.25, 1.0, '#5a5f7a');
        screenY(S, 23.9, 14.0, 1.0, 3.1, 1.7, '#14302a');
        [0.4, 0.7, 0.55, 1.0, 1.25, 0.9].forEach(function (h, i) { S.box(24.2 + i * 0.44, 14.22, 1.3, 0.28, 0.04, h, '#6fdc8c', { line: false }); });
      });
      group('bz-bureau', function (S) {
        var h = desk(S, 29.0, 14.6, 4.4, 1.1, '#e8e0ff');
        screenY(S, 29.5, 14.75, h + 0.3, 2.0, 1.3, '#c9f2d6'); S.box(30.4, 14.96, h + 0.5, 0.25, 0.04, 0.6, '#2f9e57', { line: false }); S.box(30.1, 14.96, h + 1.0, 0.8, 0.04, 0.2, '#2f9e57', { line: false });
        S.box(32.0, 14.9, h, 0.35, 0.6, 0.08, DARK); S.box(32.03, 14.95, h + 0.08, 0.29, 0.5, 0.02, '#ff8fc4', { line: false });
        S.box(32.7, 14.9, h, 0.35, 0.35, 0.4, '#fbf7ef');
      });
      group('bz-bac', function (S) { S.box(21.8, 14.4, 0, 1.2, 0.8, 1.0, '#e8e0ff'); S.box(21.9, 14.5, 1.0, 1.0, 0.6, 0.25, '#b8f2c9', { lw: 1 }); });
      group('bz-canape', function (S) { S.box(29.6, 22.6, 0, 4.4, 0.8, 1.5, '#57c26a'); S.box(29.6, 21.8, 0, 4.4, 0.8, 0.7, '#6fd383'); S.box(29.2, 21.8, 0, 0.4, 1.6, 1.0, '#57c26a'); S.box(34.0, 21.8, 0, 0.4, 1.6, 1.0, '#57c26a'); });
      group('bz-table', function (S) { S.box(30.6, 19.8, 0, 2.4, 1.2, 0.6, '#c98a4e'); S.box(31.0, 20.1, 0.6, 0.4, 0.4, 0.3, '#fbf7ef'); });
      group('bz-plante', function (S) { plant(S, 22.0, 22.6); });
      group('bz-plante2', function (S) { plant(S, 35.0, 14.4); });
      // Palier de l'étage.
      group('p1-plante', function (S) { plant(S, 4.4, 22.8); });
      group('p1-fontaine', function (S) { S.box(0.4, 14.0, 0, 0.9, 0.9, 1.4, '#e8e0ff'); S.box(0.5, 14.1, 1.4, 0.7, 0.7, 0.9, '#9fe6ff', { top: '#d8f6ff' }); });
    } else {
      // ----- Rez-de-chaussée : accueil et logistique -----
      tiles(base, 0, 0, 14, 10, 1, '#c48a5a', '#ba8052', 'x');            // Bibliothèque : parquet
      tiles(base, 14, 0, W, 10, 1.5, '#f1e6cf', '#e2d3b4');               // Cafétéria : damier
      tiles(base, 0, 10, W, 13.5, 2, '#bdb5e0', '#b2a9d8');               // Couloir
      tiles(base, 0, 13.5, 6, D, 2, '#bdb5e0', '#b2a9d8');                // Hall
      tiles(base, 6, 13.5, 20, D, 2, '#6b8fe0', '#6388d8');               // Réunion
      tiles(base, 20, 13.5, W, D, 2, '#a3abc4', '#9aa2bc');               // Expédition : béton
      rug(2.2, 3.2, 7.6, 3.0, '#8c2a3c', '#a33a4e');
      rug(8.2, 16.4, 6.6, 3.8, '#4f6fc0', '#5a7bd0');
      // Voies des chariots, marquage jaune.
      [26.0, 30.0].forEach(function (x) { base.box(x, 13.5, 0, 0.15, D - 13.5, 0, '#000', FLAT('#ffc23d')); });
      [[21.0, 15.0], [21.0, 18.4]].forEach(function (p) { base.box(p[0], p[1], 0, 4.4, 2.4, 0, '#000', FLAT('#8f97b2')); });
      base.box(17.0, 0, 2.6, 3.4, 0.12, 1.1, '#2a1f3d', B);
      // Cloisons.
      wallsY(10, [[0, 5.2], [8.0, 17.6], [22.4, W]]);
      wallsX(14, [[0, 9.9]]);
      wallsY(13.5, [[6, 14.6], [17.4, 26.4], [29.6, W]]);
      wallsX(6, [[13.6, D]]); wallsX(20, [[13.6, D]]);
      // Bibliothèque : étagère des validations (classeurs des dossiers à valider), archives, table de lecture.
      group('etagere', function (S) {
        S.box(1.4, 0.1, 0, 4.4, 1.0, 3.3, '#8a5a3b');
        [0.25, 1.3, 2.35].forEach(function (z) { S.box(1.4, 1.1, z, 4.4, 0.06, 0.08, '#6b4228', { line: false }); });
        (st.shelf || []).slice(0, 8).forEach(function (c, i) { S.box(1.6 + i * 0.52, 0.5, 2.43, 0.42, 0.6, 0.78, c, { lw: 1.2, bias: 2 }); });
        ['#57c26a', '#9b7bff', '#57c26a', '#5cc8ff', '#57c26a', '#e7e5e4', '#9b7bff', '#57c26a'].forEach(function (c, i) { S.box(1.6 + i * 0.52, 0.5, 1.38, 0.42, 0.6, 0.7 + (i % 3) * 0.08, c, { lw: 1.2 }); });
        S.box(1.6, 0.5, 0.33, 1.4, 0.6, 0.55, '#c9d3ee'); S.box(3.4, 0.5, 0.33, 1.2, 0.6, 0.4, '#c9d3ee');
        S.box(2.4, 0.9, 3.3, 2.4, 0.15, 0.7, '#ffc23d');
      });
      group('archives', function (S) {
        S.box(7.4, 0.1, 0, 4.8, 1.0, 3.0, '#5a5f7a');
        for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { S.box(7.55 + i * 1.18, 1.1, 0.25 + j * 0.92, 1.0, 0.04, 0.78, '#8a93ad', { line: false, left: '#9aa3bd' }); S.box(7.9 + i * 1.18, 1.14, 0.55 + j * 0.92, 0.3, 0.04, 0.1, '#ffc23d', { line: false }); }
      });
      group('lecture', function (S) { var h = desk(S, 6.0, 4.4, 2.4, 1.2, '#a0673f'); S.box(6.3, 4.6, h, 0.8, 0.6, 0.2, '#ff8fc4', { lw: 1 }); S.box(7.4, 4.7, h, 0.7, 0.5, 0.3, '#5cc8ff', { lw: 1 }); S.box(7.9, 4.5, h, 0.2, 0.2, 0.8, '#5a5f7a'); S.box(7.7, 4.3, h + 0.8, 0.6, 0.6, 0.3, '#ffd27a'); });
      group('lb-plante', function (S) { plant(S, 12.8, 0.7); });
      group('lb-plante2', function (S) { plant(S, 0.6, 8.6); });
      // Cafétéria : comptoir, machine à café, frigo, trois tables, coin canapé.
      group('comptoir', function (S) {
        S.box(15.6, 0.4, 0, 8.0, 1.2, 1.5, '#9b6a43'); S.box(15.5, 0.3, 1.5, 8.2, 1.4, 0.25, '#e8e0ff');
        S.box(20.6, 0.5, 1.75, 1.2, 0.9, 1.3, '#3a3f5c'); S.box(20.85, 1.4, 2.2, 0.5, 0.05, 0.4, '#ff5d7a', { line: false });
        S.box(16.2, 0.7, 1.75, 0.4, 0.4, 0.45, '#fbf7ef'); S.box(16.8, 0.7, 1.75, 0.4, 0.4, 0.45, '#ff8fc4'); S.box(17.4, 0.7, 1.75, 0.4, 0.4, 0.45, '#5cc8ff');
        S.box(18.4, 0.6, 1.75, 1.6, 1.0, 0.7, '#ffd27a'); S.box(22.4, 0.6, 1.75, 0.9, 0.8, 0.5, '#c98a4e');
      });
      group('frigo', function (S) { S.box(24.2, 0.4, 0, 1.3, 1.1, 3.0, '#e8e0ff'); S.box(24.3, 1.5, 1.7, 0.1, 0.04, 0.8, '#8a93ad', { line: false }); });
      [[16.9, 4.9, '#ff8fc4'], [23.9, 4.9, '#5cc8ff'], [29.9, 4.9, '#ffd27a']].forEach(function (t, i) {
        group('table-cafe-' + i, function (S) { S.box(t[0] + 0.45, t[1] + 0.45, 0, 0.3, 0.3, 1.2, '#5a5f7a'); S.box(t[0], t[1], 1.2, 1.2, 1.2, 0.2, t[2]); S.box(t[0] + 0.4, t[1] + 0.3, 1.4, 0.35, 0.35, 0.35, '#fbf7ef'); });
      });
      group('cf-canape', function (S) { S.box(28.6, 0.4, 0, 4.6, 0.8, 1.5, '#9b7bff'); S.box(28.6, 1.2, 0, 4.6, 0.8, 0.7, '#b39aff'); S.box(28.2, 0.4, 0, 0.4, 1.6, 1.0, '#9b7bff'); S.box(33.2, 0.4, 0, 0.4, 1.6, 1.0, '#9b7bff'); });
      group('cf-table-basse', function (S) { S.box(29.8, 2.6, 0, 2.2, 0.9, 0.5, '#c98a4e'); S.box(30.2, 2.8, 0.5, 0.4, 0.4, 0.3, '#ff8fc4'); });
      group('cf-plante', function (S) { plant(S, 35.0, 0.7); });
      group('cf-plante2', function (S) { plant(S, 14.6, 0.7); });
      // Réunion : grande table, tableau des idées contre la cloison du hall.
      group('reunion', function (S) {
        [[9.2, 17.3], [13.6, 17.3], [9.2, 18.6], [13.6, 18.6]].forEach(function (p) { S.box(p[0], p[1], 0, 0.3, 0.3, 1.3, '#5a5f7a'); });
        S.box(8.8, 17.0, 1.3, 5.4, 2.2, 0.25, '#e8e0ff');
        S.box(9.4, 17.4, 1.55, 0.7, 0.5, 0.05, '#ffd27a', { lw: 1 }); S.box(11.6, 18.2, 1.55, 0.7, 0.5, 0.05, '#9adcff', { lw: 1 }); S.box(13.2, 17.5, 1.55, 0.35, 0.35, 0.4, '#fbf7ef');
      });
      group('tableau', function (S) { S.box(6.15, 15.2, 0.4, 0.2, 0.2, 1.0, '#5a5f7a'); S.box(6.15, 18.6, 0.4, 0.2, 0.2, 1.0, '#5a5f7a'); S.box(6.15, 15.0, 1.4, 0.25, 4.0, 2.4, '#fbf7ef', { right: '#fbf7ef' }); });
      group('mt-plante', function (S) { plant(S, 18.6, 22.6); });
      // Expédition : tube vers le coffre, colis, étagère à cartons.
      group('tube', function (S) {
        S.box(32.6, 20.9, 0, 1.8, 1.8, 0.5, '#5a5f7a');
        S.box(32.9, 21.2, 0.5, 1.2, 1.2, 3.0, '#9fe6ff', { top: '#d8f6ff', left: 'rgba(159,230,255,0.75)', right: 'rgba(120,200,235,0.8)' });
        S.box(32.6, 20.9, 3.5, 1.8, 1.8, 0.5, '#5a5f7a'); S.box(33.2, 21.5, 4.0, 0.6, 0.6, 0.2, '#8a93ad');
        S.box(32.7, 22.7, 0.6, 0.9, 0.08, 0.9, '#2a2f48', { line: false }); S.box(32.9, 22.78, 0.85, 0.5, 0.04, 0.4, st.running ? '#6fdc8c' : '#ff6b6b', { line: false });
      });
      group('colis', function (S) { S.box(33.0, 14.4, 0, 1.4, 1.2, 1.0, '#c98a4e'); S.box(33.2, 14.6, 1.0, 1.0, 0.9, 0.8, '#d9a066'); S.box(34.6, 14.4, 0, 0.9, 0.9, 0.7, '#c98a4e'); });
      group('cartons', function (S) {
        S.box(35.0, 17.0, 0, 0.8, 2.8, 2.6, '#5a5f7a');
        [0.1, 1.3].forEach(function (z) { [17.2, 18.4].forEach(function (y) { S.box(35.05, y, z + 0.1, 0.7, 1.0, 0.9, '#d9a066', { lw: 1.2 }); }); });
      });
      group('p0-plante', function (S) { plant(S, 4.4, 22.8); });
      group('accueil', function (S) { S.box(0.4, 21.6, 0, 1.8, 1.6, 1.4, '#c48a5a'); S.box(0.3, 21.5, 1.4, 2.0, 1.8, 0.2, '#e8e0ff'); S.box(0.6, 21.8, 1.6, 0.6, 0.5, 0.4, '#231a4a'); });
      group('banc', function (S) { S.box(0.4, 14.0, 0, 1.0, 1.8, 0.6, '#8a5a3b'); S.box(0.4, 14.0, 0.6, 0.3, 1.8, 0.7, '#8a5a3b'); });
    }
    // Ascenseur : cabine vitrée contre le mur de gauche, porte côté palier.
    group('ascenseur', function (S) {
      S.box(0.1, EY, 0, 2.8, 3.2, 0.15, '#8a93ad');
      S.box(0.1, EY, 0.15, 2.8, 0.15, 3.1, '#000', GLASS); S.box(0.1, EY + 3.05, 0.15, 2.8, 0.15, 3.1, '#000', GLASS);
      S.box(2.75, EY, 0.15, 0.15, 0.15, 3.1, '#c9d3ee'); S.box(2.75, EY + 3.05, 0.15, 0.15, 0.15, 3.1, '#c9d3ee');
      S.box(0.1, EY, 3.25, 2.8, 3.2, 0.25, '#5a5f7a');
      S.box(2.95, EY + 3.3, 1.2, 0.1, 0.35, 0.7, '#231a4a', { line: false, right: '#231a4a' }); S.box(3.0, EY + 3.4, 1.6, 0.05, 0.15, 0.15, '#ffc23d', { line: false, right: '#ffc23d' });
    });
    return { base: VOX.render([base]), groups: groups };
  }
  // Gaine de l'ascenseur entre les deux étages (montants et vitrage).
  function shaft() {
    var S = scene(0);
    [[0.1, EY], [2.75, EY], [0.1, EY + 3.05], [2.75, EY + 3.05]].forEach(function (p) { S.box(p[0], p[1], 3.5, 0.15, 0.15, FZ - 4.2, '#8a93ad', { lw: 1.2 }); });
    S.box(0.1, EY + 0.15, 3.5, 0.06, 2.9, FZ - 4.2, '#000', GLASS);
    return VOX.render([S]);
  }

  // Étiquettes peintes (texte en perspective) : mur au fond (y constant), mur de gauche (x constant), sol.
  var SC = U / 29;
  var WALL_Y = '0.866,0.5,0,1', WALL_X = '0.866,-0.5,0,1', FLOOR_M = '0.866,0.5,-0.866,0.5';
  function decal(x, y, z, f, m) {
    var p = P(x, y, z + (f || 0) * FZ);
    return 'left:' + p[0].toFixed(1) + 'px;top:' + p[1].toFixed(1) + 'px;transform:matrix(' + m.split(',').map(function (v) { return (+v * SC).toFixed(4); }).join(',') + ',0,0)' + (opt.night ? ';filter:brightness(.4)' : '');
  }
  var decals = {
    sujets: decal(5.6, 0.16, 4.1, 1, WALL_Y),
    valider: decal(2.4, 1.06, 4.0, 0, WALL_Y),
    archives: decal(7.4, 1.11, 3.42, 0, WALL_Y),
    cafe: decal(17.0, 0.13, 3.7, 0, WALL_Y),
    idees: decal(6.41, 19.0, 3.8, 0, WALL_X),
    // Noms des salles : [style, texte, étage]. Une cloison cache le sol sur 0,9 case derrière elle (soubassement)
    // et sa lisse coupe à 2,7 cases : les noms du fond tiennent entre les deux, ceux de devant loin du bord.
    sols: [
      [decal(3.0, 7.6, 0, 1, FLOOR_M), 'ÉCRITURE', 1], [decal(13.4, 7.6, 0, 1, FLOOR_M), 'SON', 1], [decal(25.2, 7.6, 0, 1, FLOOR_M), 'RELECTURE', 1],
      [decal(9.2, 22.4, 0, 1, FLOOR_M), 'MONTAGE', 1], [decal(22.2, 19.0, 0, 1, FLOOR_M), 'PUBLICATION', 1],
      [decal(2.4, 7.6, 0, 0, FLOOR_M), 'BIBLIOTHÈQUE', 0], [decal(15.2, 7.6, 0, 0, FLOOR_M), 'CAFÉTÉRIA', 0], [decal(8.0, 22.4, 0, 0, FLOOR_M), 'RÉUNION', 0], [decal(20.8, 22.4, 0, 0, FLOOR_M), 'EXPÉDITION', 0]
    ]
  };
  // Contour d'un étage à l'écran (cadrage de la caméra) et zone cliquable de l'étagère.
  function floorBox(f) {
    var pts = [[0, 0, WH + 0.3], [W, 0, WH + 0.3], [0, D, WH + 0.3], [W, D, -0.7], [0, D, -0.7], [-0.5, -0.5, WH + 0.3]].map(function (q) { return P(q[0], q[1], q[2] + f * FZ); });
    return [Math.min.apply(null, pts.map(function (p) { return p[0]; })), Math.min.apply(null, pts.map(function (p) { return p[1]; })), Math.max.apply(null, pts.map(function (p) { return p[0]; })), Math.max.apply(null, pts.map(function (p) { return p[1]; }))];
  }
  function screenBox(pts, f) {
    var b = [Infinity, Infinity, -Infinity, -Infinity];
    pts.forEach(function (q) { var p = P(q[0], q[1], q[2] + (f || 0) * FZ); b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
    return b.map(Math.round);
  }

  // ---------- L'usine vue de l'extérieur (plateau de la planète) ----------
  // Fermée : on ne voit que ses fenêtres, allumées quand le propriétaire est connecté.
  // light : 'on' (connecté), 'afk' (absent), 'off'. Repère local : bâtiment sur x 1..21, y 1..13.5.
  // Extérieur d'une petite usine fermée : on ne voit rien de l'intérieur, seulement des fenêtres allumées ou éteintes.
  var XL = 16; // longueur du bâtiment (axe x), plus courte que l'intérieur pour laisser de l'air entre les usines
  function exterior(light) {
    var S = scene(0), lit = light === 'on' ? '#ffd36b' : light === 'afk' ? '#e39a4c' : '#2a2550';
    var litL = light === 'on' ? '#ffe7a3' : light === 'afk' ? '#f0b06a' : '#332d63';
    var WALL = '#dcd5f2', ROOF = '#4b4380', L = XL;
    S.box(0.5, 0.5, 0, L + 1, 13.5, 0.5, '#5a5f7a');
    S.box(1, 1, 0.5, L, 12.5, 8.7, WALL, { right: '#c3badf' });
    S.box(0.95, 0.95, 4.7, L + 0.1, 12.6, 0.4, '#b9b0dc', { lw: 1.6 });
    S.box(0.85, 0.85, 9.2, L + 0.3, 12.8, 0.45, ROOF);
    // Toit en sheds : trois dents, verrière tournée vers la droite.
    var st = L / 3;
    for (var i = 0; i < 3; i++) {
      var x0 = 1.1 + i * st, w = st - 0.1;
      S.box(x0, 1.1, 9.65, w, 12.2, 0.6, '#6b62a8', { right: lit });
      S.box(x0 + w * 0.33, 1.1, 10.25, w * 0.67, 12.2, 0.6, '#6b62a8', { right: lit });
      S.box(x0 + w * 0.66, 1.1, 10.85, w * 0.34, 12.2, 0.6, '#6b62a8', { right: lit });
    }
    // Cheminée.
    S.box(L - 3.2, 2.4, 9.65, 1.6, 1.6, 5.2, trim); S.box(L - 3.4, 2.2, 14.85, 2.0, 2.0, 0.4, VOX.mix(trim, '#1a1233', 0.3));
    // Fenêtres des deux étages, sur les deux façades visibles (au rez-de-chaussée, la porte prend la place).
    var dx = L - 5.4;
    [1.7, 5.8].forEach(function (z) {
      for (var x = 2.0; x + 1.7 < (z < 3 ? dx - 0.9 : L + 0.6); x += 2.5) S.box(x, 13.5, z, 1.7, 0.12, 2.0, lit, { left: litL, lw: 1.4 });
      for (var y = 2.2; y < 12.2; y += 2.5) S.box(L + 1, y, z, 0.12, 1.6, 2.0, lit, { right: lit, lw: 1.4 });
    });
    // Porte roulante, auvent à la couleur du propriétaire, lampe.
    S.box(dx, 13.5, 0.5, 4.6, 0.12, 3.3, '#8a93ad', { left: '#9aa3bd', lw: 1.4 });
    [1.2, 1.9, 2.6, 3.3].forEach(function (z) { S.box(dx + 0.1, 13.62, 0.5 + z, 4.4, 0.03, 0.08, '#6b7194', { line: false }); });
    S.box(dx - 0.3, 13.5, 3.9, 5.2, 1.3, 0.3, trim);
    S.box(dx - 0.8, 13.55, 2.6, 0.35, 0.25, 0.5, light === 'off' ? '#3a3470' : '#fff2b3', { lw: 1 });
    // Bacs à fleurs et caisses.
    S.box(1.5, 14.2, 0, 2.4, 0.9, 0.7, '#8a5a3b'); S.box(1.6, 14.3, 0.7, 2.2, 0.7, 0.5, '#4caf6a');
    S.box(dx - 3.6, 14.2, 0, 2.4, 0.9, 0.7, '#8a5a3b'); S.box(dx - 3.5, 14.3, 0.7, 2.2, 0.7, 0.5, '#4caf6a');
    S.box(L + 1.6, 10.5, 0, 1.2, 1.2, 1.0, '#c98a4e'); S.box(L + 1.6, 11.9, 0, 1.0, 1.0, 0.8, '#d9a066');
    return VOX.render([S]);
  }
  function exteriorPts() { var L = XL; return [[0.5, 0.5, 0], [L + 1.5, 0.5, 0], [L + 1.5, 14, 0], [0.5, 14, 0], [0.85, 0.85, 11.5], [L + 1.15, 0.85, 11.5], [L + 1.15, 13.65, 9.7], [0.85, 13.65, 9.7]]; }
  // Repères de l'extérieur pour le campus : haut de la cheminée, devant de la façade, étiquette.
  function exteriorMarks() { return { smoke: [XL - 2.4, 3.2, 15.4], glow: [XL / 2 + 1, 14, 1], tag: [XL / 2 + 1, 5, 15.5] }; }

  return { U: U, SC: SC, K: K, P: P, FZ: FZ, night: !!opt.night, scene: scene, local: local, person: person, floor: floor, shaft: shaft, decals: decals,
    floorBox: floorBox, screenBox: screenBox, exterior: exterior, exteriorPts: exteriorPts, exteriorMarks: exteriorMarks };
  }
  return { make: make, K: K, night: night, PLAN: PLAN };
})();
