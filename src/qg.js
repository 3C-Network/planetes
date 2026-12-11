// Planètes : l'environnement partagé Shorts. Un grand plateau de coworking, plus grand que l'écran :
// trois bureaux côte à côte (un par membre, séparés par des cloisons vitrées) et, devant, un hall commun
// avec un salon, un bar, le coffre vidéo et le Drive de l'équipe. On s'y déplace en glissant, on zoome à la molette.
// Tout est simulé : présence, agents, coffre et Drive.
var QG = (function () {
  var U = 20, OX0 = 640, OY0 = 230, W = 1960, H = 1350;   // plateau : 72 × 34 cases
  var hooks = {}, root = null, screen = 'qg', det = null, running = true;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function faces(list) { return list.map(function (f) { return '<div style="' + f.style + '"></div>'; }).join(''); }
  function hhmm() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function notify(title, body) { if (hooks.toast) hooks.toast(title + ' · ' + body); }
  function cs() { var s = new VOX.Scene(U, OX0, OY0); s.lk = U / 29; return s; }
  function P(x, y, z) { return cs().p(x, y, z || 0); }

  // ---------- Les trois bureaux, côte à côte le long du mur du fond ----------
  var DESKS = [
    { key: 'pierre', dx: 0, owner: { name: 'Pierre', color: '#ffc23d' }, me: true, online: true, archived: 14, scriptedError: true,
      ideas: ['FNAF 3, partie 2', 'Le mystère de Golden Freddy', 'Les secrets du Puppet', 'Springtrap expliqué', 'Qui est le Marionnettiste ?'],
      seed: function (o, s) {
        s.shelf('Démo · Les secrets du Puppet', 'review1');
        s.task('son', 'voix', 'FNAF 3, partie 1');
        s.task('publieur', 'publication', 'FNAF : la nuit 6 expliquée');
        s.sit('ecrivain', 'M3', 3, 'Discute à la table commune');
        s.sit('monteur', 'M1', 7, 'Échange avec Plume à la table commune');
        s.idea(3);
      } },
    { key: 'm2', dx: 24, owner: { name: 'Membre 2', color: '#5cc8ff' }, online: true, archived: 9, partition: true,
      ideas: ['ARCA : le making-of', 'Les animatroniques classés', 'ARCA, épisode 2', 'Les pires nuits'],
      seed: function (o, s) {
        s.shelf('Présentation d’ARCA', 'review2');
        s.task('monteur', 'montage', 'Top 5 des jumpscares');
        s.task('publieur', 'publication', 'Le lore en 60 secondes');
        s.sit('son', 'M2', 6, 'Écoute les prises à la table commune');
        s.idea(8);
      } },
    { key: 'm3', dx: 48, owner: { name: 'Membre 3', color: '#ff8fc4' }, online: false, archived: 11, partition: true,
      ideas: ['Les théories de la communauté', 'Easter eggs cachés', 'Speedrun commenté', 'Avant / après : les remasters'],
      seed: function (o, s) {
        s.shelf('Les théories de la communauté', 'review1');
        s.task('son', 'voix', 'Easter eggs cachés');
        s.idea(4);
      } }
  ];
  var sims = DESKS.map(function (d) {
    var o = OFFICE.create({ key: d.key, owner: d.owner, me: d.me, online: d.online, archived: d.archived, ideas: d.ideas, partition: d.partition,
      scriptedError: d.scriptedError, autoValidate: !d.me, seed: d.seed, on: { event: onEvent } });
    o.since = hhmm();
    return o;
  });
  // ---------- Agents réels (appli de bureau) ----------
  // Mon bureau passe en mode réel : Plume y est une vraie session Claude Code. Les bureaux des
  // collègues restent simulés jusqu'au partage de l'état (étape 3).
  function realDesk() {
    if (!window.AGENTS || !AGENTS.available()) return;
    sims.forEach(function (o) { if (o.me && !o.real) { o.goReal(); if (AGENTS.snap()) o.syncReal(AGENTS.snap()); } });
  }
  if (window.AGENTS) AGENTS.on(function (s) { sims.forEach(function (o) { if (o.real && o.me) o.syncReal(s); }); });

  // ---------- Présence réelle (NET) ----------
  // Mode démo : boutons Connecter / Déconnecter. Mode QG partagé : un bureau est allumé quand son
  // propriétaire a l'appli ouverte et connectée ; les noms viennent de la table `members`.
  var net = { state: 'demo' };
  function isLive() { return net.state !== 'demo'; }
  function applyNet(s) {
    net = s;
    if (s.state !== 'demo') {
      var meSeat = s.me ? s.me.seat : -1;
      DESKS.forEach(function (d, i) {
        var m = s.members.filter(function (x) { return x.seat === i; })[0];
        if (m) d.owner.name = m.name; else if (s.me) d.owner.name = 'Place libre';
        sims[i].me = d.me = i === meSeat;
        var on = s.state === 'live' && (i === meSeat || s.present.indexOf(i) >= 0);
        if (sims[i].online !== on) { sims[i].setOnline(on); sims[i].since = hhmm(); }
      });
    }
    // Le bureau réel n'est connu qu'une fois connecté (ou en démo, sans Supabase).
    if (s.state === 'live' || s.state === 'demo') realDesk();
    lastCards = -1;
    netUI();
  }
  var mode = 'login';
  function netUI() {
    var box = root && root.querySelector('[data-qg]'); if (!box) return;
    var veil = box.querySelector('[data-login]');
    var h = '', err = net.error ? '<div class="err">' + esc(net.error) + '</div>' : '';
    var mailIn = '<label for="qg-mail">E-mail</label><input id="qg-mail" name="email" type="email" autocomplete="username" required value="' + esc(net.email || '') + '">';
    if (net.state === 'login' || (net.state === 'signing' && mode !== 'signup')) {
      mode = 'login';
      h = '<h2>Connexion</h2><p>Accédez à l’environnement Shorts avec votre compte.</p>' +
        '<form data-f="in">' + mailIn + '<label for="qg-pw">Mot de passe</label><input id="qg-pw" name="pw" type="password" autocomplete="current-password" required>' +
        '<button class="btn primary" type="submit"' + (net.state === 'signing' ? ' disabled' : '') + '>' + (net.state === 'signing' ? 'Connexion…' : 'Se connecter') + '</button></form>' + err +
        '<button class="linkbtn" data-a="signup">Première connexion ? Créer un compte</button>';
    } else if (net.state === 'signup' || net.state === 'signing') {
      mode = 'signup';
      h = '<h2>Créer un compte</h2><p>Utilisez l’adresse e-mail enregistrée pour votre équipe.</p>' +
        '<form data-f="up">' + mailIn + '<label for="qg-pw">Mot de passe (8 caractères minimum)</label><input id="qg-pw" name="pw" type="password" autocomplete="new-password" minlength="8" required>' +
        '<label for="qg-pw2">Confirmer le mot de passe</label><input id="qg-pw2" name="pw2" type="password" autocomplete="new-password" minlength="8" required>' +
        '<button class="btn primary" type="submit"' + (net.state === 'signing' ? ' disabled' : '') + '>' + (net.state === 'signing' ? 'Création…' : 'Créer le compte') + '</button></form>' + err +
        '<button class="linkbtn" data-a="login">Vous avez déjà un compte ? Se connecter</button>';
    } else if (net.state === 'refused') {
      h = '<h2>Accès non autorisé</h2><p>Le compte <b>' + esc(net.email) + '</b> ne fait pas partie de l’équipe Shorts. Contactez un administrateur pour l’ajouter.</p>' +
        '<button class="btn second" data-a="out">Changer de compte</button>';
    } else if (net.state === 'error') {
      h = '<h2>Connexion impossible</h2>' + err + '<div style="display:flex;gap:8px"><button class="btn primary" data-a="retry">Réessayer</button><button class="btn second" data-a="out">Se déconnecter</button></div>';
    } else if (net.state === 'starting' || net.state === 'joining') {
      h = '<h2>Connexion en cours…</h2><p>Synchronisation avec l’équipe.</p>';
    }
    veil.hidden = !h;
    if (put(veil.firstChild, h)) {
      var f = veil.querySelector('form'), first = veil.querySelector('input');
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = function (n) { var i = f.querySelector('[name="' + n + '"]'); return i ? i.value : ''; };
        if (f.getAttribute('data-f') === 'in') NET.signIn(v('email'), v('pw')); else NET.signUp(v('email'), v('pw'), v('pw2'));
      });
      Array.prototype.forEach.call(veil.querySelectorAll('[data-a]'), function (b) {
        b.addEventListener('click', function () { var a = b.getAttribute('data-a'); if (a === 'signup' || a === 'login') NET.mode(a); if (a === 'out') NET.signOut(); if (a === 'retry') location.reload(); });
      });
      if (first && screen === 'qg') setTimeout(function () { first.focus(); }, 50);
    }
  }

  function kitFor(i, night) { var d = DESKS[i], p = P(d.dx, 0, 0); return TEAM_GFX.make(U, p[0], p[1], d.owner.color, { night: night, partition: d.partition }); }

  function onEvent(o, kind, p) {
    if (kind === 'ship') return ship(o, p);
    if (!o.me) return;
    if (kind === 'review') notify(p.stage === 'review1' ? 'Script à valider' : 'Aperçu à valider', p.title);
    if (kind === 'error') notify('Montage bloqué', 'média manquant pour « ' + p.title + ' »');
  }

  // ---------- Coffre vidéo et Drive ----------
  // Trajet des capsules dans les tuyaux (cases du plateau), du tube de chaque bureau jusqu'au coffre.
  var PIPES = [
    [[20.78, 16], [20.78, 29.02], [41.5, 29.02]],
    [[44.78, 16], [44.78, 26.5]],
    [[68.78, 16], [68.78, 29.02], [48, 29.02]]
  ];
  var BEAM = [[44.7, 29.2, 7.4], [44.6, 29.4, 10.4]];
  var vt = 0, items = [
    { title: 'FNAF : le bébé qui pleure', owner: 'Pierre', color: '#ffc23d', st: 'drive', at: '09:12' },
    { title: 'ARCA : le teaser', owner: 'Membre 2', color: '#5cc8ff', st: 'drive', at: '10:03' },
    { title: 'Les 3 fins secrètes', owner: 'Membre 3', color: '#ff8fc4', st: 'drive', at: '10:41' }
  ];
  function along(pts, f) {
    var L = [], tot = 0; for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
    var d = f * tot; for (var j = 0; j < L.length; j++) { if (d <= L[j]) { var r = L[j] ? d / L[j] : 0; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * r, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * r]; } d -= L[j]; }
    return pts[pts.length - 1];
  }
  function ship(o, p) {
    items.push({ title: p.title, owner: o.owner.name, color: o.owner.color, st: 'tube', pipe: sims.indexOf(o), t0: vt });
  }
  function vaultTick(dt) {
    vt += dt;
    items.forEach(function (it) {
      if (it.st === 'tube' && vt - it.t0 > 3.2) { it.st = 'coffre'; it.t0 = vt; }
      else if (it.st === 'coffre' && vt - it.t0 > 3.5 && !items.some(function (x) { return x.st === 'up'; })) { it.st = 'up'; it.t0 = vt; }
      else if (it.st === 'up' && vt - it.t0 > 1.4) { it.st = 'drive'; it.at = hhmm(); }
    });
  }

  // ---------- Hall commun ----------
  function plant(S, x, y) { S.box(x, y, 0, 1.1, 1.1, 1, '#c0603f'); S.box(x - 0.2, y - 0.2, 1, 1.5, 1.5, 1.3, '#4caf6a'); S.box(x + 0.15, y + 0.15, 2.3, 0.8, 0.8, 0.8, '#5fc77c'); }
  // Sol, murs extérieurs et tuyaux : sous les bureaux.
  function hallBase() {
    var S = cs(), B = { base: true };
    S.box(0, 0, -0.8, 72, 34, 0.8, '#4b4380', B);
    for (var x = 0; x < 72; x += 2) for (var y = 0; y < 34; y += 2) {
      if (y < 16 && (x < 22 || (x >= 24 && x < 46) || (x >= 48 && x < 70))) continue;
      S.box(x, y, 0, 2, 2, 0, '#000', { base: true, flat: true, line: false, top: (x + y) % 4 ? '#9a93c4' : '#8f88b8' });
    }
    [22, 46, 70].forEach(function (x) { S.box(x, -0.6, 0, 2, 0.6, 7.5, '#4b3f8f', B); S.box(x, -0.6, 7.5, 2, 0.6, 0.4, '#8a82c4', B); });
    S.box(-0.6, 16, 0, 0.6, 18, 7.5, '#3f3582', { base: true, right: '#352c6e' });
    S.box(-0.6, 16, 7.5, 0.6, 18, 0.4, '#8a82c4', { base: true, right: '#8a82c4' });
    // Grandes fenêtres et porte d'entrée sur le mur de gauche.
    [17.6, 23.0].forEach(function (y0) {
      S.box(0, y0, 2.4, 0.2, 4.4, 4.2, '#e8e0ff', B);
      S.box(0.2, y0 + 0.3, 2.7, 0.05, 3.8, 3.6, '#0d0b1e', { base: true, line: false, right: '#0d0b1e' });
      [[0.8, 4.6], [1.6, 3.4], [2.5, 5.6], [3.1, 4.0]].forEach(function (s) { S.box(0.26, y0 + s[0], s[1], 0.02, 0.14, 0.14, '#fff', { base: true, line: false, right: '#fff' }); });
    });
    S.box(0, 29, 0, 0.25, 3.6, 5.2, '#2a2160', B); S.box(0.25, 29.3, 0, 0.05, 3.0, 4.8, '#6b5fb0', { base: true, line: false, right: '#6b5fb0' });
    S.box(0.3, 30.6, 2.2, 0.15, 0.2, 0.7, '#ffc23d', { base: true, line: false, right: '#ffc23d' });
    // Tapis du salon.
    S.box(3, 20.5, 0, 12.5, 10, 0, '#000', { base: true, flat: true, line: false, top: '#6b5fb0' });
    S.box(3.4, 20.9, 0, 11.7, 9.2, 0, '#000', { base: true, flat: true, line: false, top: '#7a6ec0' });
    // Tuyaux au sol, à la couleur de chaque bureau (assombris si le bureau est éteint).
    var segs = [
      [[20.55, 16, 0.45, 13.25], [20.55, 28.8, 20.95, 0.45]],
      [[44.55, 16, 0.45, 10.5]],
      [[68.55, 16, 0.45, 13.25], [48, 28.8, 21, 0.45]]
    ];
    segs.forEach(function (list, i) {
      var c = sims[i].online ? DESKS[i].owner.color : TEAM_GFX.night(DESKS[i].owner.color);
      list.forEach(function (s) { S.box(s[0], s[1], 0, s[2], s[3], 0.45, c, { base: true, lw: 1.6 }); });
    });
    return VOX.render([S]);
  }
  // Mobilier du hall et coffre : devant les bureaux.
  function hallFront() {
    var S = cs();
    // Salon : deux canapés face à face, table basse, lampadaire.
    S.box(4.0, 21.4, 0, 0.6, 2.8, 1.8, '#249684'); S.box(12.5, 21.4, 0, 0.6, 2.8, 1.8, '#249684');
    S.box(4.6, 21.4, 0, 7.9, 0.8, 2.6, '#2bb3a0'); S.box(4.6, 22.2, 0, 7.9, 2.0, 1.2, '#2bb3a0');
    ['#ffc23d', '#5cc8ff', '#ff8fc4'].forEach(function (c, i) { S.box(5.2 + i * 2.6, 22.4, 1.2, 1.5, 0.6, 0.9, c); });
    S.box(6.4, 25.2, 0, 4.2, 2.0, 0.9, '#c48a5a'); S.box(7.0, 25.6, 0.9, 0.4, 0.4, 0.45, '#fbf7ef'); S.box(9.0, 25.8, 0.9, 1.0, 0.8, 0.08, '#ff8fc4', { lw: 1 });
    S.box(4.0, 27.6, 0, 0.6, 2.8, 1.8, '#7a5be0'); S.box(12.5, 27.6, 0, 0.6, 2.8, 1.8, '#7a5be0');
    S.box(4.6, 27.6, 0, 7.9, 2.0, 1.2, '#9b7bff'); S.box(4.6, 29.6, 0, 7.9, 0.8, 2.6, '#9b7bff');
    S.box(14.2, 22.0, 0, 0.3, 0.3, 4.4, '#5a5f7a'); S.box(13.6, 21.4, 4.4, 1.5, 1.5, 1.0, '#ffe066');
    // Bar : comptoir, machine à café, tabourets.
    S.box(54, 20.6, 0, 13, 1.6, 2.2, '#9b6a43'); S.box(53.8, 20.4, 2.2, 13.4, 2.0, 0.3, '#c48a5a');
    S.box(55, 20.7, 2.5, 1.4, 1.0, 1.5, '#3a3f5c'); S.box(55.2, 21.7, 2.9, 0.5, 0.1, 0.4, '#ff5d7a', { line: false });
    S.box(57.4, 21.0, 2.5, 0.45, 0.45, 0.5, '#fbf7ef'); S.box(58.1, 21.0, 2.5, 0.45, 0.45, 0.5, '#ff8fc4'); S.box(62, 20.8, 2.5, 2.2, 1.2, 0.9, '#ffd27a');
    for (var i = 0; i < 4; i++) { S.box(55.5 + i * 2.9, 23.3, 0, 0.35, 0.35, 1.5, '#5a5f7a'); S.box(55.2 + i * 2.9, 23.0, 1.5, 0.95, 0.95, 0.3, '#ff5d7a'); }
    [[22.45, 17.2], [46.45, 17.2], [1.0, 32.4], [70.4, 32.4], [16.6, 31.6], [51.0, 31.6]].forEach(function (p) { plant(S, p[0], p[1]); });
    // Coffre vidéo : socle, corps blindé, porte à volant, écran, antenne vers le Drive.
    S.box(41, 26, 0, 7.5, 7, 0.5, '#3a3f5c');
    S.box(41.5, 26.5, 0.5, 6.5, 6, 5.2, '#6b7194');
    S.box(41.3, 26.3, 5.7, 6.9, 6.4, 0.4, '#8a93ad');
    S.box(42.4, 32.5, 1.1, 3.8, 0.3, 3.6, '#a7adbf'); S.box(42.9, 32.8, 1.6, 2.8, 0.12, 2.6, '#c9d3ee');
    S.box(43.2, 32.92, 2.75, 2.2, 0.12, 0.25, '#5a5f7a'); S.box(44.18, 32.92, 1.8, 0.25, 0.12, 2.2, '#5a5f7a'); S.box(43.95, 33.04, 2.55, 0.7, 0.2, 0.65, '#3a3f5c');
    S.box(48, 27.4, 2.4, 0.15, 3.6, 2.2, '#151030');
    S.box(48.15, 27.8, 3.7, 0.05, 2.6, 0.45, '#6fdc8c', { line: false }); S.box(48.15, 27.8, 2.9, 0.05, 1.6, 0.35, '#5cc8ff', { line: false });
    S.box(44.3, 28.8, 6.1, 0.8, 0.8, 1.2, '#5a5f7a'); S.box(44.1, 28.6, 7.3, 1.2, 1.2, 0.35, '#8a93ad');
    sims.forEach(function (o, i) {
      var n = Math.min(4, items.filter(function (it) { return it.st === 'coffre' && it.owner === o.owner.name; }).length);
      for (var j = 0; j < n; j++) S.box([41.8, 44.3, 46.4][i], 31.0, 6.1 + j * 0.55, 1.4, 1.4, 0.5, o.owner.color);
    });
    // Le Drive de l'équipe : un nuage au-dessus du coffre.
    var C = cs();
    C.box(42.0, 29.6, 10.6, 2.4, 2.4, 1.3, '#dcd6ff'); C.box(46.6, 29.4, 10.7, 2.4, 2.2, 1.2, '#dcd6ff');
    C.box(43.6, 28.6, 10.9, 3.8, 3.2, 1.7, '#ece8ff'); C.box(44.4, 28.2, 12.3, 2.3, 2.3, 1.2, '#f4f1ff');
    C.box(44.8, 31.8, 11.4, 1.1, 0.1, 0.8, '#6fdc8c', { line: false }); C.box(45.1, 31.8, 11.0, 0.5, 0.1, 0.45, '#6fdc8c', { line: false });
    return VOX.render([S]).concat(VOX.render([C]));
  }

  // ---------- Écran du QG ----------
  var views = [], lastCards = -1, frontSig = '', baseSig = '', world = null, vp = null;
  var cam = { s: 1, x: 0, y: 0 };
  function mount(container, h) {
    hooks = h || {}; root = container;
    root.innerHTML = '<div data-qg style="position:absolute;inset:0"></div><div data-detail style="position:absolute;inset:0" hidden></div>';
    buildQG();
    showQG();
  }
  function poly(pts) { var b = [Infinity, Infinity, -Infinity, -Infinity]; pts.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return { b: b, clip: 'polygon(' + pts.map(function (p) { return (p[0] - b[0]).toFixed(1) + 'px ' + (p[1] - b[1]).toFixed(1) + 'px'; }).join(',') + ')' }; }
  function buildQG() {
    var box = root.querySelector('[data-qg]');
    var b0 = P(BEAM[0][0], BEAM[0][1], BEAM[0][2]), b1 = P(BEAM[1][0], BEAM[1][1], BEAM[1][2]);
    var vtag = P(44.7, 33.6, 0), dtag = P(48.6, 29.4, 12.2);
    box.innerHTML =
      '<div data-vp class="vp">' +
        '<div data-world class="world" style="width:' + W + 'px;height:' + H + 'px">' +
          '<div data-hall style="position:absolute;inset:0;z-index:0;pointer-events:none"></div>' +
          DESKS.map(function (d, i) { return '<div data-room="' + i + '" style="position:absolute;inset:0;isolation:isolate;z-index:' + (1 + i) + ';pointer-events:none"></div>'; }).join('') +
          '<div data-caps style="position:absolute;inset:0;z-index:5;pointer-events:none"></div>' +
          '<div data-front style="position:absolute;inset:0;z-index:6;pointer-events:none"></div>' +
          '<svg width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;z-index:7;pointer-events:none" aria-hidden="true">' +
            '<line x1="' + b0[0] + '" y1="' + b0[1] + '" x2="' + b1[0] + '" y2="' + b1[1] + '" stroke="#07051a" stroke-width="9"/>' +
            '<line data-beam x1="' + b0[0] + '" y1="' + b0[1] + '" x2="' + b1[0] + '" y2="' + b1[1] + '" stroke="#6fdc8c" stroke-width="5" stroke-dasharray="6 6"/></svg>' +
          '<div data-ups style="position:absolute;inset:0;z-index:8;pointer-events:none"></div>' +
          '<div class="ov tag big2" style="left:' + vtag[0] + 'px;top:' + vtag[1] + 'px;z-index:9">Coffre</div>' +
          '<div class="ov tag big2" data-drive style="left:' + dtag[0] + 'px;top:' + dtag[1] + 'px;z-index:9;transform:none;background:#e8e4ff;color:#1a1233"></div>' +
          '<div data-qhits style="position:absolute;inset:0;z-index:10;pointer-events:none"></div>' +
        '</div>' +
      '</div>' +
      '<header class="topbar env">' +
        '<div style="display:flex;align-items:center;gap:16px">' +
          '<button class="btn small" data-back><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg>Environnements</button>' +
          '<div><div class="eyebrow">Environnement partagé</div><h1 class="h-env">Shorts</h1></div></div>' +
        '<div class="presence-wrap"><button class="presence" data-pres aria-haspopup="true" aria-expanded="false"></button>' +
          '<div class="pop paper" data-pop hidden><div data-team></div></div></div>' +
      '</header>' +
      '<div data-login class="veil" hidden><div class="paper logincard"></div></div>' +
      '<details class="chunk qcard" style="right:20px;bottom:20px;width:360px"><summary data-sum>Exports Drive</summary><div data-list></div></details>' +
      '<div class="chunk zoombar"><button class="btn small mini" data-zoom="-1" aria-label="Dézoomer">−</button><button class="btn small mini" data-fit>Vue d’ensemble</button><button class="btn small mini" data-zoom="1" aria-label="Zoomer">+</button></div>';
    var q = function (s) { return box.querySelector(s); };
    world = q('[data-world]'); vp = q('[data-vp]');
    q('[data-back]').addEventListener('click', function () { if (hooks.back) hooks.back(); });
    var pres = q('[data-pres]'), pop = q('[data-pop]');
    pres.addEventListener('click', function (e) { e.stopPropagation(); setPop(pop.hidden); });
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function () { setPop(false); });
    q('[data-fit]').addEventListener('click', function () { fitAll(); applyCam(true); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-zoom]'), function (b) { b.addEventListener('click', function () { zoomAt(720, 470, +b.getAttribute('data-zoom') > 0 ? 1.25 : 0.8, true); }); });
    views = DESKS.map(function (d, i) {
      var v = OFFICE.view(q('[data-room="' + i + '"]'), sims[i], function (night) { return kitFor(i, night); }, {});
      var fl = poly(kitFor(i, false).floor()), tl = P(d.dx - 0.6, -0.6, 8.4);
      q('[data-qhits]').insertAdjacentHTML('beforeend',
        '<button class="hit qhit" data-enter="' + i + '" aria-label="Entrer dans le bureau de ' + esc(d.owner.name) + '" style="pointer-events:auto;left:' + Math.round(fl.b[0]) + 'px;top:' + Math.round(fl.b[1]) + 'px;width:' + Math.round(fl.b[2] - fl.b[0]) + 'px;height:' + Math.round(fl.b[3] - fl.b[1]) + 'px;clip-path:' + fl.clip + '"></button>' +
        '<button class="qtag" data-tag="' + i + '" style="left:' + Math.round(tl[0]) + 'px;top:' + Math.round(tl[1] - 52) + 'px"></button>');
      return v;
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-enter],[data-tag]'), function (b) {
      b.addEventListener('click', function () { if (dragged) return; openDesk(+(b.getAttribute('data-enter') || b.getAttribute('data-tag'))); });
    });
    pan();
    fitAll(); applyCam(false);
    frontSig = ''; baseSig = ''; lastCards = -1;
    netUI();
  }

  // ---------- Caméra : glisser, zoomer, recentrer ----------
  var drag = null, dragged = false;
  function stageK() { var st = document.getElementById('stage'); return st ? st.getBoundingClientRect().width / 1440 : 1; }
  function applyCam(anim) {
    world.style.transition = anim ? 'transform .45s ease' : 'none';
    world.style.transform = 'translate(' + cam.x.toFixed(1) + 'px,' + cam.y.toFixed(1) + 'px) scale(' + cam.s.toFixed(3) + ')';
  }
  function fitAll() { cam.s = Math.min(1440 / W, 832 / H); cam.x = (1440 - W * cam.s) / 2; cam.y = 60 + (840 - H * cam.s) / 2; }
  function zoomAt(sx, sy, f, anim) {
    var ns = Math.max(0.5, Math.min(1.6, cam.s * f));
    cam.x = sx - (sx - cam.x) * ns / cam.s; cam.y = sy - (sy - cam.y) * ns / cam.s; cam.s = ns;
    applyCam(anim);
  }
  function focus(i) {
    var c = P(DESKS[i].dx + 11, 8, 2);
    cam.s = 1.25; cam.x = 720 - c[0] * cam.s; cam.y = 420 - c[1] * cam.s; applyCam(true);
  }
  function pan() {
    vp.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; dragged = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var k = stageK(), dx = (e.clientX - drag.x) / k, dy = (e.clientY - drag.y) / k;
      if (Math.abs(dx) + Math.abs(dy) > 5) { dragged = true; vp.classList.add('grabbing'); }
      if (!dragged) return;
      cam.x = drag.cx + dx; cam.y = drag.cy + dy; applyCam(false);
    });
    window.addEventListener('pointerup', function () { if (!drag) return; drag = null; vp.classList.remove('grabbing'); setTimeout(function () { dragged = false; }, 0); });
    vp.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = document.getElementById('stage').getBoundingClientRect(), k = stageK();
      zoomAt((e.clientX - r.left) / k, (e.clientY - r.top) / k, e.deltaY < 0 ? 1.12 : 1 / 1.12, false);
    }, { passive: false });
  }

  function setPop(open) {
    var pop = root && root.querySelector('[data-pop]'), b = root && root.querySelector('[data-pres]');
    if (!pop) return false;
    var was = !pop.hidden; pop.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
    return was;
  }
  function showQG() {
    screen = 'qg';
    root.querySelector('[data-qg]').hidden = false;
    root.querySelector('[data-detail]').hidden = true;
    lastCards = -1;
  }
  function openDesk(i) {
    setPop(false);
    screen = 'detail';
    var el = root.querySelector('[data-detail]');
    el.hidden = false; root.querySelector('[data-qg]').hidden = true;
    det = OFFICE.detail(el, sims[i], { back: showQG, toast: function (m) { if (hooks.toast) hooks.toast(m); }, paused: function () { return !running; }, togglePause: togglePause });
    sims[i].dirty = true;
  }
  function togglePause() {
    running = !running;
    if (det && screen === 'detail') det.paint();
  }

  function statusLine(o) {
    if (o.owner.name === 'Place libre') return 'Poste libre';
    if (!o.online) return 'Hors ligne depuis ' + o.since;
    var c = o.counts();
    return 'En ligne · ' + c.work + ' au travail' + (c.wait ? ' · ' + c.wait + ' à valider' : '') + (c.err ? ' · 1 bloqué' : '');
  }
  function drawQG(t) {
    var box = root.querySelector('[data-qg]'), q = function (s) { return box.querySelector(s); };
    var bs = sims.map(function (o) { return o.online; }).join();
    if (bs !== baseSig) { baseSig = bs; q('[data-hall]').innerHTML = faces(hallBase()); }
    var fs = items.map(function (it) { return it.st; }).join();
    if (fs !== frontSig) { frontSig = fs; q('[data-front]').innerHTML = faces(hallFront()); }
    views.forEach(function (v) { v.draw(t); });
    var caps = '', ups = '';
    items.forEach(function (it) {
      if (it.st === 'tube') { var w = along(PIPES[it.pipe], Math.min(1, (vt - it.t0) / 3.2)), p = P(w[0], w[1], 0.75); caps += '<div class="capsule" style="left:' + p[0].toFixed(0) + 'px;top:' + p[1].toFixed(0) + 'px;background:' + it.color + '"></div>'; }
      if (it.st === 'up') {
        var f = Math.min(1, (vt - it.t0) / 1.4), a = P(BEAM[0][0], BEAM[0][1], BEAM[0][2]), b = P(BEAM[1][0], BEAM[1][1], BEAM[1][2]);
        ups += '<div class="capsule" style="left:' + (a[0] + (b[0] - a[0]) * f).toFixed(0) + 'px;top:' + (a[1] + (b[1] - a[1]) * f).toFixed(0) + 'px;background:' + it.color + '"></div>';
      }
    });
    q('[data-caps]').innerHTML = caps; q('[data-ups]').innerHTML = ups;
    q('[data-beam]').classList.toggle('flow', items.some(function (it) { return it.st === 'up'; }));
    if (t - lastCards > 0.4 || lastCards < 0) { lastCards = t; cards(box); }
  }
  function put(el, html) { if (el._h === html) return false; el._h = html; el.innerHTML = html; return true; }
  function cards(box) {
    var q = function (s) { return box.querySelector(s); };
    var nDrive = items.filter(function (it) { return it.st === 'drive'; }).length;
    put(q('[data-drive]'), 'Drive · ' + nDrive + ' vidéo' + (nDrive > 1 ? 's' : ''));
    put(q('[data-sum]'), 'Exports Drive <span class="count-s">' + nDrive + '</span>');
    DESKS.forEach(function (d, i) {
      var o = sims[i];
      put(q('[data-tag="' + i + '"]'), '<span class="sq" style="background:' + d.owner.color + '"></span><b>' + (o.me ? 'Mon bureau' : 'Bureau de ' + esc(d.owner.name)) + '</b>' +
        '<span class="pill ' + (o.online ? 'on' : 'off') + '">' + (o.online ? 'En ligne' : 'Hors ligne') + '</span>');
    });
    var ppl = people(), onl = ppl.filter(function (p) { return p.online; }).length;
    var stateTxt = net.state === 'live' || net.state === 'demo' ? onl + ' / ' + ppl.length + ' en ligne'
      : net.state === 'refused' || net.state === 'error' ? 'Non connecté' : net.state === 'starting' || net.state === 'joining' ? 'Connexion…' : 'Non connecté';
    put(q('[data-pres]'), '<span class="stack">' + ppl.map(function (p) {
        return '<span class="av sm' + (p.online ? '' : ' off') + '" style="background:' + (p.online ? p.color : '#2e2766') + '" title="' + esc(p.name) + '">' + esc(p.name.charAt(0).toUpperCase()) + '</span>';
      }).join('') + '</span><span>' + stateTxt + '</span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2"/></svg>');
    var t1 = put(q('[data-team]'), '<div class="pop-h">Membres</div>' +
      DESKS.map(function (d, i) {
        var o = sims[i];
        if (isLive() && d.owner.name === 'Place libre') return '';
        return '<div class="prow"><span class="av sm' + (o.online ? '' : ' off') + '" style="background:' + (o.online ? d.owner.color : '#c9c3ea') + '">' + esc(d.owner.name.charAt(0).toUpperCase()) + '</span>' +
          '<button class="pname" data-focus="' + i + '" title="Afficher sur le plan"><b>' + esc(d.owner.name) + (o.me ? ' <span class="you">vous</span>' : '') + '</b><span data-st="' + i + '"></span></button>' +
          (o.me || isLive() ? '' : '<button class="linkbtn sm" data-sim="' + i + '">' + (o.online ? 'Simuler départ' : 'Simuler arrivée') + '</button>') +
          '<button class="btn small mini" data-go="' + i + '">Ouvrir</button></div>';
      }).join('') +
      (net.me ? '<div class="pop-f"><span>' + esc(net.email) + '</span><button class="linkbtn sm" data-signout>Se déconnecter</button></div>'
        : !isLive() ? '<div class="pop-f"><span>Mode démonstration : présence simulée</span></div>' : ''));
    DESKS.forEach(function (d, i) { var el = q('[data-st="' + i + '"]'), s = statusLine(sims[i]); if (el && el.textContent !== s) el.textContent = s; });
    var ST = { tube: 'Transfert…', coffre: 'En attente', up: 'Envoi…', drive: 'Sur le Drive' };
    put(q('[data-list]'), '<div style="display:flex;flex-direction:column;gap:8px">' +
      items.slice(-4).reverse().map(function (it) {
        return '<div class="qrow"><span class="sq" style="background:' + it.color + '"></span><span style="flex:1;min-width:0"><b>' + esc(it.title) + '</b><br><span class="act">' + esc(it.owner) + '</span></span>' +
          '<span class="pill ' + (it.st === 'drive' ? 'on' : 'busy') + '">' + ST[it.st] + (it.st === 'drive' && it.at ? ' · ' + it.at : '') + '</span></div>';
      }).join('') + '</div>');
    if (!t1) return;
    Array.prototype.forEach.call(box.querySelectorAll('[data-focus]'), function (b) { b.addEventListener('click', function () { setPop(false); }); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-sim]'), function (b) {
      b.addEventListener('click', function () { var o = sims[+b.getAttribute('data-sim')]; o.setOnline(!o.online); o.since = hhmm(); lastCards = -1; });
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-go]'), function (b) { b.addEventListener('click', function () { openDesk(+b.getAttribute('data-go')); }); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-signout]'), function (b) { b.addEventListener('click', function () { NET.signOut(); }); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-focus]'), function (b) { b.addEventListener('click', function () { focus(+b.getAttribute('data-focus')); }); });
  }

  // ---------- Boucle commune ----------
  var last = null, wall = 0;
  function frame(ts) {
    var dt = last === null ? 0 : Math.min(0.1, (ts - last) / 1000); last = ts; wall += dt;
    if (running) { sims.forEach(function (o) { o.tick(dt); }); vaultTick(dt); }
    if (root && root.offsetParent !== null) {
      if (screen === 'qg') drawQG(wall); else if (det) det.draw(wall);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (window.NET) NET.on(applyNet);

  function people() {
    return DESKS.map(function (d, i) { return { name: d.owner.name, color: d.owner.color, online: sims[i].online, me: !!sims[i].me }; })
      .filter(function (p) { return !(isLive() && p.name === 'Place libre'); });
  }

  return {
    mount: mount,
    people: people,
    escape: function () { if (setPop(false)) return true; if (screen === 'detail') { showQG(); return true; } return false; },
    counts: function () {
      var c = { work: 0, wait: 0, err: 0 };
      sims.forEach(function (o) { var k = o.counts(); c.work += k.work; if (o.me) { c.wait = k.wait; c.err = k.err; } });
      return c;
    }
  };
})();
