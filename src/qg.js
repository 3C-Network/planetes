// Planètes : la planète Shorts. Un campus posé sur un morceau de planète, plus grand que l'écran :
// trois usines fermées le long du fond (une par membre, éclairées quand leur propriétaire est connecté) et,
// devant, les espaces communs : salon en terrasse, jardin et bassin, kiosque à café, coffre vidéo et Drive de l'équipe ;
// à droite, le parc (kiosque à musique, fontaine, bancs, pigeons).
// On s'y déplace en glissant, on zoome à la molette ; un clic sur une usine y entre.
var QG = (function () {
  var U = 20, OX0 = 640, OY0 = 300, W = 2240, H = 1700, XM = 90;   // plateau : 90 × 34 cases (le parc à partir de x = 72)
  var hooks = {}, root = null, screen = 'qg', det = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hhmm() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function notify(title, body) { if (hooks.toast) hooks.toast(title + ' · ' + body); }
  function cs() { var s = new VOX.Scene(U, OX0, OY0); s.lk = U / 29; return s; }
  function P(x, y, z) { return cs().p(x, y, z || 0); }

  // ---------- Les trois usines, côte à côte le long du fond ----------
  var SEAT_COLORS = ['#ffc23d', '#5cc8ff', '#ff8fc4'];
  var DESKS = [
    { key: 'pierre', dx: 0, owner: { name: 'Pierre', color: SEAT_COLORS[0] }, me: true, online: true, archived: 14, scriptedError: true,
      seed: function (o, s) {
        s.shelf('Démo · Les secrets du Puppet', 'review1');
        s.task('son', 'voix', 'FNAF 3, partie 1');
        s.task('publieur', 'publication', 'FNAF : la nuit 6 expliquée');
        s.sit('ecrivain', 'CF1', 4, 'Pause café');
        s.sit('monteur', 'MT2', 6, 'Réunion improvisée');
        ['FNAF 3, partie 2', 'Le mystère de Golden Freddy', 'Springtrap expliqué'].forEach(s.idea);
      } },
    { key: 'm2', dx: 24, owner: { name: 'Membre 2', color: SEAT_COLORS[1] }, online: true, archived: 9, autoRun: true,
      ideas: ['ARCA : le making-of', 'Les animatroniques classés', 'ARCA, épisode 2', 'Les pires nuits'],
      seed: function (o, s) {
        s.shelf('Présentation d’ARCA', 'review2');
        s.task('monteur', 'montage', 'Top 5 des jumpscares');
        s.task('publieur', 'publication', 'Le lore en 60 secondes');
        s.sit('son', 'CF3', 6, 'Pause café');
      } },
    { key: 'm3', dx: 48, owner: { name: 'Membre 3', color: SEAT_COLORS[2] }, online: false, archived: 11, autoRun: true,
      ideas: ['Les théories de la communauté', 'Easter eggs cachés', 'Speedrun commenté', 'Avant / après : les remasters'],
      seed: function (o, s) {
        s.shelf('Les théories de la communauté', 'review1');
        s.task('son', 'voix', 'Easter eggs cachés');
      } }
  ];
  var sims = DESKS.map(function (d) {
    var o = OFFICE.create({ key: d.key, owner: d.owner, me: d.me, online: d.online, archived: d.archived, ideas: d.ideas, autoRun: d.autoRun,
      scriptedError: d.scriptedError, seed: d.seed, on: { event: onEvent } });
    o.since = hhmm();
    return o;
  });
  // ---------- Agents réels (appli de bureau) ----------
  // Mon usine passe en mode réel : ses six agents y sont de vraies sessions Claude Code.
  // Les usines des collègues restent simulées tant que leur état n'est pas partagé.
  function realDesk() {
    if (!window.AGENTS || !AGENTS.available()) return;
    sims.forEach(function (o) { if (o.me && !o.real) { o.goReal(); if (AGENTS.snap()) o.syncReal(AGENTS.snap()); } });
  }
  if (window.AGENTS) AGENTS.on(function (s) { sims.forEach(function (o) { if (o.real && o.me) o.syncReal(s); }); });

  // ---------- Profil et présence ----------
  // Couleurs des collègues : reçues avec leur présence, gardées ici pour les montrer quand ils sont hors ligne.
  var COLKEY = 'planetes-couleurs', seen = {};
  try { seen = JSON.parse(localStorage.getItem(COLKEY) || '{}'); } catch (e) { seen = {}; }
  function applyProfiles() {
    var mine = window.PROFIL ? PROFIL.get() : { color: '', afk: false }, prof = net.profiles || {}, changed = false;
    DESKS.forEach(function (d, i) {
      var o = sims[i], p = prof[i], col;
      if (o.me) { col = mine.color || seen[i] || SEAT_COLORS[i]; o.afk = !!mine.afk; }
      else { if (p && p.color) { if (seen[i] !== p.color) { seen[i] = p.color; changed = true; } } col = seen[i] || SEAT_COLORS[i]; o.afk = !!(p && p.afk); }
      if (d.owner.color !== col) { d.owner.color = col; o.dirty = true; }
    });
    if (changed) try { localStorage.setItem(COLKEY, JSON.stringify(seen)); } catch (e) { /* rien */ }
  }
  if (window.PROFIL) PROFIL.on(function () { applyProfiles(); lastCards = -1; });

  // Mode démo : boutons Simuler arrivée / départ. Mode QG partagé : une usine est allumée quand son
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
    applyProfiles();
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
      h = '<h2>Connexion</h2><p>Accédez à la planète Shorts avec votre compte.</p>' +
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

  function onEvent(o, kind, p) {
    if (kind === 'ship') return ship(o, p);
    if (!o.me) return;
    if (kind === 'review') notify(p.stage === 'review1' ? 'Script à valider' : 'Aperçu à valider', p.title);
    if (kind === 'error') notify('Montage bloqué', 'média manquant pour « ' + p.title + ' »');
  }

  // ---------- Coffre vidéo et Drive ----------
  // Trajet des capsules dans les tuyaux (cases du plateau), de chaque usine jusqu'au coffre.
  var PIPES = [
    [[20.78, 14.4], [20.78, 29.02], [41.5, 29.02]],
    [[44.78, 14.4], [44.78, 26.5]],
    [[68.78, 14.4], [68.78, 29.02], [48, 29.02]]
  ];
  var BEAM = [[44.7, 29.2, 7.4], [44.6, 29.4, 10.4]];
  var vt = 0, items = [
    { title: 'FNAF : le bébé qui pleure', owner: 'Pierre', color: SEAT_COLORS[0], st: 'drive', at: '09:12' },
    { title: 'ARCA : le teaser', owner: 'Membre 2', color: SEAT_COLORS[1], st: 'drive', at: '10:03' },
    { title: 'Les 3 fins secrètes', owner: 'Membre 3', color: SEAT_COLORS[2], st: 'drive', at: '10:41' }
  ];
  function along(pts, f) {
    var L = [], tot = 0; for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
    var d = f * tot; for (var j = 0; j < L.length; j++) { if (d <= L[j]) { var r = L[j] ? d / L[j] : 0; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * r, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * r]; } d -= L[j]; }
    return pts[pts.length - 1];
  }
  function ship(o, p) { items.push({ title: p.title, owner: o.owner.name, color: o.owner.color, st: 'tube', pipe: sims.indexOf(o), t0: vt }); }
  function vaultTick(dt) {
    vt += dt;
    items.forEach(function (it) {
      if (it.st === 'tube' && vt - it.t0 > 3.2) { it.st = 'coffre'; it.t0 = vt; }
      else if (it.st === 'coffre' && vt - it.t0 > 3.5 && !items.some(function (x) { return x.st === 'up'; })) { it.st = 'up'; it.t0 = vt; }
      else if (it.st === 'up' && vt - it.t0 > 1.4) { it.st = 'drive'; it.at = hhmm(); }
    });
  }

  // ---------- Le campus ----------
  var B = { base: true }, FLAT = function (c) { return { base: true, flat: true, line: false, top: c }; };
  function tree(S, x, y, s, c) {
    s = s || 1; c = c || ['#3f9a6a', '#4fb47c', '#66c98f'];
    S.box(x + 0.35 * s, y + 0.35 * s, 0, 0.5 * s, 0.5 * s, 1.6 * s, '#8a5a3b');
    S.box(x - 0.4 * s, y - 0.4 * s, 1.6 * s, 2.0 * s, 2.0 * s, 1.3 * s, c[0]);
    S.box(x - 0.1 * s, y - 0.1 * s, 2.9 * s, 1.4 * s, 1.4 * s, 1.0 * s, c[1]);
    S.box(x + 0.2 * s, y + 0.2 * s, 3.9 * s, 0.8 * s, 0.8 * s, 0.6 * s, c[2]);
  }
  function lamp(S, x, y) { S.box(x, y, 0, 0.3, 0.3, 3.4, '#4b4380', { lw: 1.2 }); S.box(x - 0.2, y - 0.2, 3.4, 0.7, 0.7, 0.5, '#fff2b3', { lw: 1.2 }); }
  function bench(S, x, y) { S.box(x, y, 0, 0.25, 1.6, 0.5, '#5a5f7a'); S.box(x + 1.3, y, 0, 0.25, 1.6, 0.5, '#5a5f7a'); S.box(x - 0.1, y - 0.1, 0.5, 1.75, 1.8, 0.2, '#c48a5a'); S.box(x - 0.1, y - 0.1, 0.7, 0.25, 1.8, 0.8, '#c48a5a'); }
  function flowers(S, x, y, w, d, c) { S.box(x, y, 0, w, d, 0.5, '#8a5a3b'); S.box(x + 0.1, y + 0.1, 0.5, w - 0.2, d - 0.2, 0.25, '#4caf6a', { line: false }); for (var i = 0; i < w - 0.6; i += 0.9) S.box(x + 0.3 + i, y + d / 2 - 0.2, 0.75, 0.4, 0.4, 0.3, c[Math.round(i / 0.9) % c.length], { line: false }); }
  // Banc : assise le long de x, dossier côté y (face au spectateur), ou le long de y, dossier côté x (flip : dossier à droite).
  function benchY(S, x, y) { S.box(x + 0.15, y, 0, 0.25, 0.9, 0.5, '#5a5f7a'); S.box(x + 1.6, y, 0, 0.25, 0.9, 0.5, '#5a5f7a'); S.box(x, y, 0.5, 2.0, 1.0, 0.2, '#c48a5a'); S.box(x, y - 0.1, 0.7, 2.0, 0.22, 0.8, '#c48a5a'); }
  function benchX(S, x, y, flip) { S.box(x, y + 0.15, 0, 0.9, 0.25, 0.5, '#5a5f7a'); S.box(x, y + 1.6, 0, 0.9, 0.25, 0.5, '#5a5f7a'); S.box(x, y, 0.5, 1.0, 2.0, 0.2, '#c48a5a'); S.box(flip ? x + 0.88 : x - 0.1, y, 0.7, 0.22, 2.0, 0.8, '#c48a5a'); }
  function parasol(S, x, y, c) { S.box(x + 0.85, y + 0.85, 0, 0.2, 0.2, 2.8, '#e8e0ff', { lw: 1 }); S.box(x, y, 2.8, 1.9, 1.9, 0.3, c); S.box(x + 0.5, y + 0.5, 3.1, 0.9, 0.9, 0.25, '#fbf7ef'); }
  // Sol, bords du morceau de planète, allées et tuyaux : tout au fond.
  function ground() {
    var S = cs();
    S.box(0.8, 0.8, -5.2, XM - 1.6, 32.4, 1.6, '#155a55', B);
    S.box(0.3, 0.3, -3.6, XM - 0.6, 33.4, 2.0, '#1f7a70', B);
    S.box(0, 0, -1.6, XM, 34, 1.6, '#2b8f86', B);
    [[6, 33.5, -6.2, 3, 1.4], [30, 33.2, -6.6, 4, 1.6], [58, 33.4, -6.0, 3, 1.2], [78, 33.3, -6.3, 3.4, 1.4], [XM - 0.8, 12, -6.4, 1.4, 3], [XM - 0.7, 26, -5.8, 1.2, 2.4]].forEach(function (r) { S.box(r[0], r[1], r[2], r[3], r[4], 1.2, '#155a55', B); });
    for (var x = 0; x < XM; x += 2) for (var y = 0; y < 34; y += 2) S.box(x, y, 0, 2, 2, 0, '#000', FLAT((x + y) % 4 ? '#52c49c' : '#4cbb95'));
    // Allée principale, entrées des usines, place du coffre, terrasse du salon, terrasse du café.
    S.box(0, 16, 0, XM, 3.2, 0, '#000', FLAT('#e9dcb8')); S.box(0, 16, 0, XM, 0.25, 0, '#000', FLAT('#d4c49a')); S.box(0, 18.95, 0, XM, 0.25, 0, '#000', FLAT('#d4c49a'));
    [0, 24, 48].forEach(function (dx) { S.box(dx + 14.3, 14, 0, 5.2, 2.0, 0, '#000', FLAT('#e9dcb8')); });
    for (var px = 34; px < 58; px += 2) for (var py = 19.2; py < 34; py += 2) S.box(px, py, 0, 2, Math.min(2, 34 - py), 0, '#000', FLAT((px + Math.round(py)) % 4 ? '#d4ccf2' : '#c8bfec'));
    for (var dk = 2; dk < 17; dk += 1) S.box(dk, 20.6, 0, 1, 11.6, 0, '#000', FLAT(dk % 2 ? '#c48a5a' : '#b97f4f'));
    for (var tx = 59; tx < 71.5; tx += 1.5) for (var ty = 20.6; ty < 33.2; ty += 1.5) S.box(tx, ty, 0, 1.5, Math.min(1.5, 33.2 - ty), 0, '#000', FLAT((Math.round(tx / 1.5) + Math.round(ty / 1.5)) % 2 ? '#e3a982' : '#d99b72'));
    // Bassin du jardin.
    S.box(20.4, 23.4, 0, 11.2, 7.6, 0, '#000', FLAT('#a7adbf'));
    S.box(21.0, 24.0, 0, 10.0, 6.4, 0, '#000', FLAT('#4fb3e8'));
    S.box(22.0, 25.0, 0, 3.0, 2.0, 0, '#000', FLAT('#6cc4f0')); S.box(27.0, 27.2, 0, 2.4, 1.6, 0, '#000', FLAT('#6cc4f0'));
    // Parc : allée nord-sud, place de la fontaine, parvis du kiosque à musique, nappe de pique-nique.
    S.box(80.0, 1.2, 0, 2.4, 31.6, 0, '#000', FLAT('#e9dcb8'));
    for (var qx = 75.6; qx < 86.8; qx += 1.4) for (var qy = 11.8; qy < 23.2; qy += 1.4) S.box(qx, qy, 0, 1.4, 1.4, 0, '#000', FLAT((Math.round(qx / 1.4) + Math.round(qy / 1.4)) % 2 ? '#e3d6b0' : '#d9caa0'));
    S.box(75.6, 11.8, 0, 11.2, 0.22, 0, '#000', FLAT('#c9b68a')); S.box(75.6, 23.0, 0, 11.2, 0.22, 0, '#000', FLAT('#c9b68a'));
    S.box(76.4, 2.2, 0, 9.6, 9.6, 0, '#000', FLAT('#d4ccf2'));
    for (var nx = 0; nx < 4; nx++) for (var ny = 0; ny < 3; ny++) S.box(84.0 + nx * 0.9, 27.4 + ny * 0.9, 0, 0.9, 0.9, 0, '#000', FLAT((nx + ny) % 2 ? '#fbf7ef' : '#ff5d7a'));
    // Tuyaux enterrés : une rainure dans le sol et un filet lumineux à la couleur de l'usine (pâle si elle est éteinte).

    var segs = [
      [[20.55, 14.4, 0.45, 14.85], [20.55, 28.8, 20.95, 0.45]],
      [[44.55, 14.4, 0.45, 12.1]],
      [[68.55, 14.4, 0.45, 14.85], [48, 28.8, 21, 0.45]]
    ];
    segs.forEach(function (list, i) {
      var c = rgba(DESKS[i].owner.color, sims[i].online ? 0.7 : 0.25);
      list.forEach(function (s) {
        S.box(s[0] - 0.05, s[1] - 0.05, 0, s[2] + 0.1, s[3] + 0.1, 0, '#000', FLAT('rgba(26,18,51,.2)'));
        if (s[2] < s[3]) S.box(s[0] + s[2] / 2 - 0.08, s[1], 0, 0.16, s[3], 0, '#000', FLAT(c)); else S.box(s[0], s[1] + s[3] / 2 - 0.08, 0, s[2], 0.16, 0, '#000', FLAT(c));
      });
      // Regards en fonte aux coudes.
      PIPES[i].slice(1, -1).forEach(function (p) { S.box(p[0] - 0.55, p[1] - 0.55, 0, 1.1, 1.1, 0, '#000', FLAT('#7d84a3')); S.box(p[0] - 0.4, p[1] - 0.4, 0, 0.8, 0.8, 0, '#000', FLAT('#9aa1bd')); });
    });
    return VOX.render([S]);
  }
  function rgba(hex, a) { var h = hex.replace('#', ''); return 'rgba(' + [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(',') + ',' + a + ')'; }
  // Le parc, à droite des usines : kiosque à musique, fontaine, bancs, arbres, massifs, pique-nique.
  function park() {
    var S = cs();
    // Kiosque à musique : socle, marches, colonnes, garde-corps, toit à gradins rayé, mât.
    S.box(77.4, 2.6, 0, 7.6, 7.6, 0.9, '#e8e0ff', { right: '#bdb3e6' });
    S.box(80.2, 10.2, 0, 2.0, 0.6, 0.6, '#e8e0ff'); S.box(80.2, 10.8, 0, 2.0, 0.6, 0.3, '#e8e0ff');
    S.box(77.7, 2.9, 0.9, 7.0, 0.18, 0.6, '#fbf7ef'); S.box(77.7, 2.9, 0.9, 0.18, 7.0, 0.6, '#fbf7ef');
    S.box(84.52, 2.9, 0.9, 0.18, 7.0, 0.6, '#fbf7ef');
    S.box(77.7, 9.72, 0.9, 2.3, 0.18, 0.6, '#fbf7ef'); S.box(82.4, 9.72, 0.9, 2.3, 0.18, 0.6, '#fbf7ef');
    [[77.7, 2.9], [81.05, 2.9], [84.4, 2.9], [77.7, 6.25], [84.4, 6.25], [77.7, 9.6], [84.4, 9.6]].forEach(function (c) { S.box(c[0], c[1], 0.9, 0.3, 0.3, 3.4, '#fbf7ef', { lw: 1.4 }); });
    S.box(80.6, 5.6, 0.9, 0.9, 0.9, 0.9, '#3a3f5c'); S.box(80.4, 6.8, 0.9, 0.2, 0.2, 1.6, '#5a5f7a'); S.box(80.1, 6.6, 2.5, 0.8, 0.12, 0.6, '#fbf7ef');
    [[77.1, 2.3, 4.3, 8.2, 0.4, '#ff5d7a'], [77.9, 3.1, 4.7, 6.6, 0.5, '#fbf7ef'], [78.7, 3.9, 5.2, 5.0, 0.5, '#ff5d7a'], [79.5, 4.7, 5.7, 3.4, 0.5, '#fbf7ef'], [80.3, 5.5, 6.2, 1.8, 0.5, '#ff5d7a']]
      .forEach(function (r) { S.box(r[0], r[1], r[2], r[3], r[3], r[4], r[5]); });
    S.box(81.1, 6.3, 6.7, 0.2, 0.2, 1.4, '#5a5f7a'); S.box(81.3, 6.3, 7.5, 0.9, 0.08, 0.5, '#ffc23d', { lw: 1 });
    // Fontaine : bassin, eau, vasque, colonne.
    S.box(78.2, 14.6, 0, 6.0, 0.5, 0.8, '#c9d3ee'); S.box(78.2, 20.1, 0, 6.0, 0.5, 0.8, '#c9d3ee');
    S.box(78.2, 15.1, 0, 0.5, 5.0, 0.8, '#c9d3ee'); S.box(83.7, 15.1, 0, 0.5, 5.0, 0.8, '#c9d3ee');
    S.box(78.7, 15.1, 0, 5.0, 5.0, 0.5, '#4fb3e8', { line: false, top: '#6cc4f0' });
    S.box(80.8, 17.2, 0.5, 0.8, 0.8, 1.4, '#c9d3ee');
    S.box(80.0, 16.4, 1.9, 2.4, 2.4, 0.35, '#c9d3ee', { top: '#9fe6ff' });
    S.box(81.0, 17.4, 2.25, 0.4, 0.4, 0.8, '#c9d3ee'); S.box(80.6, 17.0, 3.05, 1.2, 1.2, 0.25, '#c9d3ee', { top: '#bff1ff' });
    // Bancs autour de la place, lampadaires.
    benchY(S, 78.8, 12.4); benchY(S, 81.8, 12.4);
    benchX(S, 76.2, 15.0); benchX(S, 76.2, 18.4);
    benchX(S, 85.4, 15.0, true); benchX(S, 85.4, 18.4, true);
    lamp(S, 79.3, 24.3); lamp(S, 82.8, 24.3); lamp(S, 79.3, 10.9); lamp(S, 82.8, 10.9);
    // Arbres, massifs, haie côté café.
    tree(S, 73.6, 2.2, 1.2); tree(S, 88.0, 2.6, 1.1, ['#2f8f73', '#3fa884', '#58c497']); tree(S, 73.4, 9.4, 1.0); tree(S, 88.2, 9.8, 1.25);
    tree(S, 74.0, 25.6, 1.1, ['#2f8f73', '#3fa884', '#58c497']); tree(S, 88.4, 22.6, 0.95); tree(S, 75.4, 31.2, 0.9); tree(S, 88.4, 29.4, 0.85);
    flowers(S, 76.2, 23.8, 3.2, 1.0, ['#ff8fc4', '#ffc23d', '#fbf7ef']); flowers(S, 83.2, 23.8, 3.2, 1.0, ['#5cc8ff', '#ff8fc4', '#ffc23d']);
    flowers(S, 73.8, 12.4, 1.2, 3.0, ['#ffc23d']); flowers(S, 87.6, 12.4, 1.2, 3.0, ['#ff8fc4']);
    S.box(72.4, 20.6, 0, 0.7, 12.6, 0.9, '#3f9a6a', { top: '#4fb47c' });
    // Pique-nique : panier, gobelets.
    S.box(85.2, 28.0, 0, 0.9, 0.6, 0.5, '#c48a5a'); S.box(85.35, 28.25, 0.5, 0.6, 0.1, 0.35, '#9b6a43');
    S.box(86.6, 27.8, 0, 0.3, 0.3, 0.35, '#5cc8ff'); S.box(86.9, 28.6, 0, 0.3, 0.3, 0.35, '#ffc23d');
    // Panneau à l'entrée du parc.
    S.box(73.4, 19.6, 0, 0.2, 0.2, 1.8, '#8a5a3b'); S.box(72.9, 19.55, 1.5, 1.2, 0.12, 0.7, '#c48a5a');
    VOX.critter(S, 80.5, 5.2, 0.9, 0.22, { col: '#7bdc6a', state: 'work' });
    return VOX.render([S]);
  }
  // ---------- Petits animaux en cubes, dans le style du plateau ----------
  // mini(u, dessin, calques) : dessine une scène à part, cadrée sur son contenu. Les calques (même repère) servent
  // aux images d'une animation (aile levée ou baissée, voyant allumé) : la page les alterne en CSS.
  function mini(u, build, layers) {
    var mk = function () { var T = new VOX.Scene(u, 0, 0); T.lk = Math.max(0.42, u / 24); return T; };
    var S = mk(); build(S);
    var L = (layers || []).map(function (l) { var T = mk(); l[1](T); return { T: T, cls: l[0] }; });
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    [S].concat(L.map(function (l) { return l.T; })).forEach(function (T) {
      T.base.concat(T.objs).forEach(function (b) {
        [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]].forEach(function (c) {
          var p = T.p(b.x + c[0] * b.w, b.y + c[1] * b.d, b.z + c[2] * b.h); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
        });
      });
    });
    var ox = 6 - x0, oy = 6 - y0;
    [S].concat(L.map(function (l) { return l.T; })).forEach(function (T) { T.ox = ox; T.oy = oy; });
    return {
      w: Math.ceil(x1 - x0 + 12), h: Math.ceil(y1 - y0 + 12), ox: ox, oy: oy, p: function (x, y, z) { return S.p(x, y, z); },
      html: '<div class="vxl">' + VOX.html(VOX.render([S])) + '</div>' + L.map(function (l) { return '<div class="vxl ' + l.cls + '">' + VOX.html(VOX.render([l.T])) + '</div>'; }).join('')
    };
  }
  // Un objet d'un mini-dessin posé sur le plateau : son point (0, 0, 0) tombe sur la case (x, y, z).
  function onWorld(m, x, y, z, cls, extra) { var p = P(x, y, z); return '<div class="vx ' + cls + '" style="left:' + (p[0] - m.ox).toFixed(0) + 'px;top:' + (p[1] - m.oy).toFixed(0) + 'px;width:' + m.w + 'px;height:' + m.h + 'px' + (extra || '') + '">' + m.html + '</div>'; }
  function pigeonM(flip) {
    var f = function (x, w) { return flip ? 0.7 - x - w : x; }, b = function (S, x, y, z, w, d, h, c, o) { S.box(f(x, w), y, z, w, d, h, c, o); };
    return mini(20, function (S) { b(S, 0, 0, 0.12, 0.7, 0.36, 0.34, '#a7adbf'); b(S, -0.26, 0.06, 0.3, 0.3, 0.24, 0.12, '#7d84a3'); b(S, 0.2, 0.1, 0, 0.08, 0.08, 0.12, '#ff8a5c', { line: false }); },
      [['fa', function (S) { b(S, 0.5, 0.03, 0.42, 0.3, 0.3, 0.3, '#8a93ad'); b(S, 0.8, 0.13, 0.54, 0.14, 0.1, 0.08, '#ff8a5c'); }],
       ['fb', function (S) { b(S, 0.68, 0.03, 0.08, 0.3, 0.3, 0.3, '#8a93ad'); b(S, 0.98, 0.13, 0.1, 0.14, 0.1, 0.08, '#ff8a5c'); }]]);
  }
  function duckM() {
    return mini(20, function (S) {
      S.box(0, 0, 0, 0.95, 0.56, 0.34, '#fbf7ef'); S.box(-0.18, 0.12, 0.22, 0.22, 0.32, 0.2, '#e8e0ff');
      S.box(0.62, 0.11, 0.34, 0.36, 0.36, 0.36, '#3f9a6a'); S.box(0.98, 0.2, 0.42, 0.2, 0.18, 0.1, '#ffb03d');
    });
  }
  // Ce qui bouge dans le parc et au-dessus : jets d'eau, notes de musique, pigeons, canards.
  function life() {
    var at = function (x, y, z) { var p = P(x, y, z); return 'left:' + p[0].toFixed(0) + 'px;top:' + p[1].toFixed(0) + 'px'; };
    var jet = '', pg = pigeonM(false), pgf = pigeonM(true), dk = duckM();
    [[-26, 0], [26, 0.35], [-14, 0.7], [14, 1.05], [-30, 0.5], [30, 0.85]].forEach(function (j) { jet += '<i style="--dx:' + j[0] + 'px;animation-delay:' + j[1] + 's"></i>'; });
    return '<div class="jet" style="' + at(81.2, 17.6, 3.3) + '"><b></b>' + jet + '</div>' +
      '<div class="ripple" style="' + at(81.2, 17.6, 0.5) + '"><i></i><i></i></div>' +
      '<div class="notes" style="' + at(81.2, 6.2, 3.2) + '"><i>♪</i><i>♫</i><i>♪</i><i>♬</i></div>' +
      onWorld(pg, 79.4, 22.8, 0, 'pigeon', ';--d:0s') + onWorld(pgf, 81.8, 20.85, 0, 'pigeon', ';--d:.9s') +
      onWorld(pg, 87.8, 17.1, 0, 'pigeon', ';--d:1.7s') + onWorld(pgf, 88.8, 18.4, 0, 'pigeon', ';--d:.4s') +
      onWorld(dk, 22.4, 25.2, 0, 'duck') + onWorld(dk, 25.2, 25.0, 0, 'duck d2');
  }
  // Décor derrière et entre les usines.
  function backDecor(i) {
    var S = cs();
    if (i === 0) { tree(S, 23.0, 3.0, 1.2); tree(S, 22.8, 9.5, 1.0, ['#2f8f73', '#3fa884', '#58c497']); }
    if (i === 1) { tree(S, 47.0, 2.6, 1.1); tree(S, 46.8, 8.8, 1.25, ['#2f8f73', '#3fa884', '#58c497']); }
    if (i === 2) { tree(S, 70.4, 2.0, 1.1); tree(S, 70.6, 8.4, 0.9); }
    return VOX.render([S]);
  }
  // Espaces communs, devant les usines.
  function commons() {
    var S = cs();
    // Lampadaires le long de l'allée.
    [4, 12, 28, 36, 52, 60, 66].forEach(function (x) { lamp(S, x, 15.3); });
    // Salon en terrasse : deux canapés face à face, table basse, parasol, guirlande.
    S.box(4.0, 21.4, 0, 0.6, 2.8, 1.8, '#249684'); S.box(12.5, 21.4, 0, 0.6, 2.8, 1.8, '#249684');
    S.box(4.6, 21.4, 0, 7.9, 0.8, 2.6, '#2bb3a0'); S.box(4.6, 22.2, 0, 7.9, 2.0, 1.2, '#38c4b0');
    ['#ffc23d', '#5cc8ff', '#ff8fc4'].forEach(function (c, i) { S.box(5.2 + i * 2.6, 22.4, 1.2, 1.5, 0.6, 0.9, c); });
    S.box(6.4, 25.2, 0, 4.2, 2.0, 0.9, '#c48a5a'); S.box(7.0, 25.6, 0.9, 0.4, 0.4, 0.45, '#fbf7ef'); S.box(9.0, 25.8, 0.9, 1.0, 0.8, 0.08, '#ff8fc4', { lw: 1 });
    S.box(4.0, 27.6, 0, 0.6, 2.8, 1.8, '#7a5be0'); S.box(12.5, 27.6, 0, 0.6, 2.8, 1.8, '#7a5be0');
    S.box(4.6, 27.6, 0, 7.9, 2.0, 1.2, '#a78bff'); S.box(4.6, 29.6, 0, 7.9, 0.8, 2.6, '#9b7bff');
    parasol(S, 14.2, 24.6, '#ff8a5c');
    flowers(S, 2.4, 31.0, 6, 1.0, ['#ff8fc4', '#ffc23d', '#fbf7ef']); flowers(S, 10.4, 31.0, 6, 1.0, ['#5cc8ff', '#ff8fc4', '#ffc23d']);
    // Jardin : bancs, fontaine, nénuphars, arbres.
    bench(S, 18.6, 25.2); bench(S, 32.2, 25.2);
    S.box(25.0, 26.2, 0, 1.4, 1.0, 0.3, '#a7adbf', { top: '#c9d3ee' });
    S.box(22.6, 28.6, 0, 0.9, 0.9, 0.06, '#57c26a', { line: false }); S.box(29.4, 24.6, 0, 0.8, 0.8, 0.06, '#57c26a', { line: false }); S.box(29.6, 24.75, 0.06, 0.3, 0.3, 0.12, '#ff8fc4', { line: false });
    tree(S, 18.4, 21.2, 1.15); tree(S, 32.4, 21.0, 1.0, ['#2f8f73', '#3fa884', '#58c497']); tree(S, 19.0, 32.0, 0.9); tree(S, 31.8, 31.8, 1.1);
    // Kiosque à café : comptoir, auvent rayé, machine, tabourets, menu ; tables en terrasse.
    S.box(59.4, 20.6, 0, 11.6, 1.6, 2.2, '#9b6a43'); S.box(59.2, 20.4, 2.2, 12.0, 2.0, 0.3, '#e8e0ff');
    for (var a = 0; a < 8; a++) S.box(59.2 + a * 1.5, 19.6, 4.4, 1.5, 2.2, 0.4, a % 2 ? '#fbf7ef' : '#ff5d7a');
    S.box(59.5, 19.8, 2.5, 0.3, 0.3, 1.9, '#5a5f7a'); S.box(70.6, 19.8, 2.5, 0.3, 0.3, 1.9, '#5a5f7a');
    S.box(60.4, 20.7, 2.5, 1.4, 1.0, 1.5, '#3a3f5c'); S.box(60.6, 21.7, 2.9, 0.5, 0.1, 0.4, '#ff5d7a', { line: false });
    S.box(62.8, 21.0, 2.5, 0.45, 0.45, 0.5, '#fbf7ef'); S.box(63.5, 21.0, 2.5, 0.45, 0.45, 0.5, '#ff8fc4'); S.box(66.6, 20.8, 2.5, 2.2, 1.2, 0.9, '#ffd27a');
    for (var st = 0; st < 4; st++) { S.box(60.5 + st * 2.7, 23.3, 0, 0.35, 0.35, 1.5, '#5a5f7a'); S.box(60.2 + st * 2.7, 23.0, 1.5, 0.95, 0.95, 0.3, '#ff5d7a'); }
    [[61.0, 26.6, '#5cc8ff'], [66.4, 26.8, '#ffc23d'], [62.6, 30.8, '#7bdc6a']].forEach(function (t) {
      S.box(t[0] + 0.45, t[1] + 0.45, 0, 0.3, 0.3, 1.3, '#5a5f7a'); S.box(t[0], t[1], 1.3, 1.2, 1.2, 0.2, '#fbf7ef');
      S.box(t[0] - 1.1, t[1] + 0.2, 0, 0.8, 0.8, 0.8, '#c48a5a'); S.box(t[0] + 1.5, t[1] + 0.2, 0, 0.8, 0.8, 0.8, '#c48a5a');
      parasol(S, t[0] - 0.35, t[1] - 0.35, t[2]);
    });
    tree(S, 70.2, 31.6, 1.0); tree(S, 56.6, 32.0, 0.9);
    // Massifs autour de la place.
    flowers(S, 34.4, 20.2, 5, 1.0, ['#ffc23d', '#ff8fc4']); flowers(S, 52.6, 20.2, 5, 1.0, ['#5cc8ff', '#fbf7ef']);
    tree(S, 35.0, 31.6, 1.0); tree(S, 55.0, 24.0, 0.9, ['#2f8f73', '#3fa884', '#58c497']);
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
  var lastCards = -1, sigs = {}, world = null, vp = null, camera = null;
  function mount(container, h) {
    hooks = h || {}; root = container;
    root.innerHTML = '<div data-qg style="position:absolute;inset:0"></div><div data-detail style="position:absolute;inset:0" hidden></div>';
    buildQG();
    showQG();
  }
  function hull(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var cross = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [];
    pts.forEach(function (p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    pts.slice().reverse().forEach(function (p) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function kitFor(i) { var d = DESKS[i]; return TEAM_GFX.make(U, P(d.dx, 0, 0)[0], P(d.dx, 0, 0)[1], d.owner.color, { night: !sims[i].online }); }
  function buildQG() {
    var box = root.querySelector('[data-qg]');
    var b0 = P(BEAM[0][0], BEAM[0][1], BEAM[0][2]), b1 = P(BEAM[1][0], BEAM[1][1], BEAM[1][2]);
    var vtag = P(44.7, 33.6, 0), dtag = P(48.6, 29.4, 12.2);
    box.innerHTML =
      '<div data-vp class="vp">' +
        '<div data-world class="world" style="width:' + W + 'px;height:' + H + 'px">' +
          '<div data-ground class="lyr" style="z-index:0"></div>' +
          DESKS.map(function (d, i) { return '<div data-back="' + i + '" class="lyr" style="z-index:' + (1 + i * 2) + '"></div><div data-fac="' + i + '" class="lyr" style="z-index:' + (2 + i * 2) + '"></div>'; }).join('') +
          '<div data-caps class="lyr" style="z-index:8"></div>' +
          '<div data-front class="lyr" style="z-index:9"></div>' +
          '<div data-park class="lyr" style="z-index:9"></div>' +
          '<div data-life class="lyr life" style="z-index:9"></div>' +
          '<svg width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;z-index:10;pointer-events:none" aria-hidden="true">' +
            '<line x1="' + b0[0] + '" y1="' + b0[1] + '" x2="' + b1[0] + '" y2="' + b1[1] + '" stroke="#07051a" stroke-width="9"/>' +
            '<line data-beam x1="' + b0[0] + '" y1="' + b0[1] + '" x2="' + b1[0] + '" y2="' + b1[1] + '" stroke="#6fdc8c" stroke-width="5" stroke-dasharray="6 6"/></svg>' +
          '<div data-ups class="lyr" style="z-index:11"></div>' +
          '<div class="ov tag big2" style="left:' + vtag[0] + 'px;top:' + vtag[1] + 'px;z-index:12">Coffre</div>' +
          '<div class="ov tag big2" data-drive hidden style="left:' + dtag[0] + 'px;top:' + dtag[1] + 'px;z-index:12;transform:none;background:#e8e4ff;color:#1a1233"></div>' +
          '<div class="ov tag big2" style="left:' + P(81.2, 33.6, 0)[0].toFixed(0) + 'px;top:' + P(81.2, 33.6, 0)[1].toFixed(0) + 'px;z-index:12">Parc</div>' +
          '<div data-qhits class="lyr" style="z-index:13"></div>' +
        '</div>' +
      '</div>' +
      '<header class="topbar env">' +
        '<div class="tb-l">' +
          '<button class="btn small" data-back-btn><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg>Planètes</button>' +
          '<div><div class="eyebrow">Planète partagée</div><h1 class="h-env">Shorts</h1></div></div>' +
        '<div class="presence-wrap"><button class="presence" data-pres aria-haspopup="true" aria-expanded="false"></button>' +
          '<div class="pop paper" data-pop hidden><div data-prof></div><div data-team></div></div></div>' +
      '</header>' +
      '<div data-login class="veil" hidden><div class="paper logincard"></div></div>' +
      '<details class="chunk qcard" data-exports hidden style="right:20px;bottom:20px;width:360px"><summary data-sum>Exports Drive</summary><div data-list></div></details>' +
      '<div class="chunk zoombar"><button class="btn small mini" data-zoom="-1" aria-label="Dézoomer">−</button><button class="btn small mini" data-fit>Vue d’ensemble</button><button class="btn small mini" data-zoom="1" aria-label="Zoomer">+</button></div>';
    var q = function (s) { return box.querySelector(s); };
    world = q('[data-world]'); vp = q('[data-vp]');
    camera = CAMERA.attach(vp, world, { w: W, h: H, min: 0.45, max: 1.6, area: function () { var S = window.STAGE || { w: 1440, h: 900 }; return [0, 70, S.w, S.h - 80]; } });
    q('[data-back-btn]').addEventListener('click', function () { if (hooks.back) hooks.back(); });
    var pres = q('[data-pres]'), pop = q('[data-pop]');
    pres.addEventListener('click', function (e) { e.stopPropagation(); setPop(pop.hidden); });
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function () { setPop(false); });
    q('[data-fit]').addEventListener('click', function () { camera.fit(true); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-zoom]'), function (b) { b.addEventListener('click', function () { camera.zoom(+b.getAttribute('data-zoom') > 0 ? 1.25 : 0.8); }); });
    DESKS.forEach(function (d, i) {
      var k = kitFor(i), hp = hull(k.exteriorPts().map(function (p) { return k.P(p[0], p[1], p[2]); }));
      var bx = [Math.min.apply(null, hp.map(function (p) { return p[0]; })), Math.min.apply(null, hp.map(function (p) { return p[1]; })), Math.max.apply(null, hp.map(function (p) { return p[0]; })), Math.max.apply(null, hp.map(function (p) { return p[1]; }))];
      var mk = k.exteriorMarks(), tl = k.P(mk.tag[0], mk.tag[1], mk.tag[2]);
      q('[data-qhits]').insertAdjacentHTML('beforeend',
        '<button class="hit qhit" data-enter="' + i + '" aria-label="Entrer dans l’usine de ' + esc(d.owner.name) + '" style="pointer-events:auto;left:' + Math.round(bx[0]) + 'px;top:' + Math.round(bx[1]) + 'px;width:' + Math.round(bx[2] - bx[0]) + 'px;height:' + Math.round(bx[3] - bx[1]) + 'px;clip-path:polygon(' + hp.map(function (p) { return (p[0] - bx[0]).toFixed(1) + 'px ' + (p[1] - bx[1]).toFixed(1) + 'px'; }).join(',') + ')"></button>' +
        '<button class="qtag" data-tag="' + i + '" style="left:' + Math.round(tl[0]) + 'px;top:' + Math.round(tl[1] - 40) + 'px"></button>');
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-enter],[data-tag]'), function (b) {
      b.addEventListener('click', function () { if (camera.dragged()) return; openDesk(+(b.getAttribute('data-enter') || b.getAttribute('data-tag'))); });
    });
    camera.fit(false);
    window.addEventListener('stage-resize', function () { if (camera) camera.fit(false); });
    sigs = {}; lastCards = -1;
    netUI();
  }

  function setPop(open) {
    var pop = root && root.querySelector('[data-pop]'), b = root && root.querySelector('[data-pres]');
    if (!pop) return false;
    var was = !pop.hidden; pop.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) lastCards = -1;
    return was;
  }
  function showQG() {
    screen = 'qg'; det = null;
    root.querySelector('[data-qg]').hidden = false;
    var dt = root.querySelector('[data-detail]'); dt.hidden = true; dt.innerHTML = '';
    lastCards = -1;
  }
  var bureau = -1; // usine ouverte
  function mienne() { for (var i = 0; i < sims.length; i++) if (sims[i].me && sims[i].real) return i; return -1; }
  function visible() { return !!root && !root.classList.contains('hidden'); }
  function openDesk(i) {
    setPop(false);
    screen = 'detail'; bureau = i;
    var el = root.querySelector('[data-detail]');
    el.hidden = false; root.querySelector('[data-qg]').hidden = true;
    el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
    det = OFFICE.detail(el, sims[i], { back: showQG, toast: function (m) { if (hooks.toast) hooks.toast(m); } });
    sims[i].dirty = true;
  }

  function lightOf(o) { return !o.online ? 'off' : o.afk ? 'afk' : 'on'; }
  function statusLine(o) {
    if (o.owner.name === 'Place libre') return 'Usine libre';
    if (!o.online) return 'Hors ligne depuis ' + o.since;
    var c = o.counts();
    return (o.afk ? 'Absent' : 'En ligne') + ' · ' + (o.running ? (c.work ? c.work + ' au travail' : 'production en marche') : 'production à l’arrêt') + (c.wait ? ' · ' + c.wait + ' à valider' : '');
  }
  function drawQG(t) {
    var box = root.querySelector('[data-qg]'), q = function (s) { return box.querySelector(s); };
    var gs = sims.map(function (o, i) { return o.online + DESKS[i].owner.color; }).join();
    if (gs !== sigs.ground) { sigs.ground = gs; q('[data-ground]').innerHTML = VOX.html(ground()); }
    sims.forEach(function (o, i) {
      var working = o.online && o.running && o.counts().work > 0;
      var s = [lightOf(o), DESKS[i].owner.color, working].join('|');
      if (s === sigs['f' + i]) return;
      sigs['f' + i] = s;
      var k = kitFor(i), d = DESKS[i];
      var glow = lightOf(o) === 'off' ? '' : (function () { var g = k.P.apply(null, k.exteriorMarks().glow), c = lightOf(o) === 'afk' ? '227,154,76' : '255,211,107'; return '<div class="glow" style="left:' + (g[0] - 230).toFixed(0) + 'px;top:' + (g[1] - 70).toFixed(0) + 'px;background:radial-gradient(closest-side,rgba(' + c + ',.32),rgba(' + c + ',0))"></div>'; })();
      var sm = k.P.apply(null, k.exteriorMarks().smoke);
      var smoke = working ? '<div class="smoke" style="left:' + sm[0].toFixed(0) + 'px;top:' + sm[1].toFixed(0) + 'px"><i></i><i></i><i></i></div>' : '';
      q('[data-fac="' + i + '"]').innerHTML = glow + VOX.html(k.exterior(lightOf(o))) + smoke;
      if (!sigs['b' + i]) { sigs['b' + i] = 1; q('[data-back="' + i + '"]').innerHTML = VOX.html(backDecor(i)); }
    });
    var fs = items.map(function (it) { return it.st; }).join() + sims.map(function (o) { return o.owner.color; }).join();
    if (fs !== sigs.front) { sigs.front = fs; q('[data-front]').innerHTML = VOX.html(commons()); }
    if (!sigs.park) { sigs.park = 1; q('[data-park]').innerHTML = VOX.html(park()); q('[data-life]').innerHTML = life(); }
    var caps = '', ups = '';
    items.forEach(function (it) {
      if (it.st === 'tube') { var w = along(PIPES[it.pipe], Math.min(1, (vt - it.t0) / 3.2)), p = P(w[0], w[1], 0); caps += '<div class="capsule sub" style="left:' + p[0].toFixed(0) + 'px;top:' + p[1].toFixed(0) + 'px;background:' + it.color + ';box-shadow:0 0 14px 4px ' + rgba(it.color, 0.55) + '"></div>'; }
      if (it.st === 'up') {
        var f = Math.min(1, (vt - it.t0) / 1.4), a = P(BEAM[0][0], BEAM[0][1], BEAM[0][2]), b = P(BEAM[1][0], BEAM[1][1], BEAM[1][2]);
        ups += '<div class="capsule" style="left:' + (a[0] + (b[0] - a[0]) * f).toFixed(0) + 'px;top:' + (a[1] + (b[1] - a[1]) * f).toFixed(0) + 'px;background:' + it.color + '"></div>';
      }
    });
    q('[data-caps]').innerHTML = caps; q('[data-ups]').innerHTML = ups;
    q('[data-beam]').classList.toggle('flow', items.some(function (it) { return it.st === 'up'; }));
    if (t - lastCards > 0.4 || lastCards < 0) { lastCards = t; cards(box); }
  }
  function jourNeufs() { var s = AGENTS.snap(); return (s && s.jour && s.jour.neufs) || 0; }
  function put(el, html) { if (el._h === html) return false; el._h = html; el.innerHTML = html; return true; }
  function takenColors(i) { return DESKS.filter(function (d, j) { return j !== i && !(isLive() && d.owner.name === 'Place libre'); }).map(function (d) { return d.owner.color.toLowerCase(); }); }
  function cards(box) {
    var q = function (s) { return box.querySelector(s); };
    // L'envoi vers le Drive n'existe pas encore (prévu en v1.4) : son compteur n'apparaît que dans la démonstration.
    q('[data-drive]').hidden = q('[data-exports]').hidden = isLive();
    var nDrive = items.filter(function (it) { return it.st === 'drive'; }).length;
    put(q('[data-drive]'), 'Drive · ' + nDrive + ' vidéo' + (nDrive > 1 ? 's' : ''));
    put(q('[data-sum]'), 'Exports Drive <span class="count-s">' + nDrive + '</span>');
    DESKS.forEach(function (d, i) {
      var o = sims[i], l = lightOf(o);
      put(q('[data-tag="' + i + '"]'), '<span class="sq" style="background:' + d.owner.color + '"></span><b>' + (o.me ? 'Mon usine' : 'Usine de ' + esc(d.owner.name)) + '</b>' +
        '<span class="pill ' + l + '">' + (l === 'on' ? 'En ligne' : l === 'afk' ? 'Absent' : 'Hors ligne') + '</span>' +
        (o.real && o.online && o.counts().work ? '<span class="tk">' + o.counts().work + ' au travail · ' + AGENTS.nb(jourNeufs()) + ' tokens</span>' : '') +
        (o.online ? '<span class="run ' + (o.running ? 'on' : '') + '" title="Production ' + (o.running ? 'en marche' : 'à l’arrêt') + '"></span>' : ''));
    });
    var ppl = people(), onl = ppl.filter(function (p) { return p.online; }).length;
    var stateTxt = net.state === 'live' || net.state === 'demo' ? onl + ' / ' + ppl.length + ' en ligne'
      : net.state === 'refused' || net.state === 'error' ? 'Non connecté' : net.state === 'starting' || net.state === 'joining' ? 'Connexion…' : 'Non connecté';
    put(q('[data-pres]'), '<span class="stack">' + ppl.map(function (p) {
        return '<span class="av sm' + (p.online ? '' : ' off') + (p.afk ? ' afk' : '') + '" style="background:' + (p.online ? p.color : '#2e2766') + '" title="' + esc(p.name) + '">' + esc(p.name.charAt(0).toUpperCase()) + '</span>';
      }).join('') + '</span><span>' + stateTxt + '</span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2"/></svg>');
    var mi = DESKS.map(function (d, i) { return sims[i].me ? i : -1; }).filter(function (i) { return i >= 0; })[0];
    if (window.PROFIL && mi !== undefined && put(q('[data-prof]'), PROFIL.html(DESKS[mi].owner.name, DESKS[mi].owner.color, takenColors(mi)))) PROFIL.wire(q('[data-prof]'));
    var t1 = put(q('[data-team]'), '<div class="pop-h">Équipe</div>' +
      DESKS.map(function (d, i) {
        var o = sims[i];
        if (isLive() && d.owner.name === 'Place libre') return '';
        return '<div class="prow"><span class="av sm' + (o.online ? '' : ' off') + '" style="background:' + (o.online ? d.owner.color : '#c9c3ea') + '">' + esc(d.owner.name.charAt(0).toUpperCase()) + '</span>' +
          '<button class="pname" data-focus="' + i + '" title="Afficher sur le plan"><b>' + esc(d.owner.name) + (o.me ? ' <span class="you">vous</span>' : '') + '</b><span data-st="' + i + '"></span></button>' +
          (o.me || isLive() ? '' : '<button class="linkbtn sm" data-sim="' + i + '">' + (o.online ? 'Simuler départ' : 'Simuler arrivée') + '</button>') +
          '<button class="btn small mini" data-go="' + i + '">Entrer</button></div>';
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
    Array.prototype.forEach.call(box.querySelectorAll('[data-sim]'), function (b) {
      b.addEventListener('click', function () { var o = sims[+b.getAttribute('data-sim')]; o.setOnline(!o.online); o.since = hhmm(); lastCards = -1; });
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-go]'), function (b) { b.addEventListener('click', function () { openDesk(+b.getAttribute('data-go')); }); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-signout]'), function (b) { b.addEventListener('click', function () { NET.signOut(); }); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-focus]'), function (b) {
      b.addEventListener('click', function () { setPop(false); var d = DESKS[+b.getAttribute('data-focus')], a = P(d.dx, 0, 15), c = P(d.dx + 22, 16, 0); camera.show([P(d.dx, 16, 0)[0], a[1], P(d.dx + 22, 0, 0)[0], c[1]], 1.2, true); });
    });
  }

  // ---------- Boucle commune ----------
  var last = null, wall = 0;
  function frame(ts) {
    var dt = last === null ? 0 : Math.min(0.1, (ts - last) / 1000); last = ts; wall += dt;
    sims.forEach(function (o) { o.tick(dt); }); vaultTick(dt);
    if (root && root.offsetParent !== null) {
      if (screen === 'qg') drawQG(wall); else if (det) det.draw(wall);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (window.NET) NET.on(applyNet);

  function people() {
    return DESKS.map(function (d, i) { return { name: d.owner.name, color: d.owner.color, online: sims[i].online, afk: sims[i].online && sims[i].afk, me: !!sims[i].me }; })
      .filter(function (p) { return !(isLive() && p.name === 'Place libre'); });
  }

  return {
    mount: mount,
    people: people,
    open: function (i) { openDesk(i); },
    // Mes agents réels (src/suivi.js) : sont-ils là, les regarde-t-on, mener à l'un d'eux.
    reel: function () { return mienne() >= 0; },
    dansUsine: function () { return visible() && screen === 'detail'; },
    voit: function (aid) { return visible() && screen === 'detail' && bureau === mienne() && !!det && det.voit(aid); },
    agent: function (aid) { var i = mienne(); if (i < 0 || !root) return; if (screen !== 'detail' || bureau !== i) openDesk(i); det.agent(aid); },
    escape: function () { if (setPop(false)) return true; if (screen === 'detail') { if (det && det.escape()) return true; showQG(); return true; } return false; },
    counts: function () {
      var c = { work: 0, wait: 0, err: 0 };
      sims.forEach(function (o) { var k = o.counts(); c.work += k.work; if (o.me) { c.wait = k.wait; c.err = k.err; } });
      return c;
    }
  };
})();
