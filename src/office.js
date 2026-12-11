// Planètes : un bureau Shorts vivant. Chaque membre de l'équipe a le sien, avec 5 agents simulés.
// OFFICE.create() fabrique la simulation d'un bureau, OFFICE.view() la dessine à n'importe quelle échelle,
// OFFICE.detail() monte la vue détaillée (en-tête, pièce en grand, panneau).
var OFFICE = (function () {
  var G = TEAM_GFX;
  var SPEED = 2.6; // cases par seconde

  // ---------- Plan de circulation (le même dans chaque bureau) ----------
  var N = {
    A: [2.75, 13.6], CE: [4.7, 13.6], C: [7.0, 13.6], D: [8.3, 13.6], E: [13.3, 13.6], F: [14.3, 13.6], CP: [16.7, 13.6], TB: [19.0, 13.6],
    ED: [4.7, 11.75], PB: [16.7, 11.75],
    K: [8.3, 9.8], L: [13.3, 9.8], M4: [10.4, 9.8], M1: [7.5, 7.5], M2: [13.3, 7.5],
    G: [7.5, 5.0], C1M: [10.4, 5.0], M3: [10.4, 5.55], H: [13.3, 5.0], SP: [15.2, 5.0], I: [17.5, 5.0], SND: [17.5, 4.0],
    WP: [5.6, 6.0], C1L: [4.0, 5.0], W1: [7.5, 1.4], WR: [4.5, 1.4], CF: [2.4, 8.0]
  };
  var EDGES = [['A', 'CE'], ['CE', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'CP'], ['CP', 'TB'], ['CE', 'ED'], ['CP', 'PB'],
    ['D', 'K'], ['K', 'M4'], ['M4', 'L'], ['L', 'E'], ['K', 'M1'], ['M1', 'G'], ['M1', 'CF'], ['G', 'C1M'], ['C1M', 'M3'],
    ['C1M', 'H'], ['H', 'M2'], ['M2', 'L'], ['H', 'SP'], ['SP', 'I'], ['I', 'SND'], ['G', 'WP'], ['WP', 'C1L'], ['C1L', 'CF'],
    ['G', 'W1'], ['W1', 'WR']];
  var FACE = { WR: 'y', SND: 'y', ED: '-y', PB: '-y', M1: 'x', M2: '-x', M3: 'y', M4: '-y', CF: '-x', A: 'y', WP: '-y', SP: '-y', C: '-y', F: '-y', C1L: '-x', TB: 'x' };
  var ADJ = {};
  EDGES.forEach(function (e) { (ADJ[e[0]] = ADJ[e[0]] || []).push(e[1]); (ADJ[e[1]] = ADJ[e[1]] || []).push(e[0]); });
  function len(a, b) { var p = N[a], q = N[b]; return Math.hypot(p[0] - q[0], p[1] - q[1]); }
  function route(a, b) {
    if (a === b) return [a];
    var dist = {}, prev = {}, Q = Object.keys(N);
    Q.forEach(function (n) { dist[n] = Infinity; }); dist[a] = 0;
    while (Q.length) {
      Q.sort(function (p, q) { return dist[p] - dist[q]; });
      var u = Q.shift(); if (u === b || dist[u] === Infinity) break;
      (ADJ[u] || []).forEach(function (v) { var d = dist[u] + len(u, v); if (d < dist[v]) { dist[v] = d; prev[v] = u; } });
    }
    var p = [b]; while (p[0] !== a) { if (!prev[p[0]]) return [a]; p.unshift(prev[p[0]]); }
    return p;
  }

  // ---------- L'équipe (la même dans chaque bureau) ----------
  var MEMBERS = [
    { id: 'ecrivain', name: 'Plume', role: 'Écrivain', home: 'WR', pick: 'WP', items: 'Béret, écharpe et plume. Écrit au pupitre dès qu’une idée arrive.' },
    { id: 'son', name: 'Écho', role: 'Ingé son', home: 'SND', pick: 'SP', items: 'Casque, enregistreur à la hanche et perche. Fait la voix et l’alignement.' },
    { id: 'monteur', name: 'Raccord', role: 'Monteur', home: 'ED', pick: 'C', items: 'Casquette à l’envers et clap. Monte la vidéo sur son poste à deux écrans.' },
    { id: 'publieur', name: 'Buzz', role: 'Publieur', home: 'PB', pick: 'F', items: 'Casquette verte, cravate et téléphone. Prépare le kit de publication sur son PC.' },
    { id: 'biblio', name: 'Navette', role: 'Bibliothécaire', home: 'A', items: 'Nœud papillon, lunettes et chariot. Apporte les dossiers à la bonne personne et glisse les vidéos finies dans le tube du coffre.' }
  ];
  var STAGE = { script: 'Écriture du script', review1: 'Script à valider', voix: 'Voix et alignement', montage: 'Montage', review2: 'Aperçu à valider', publication: 'Kit de publication', route: 'En route', coffre: 'Envoyée au coffre vidéo',
    valide: 'Script validé · attend Écho', 'att-raccord': 'Voix prête · attend Raccord', 'att-buzz': 'Vidéo finale · attend Buzz' };
  // Mode réel : chaque agent du superviseur (agents/supervisor.js) anime un personnage du bureau.
  var REAL_IDS = ['plume', 'echo', 'raccord', 'buzz'];
  var MEMBER_OF = { plume: 'ecrivain', echo: 'son', raccord: 'monteur', buzz: 'publieur' };
  var AGENT_OF = { ecrivain: 'plume', son: 'echo', monteur: 'raccord', publieur: 'buzz' };
  var PREV_AGENT = { echo: 'plume', raccord: 'echo', buzz: 'raccord' };
  // Où se trouve un dossier à chaque étape : Navette le transporte d'un poste à l'autre.
  var STN = { script: 'WP', review1: 'A', valide: 'SP', voix: 'SP', 'att-raccord': 'C', montage: 'C', review2: 'A', 'att-buzz': 'F', publication: 'F', coffre: 'TB' };
  var HOLDER = { script: 'ecrivain', voix: 'son', montage: 'monteur', publication: 'publieur' };
  var DROP = { script: 'Dossier rendu à Plume', valide: 'Script validé déposé chez Écho', voix: 'Script remis à Écho', 'att-raccord': 'Voix déposée chez Raccord',
    montage: 'Dossier remis à Raccord', 'att-buzz': 'Vidéo finale déposée chez Buzz', publication: 'Vidéo finale remise à Buzz' };
  var ROLE_DESC = {
    echo: 'Démarre seul dès qu’un script est validé : narration, voix Gemini EN et FR, alignement et contrôle de la voix.',
    raccord: 'Démarre seul quand Écho livre la voix : composition Remotion, images de contrôle, aperçus EN et FR, puis rendu final après votre validation 2.',
    buzz: 'Démarre seul après le rendu final : titres, descriptions, hashtags et commentaire épinglé, en EN et en FR.'
  };
  var DUR = { script: 9, voix: 8, montage: 9, publication: 7, reprise: 5 };
  var TASK = { script: 'Écrit le script', voix: 'Enregistre la voix', montage: 'Monte la vidéo', publication: 'Prépare le kit de publication', reprise: 'Reprend selon les remarques' };

  function nowHHMM() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  // ---------- Simulation d'un bureau ----------
  // cfg : { key, owner: { name, color }, me, online, archived, ideas: [...], scriptedError, seed(o, api), on: { event(o, kind, prod) } }
  function create(cfg) {
    var o = {
      key: cfg.key, owner: cfg.owner, me: !!cfg.me, partition: !!cfg.partition, online: !!cfg.online, team: {}, prods: [], shelf: [], logs: [],
      archived: cfg.archived || 0, simT: 0, timers: [], ideaIdx: 0, seq: 0, errDone: !cfg.scriptedError,
      nextIdeaAt: 25 + Math.random() * 25, dirty: true, ideas: cfg.ideas || ['Nouveau sujet']
    };
    var team = o.team;
    function after(sec, fn) { var t = { at: o.simT + sec, fn: fn, dead: false }; o.timers.push(t); return t; }
    function log(who, msg, prod) { o.logs.push({ t: nowHHMM(), who: who, msg: msg, prod: prod ? prod.id : null }); if (o.logs.length > 200) o.logs.shift(); o.dirty = true; }
    function tell(kind, prod) { if (cfg.on && cfg.on.event) cfg.on.event(o, kind, prod); }
    function makeProd(title, stage) { var p = { id: o.key + '-' + (++o.seq), title: title, color: o.owner.color, owner: o.owner.name, stage: stage }; o.prods.push(p); return p; }

    MEMBERS.forEach(function (d) {
      var p = N[d.home];
      team[d.id] = { def: d, id: d.id, x: p[0], y: p[1], node: d.home, face: FACE[d.home] || 'y', path: [], onArrive: null, state: 'idle', activity: 'Arrive au bureau',
        tasks: [], jobs: [], hold: null, load: [], idea: false, busy: false, seat: null, wait: null, blocked: null, sig: '', walkT: 0, stepOn: false };
    });

    function place(m, node) { var p = N[node]; m.x = p[0]; m.y = p[1]; m.node = node; m.face = FACE[node] || m.face; }
    function goTo(m, node, cb) {
      if (m.seat && m.seat !== node) m.seat = null;
      var p = route(m.node, node);
      m.path = p.slice(1); m.onArrive = cb || null;
      if (!m.path.length) { m.face = FACE[node] || m.face; if (cb) after(0, cb); }
    }
    function moveAll(dt) {
      Object.keys(team).forEach(function (id) {
        var m = team[id];
        if (!m.path.length) { m.stepOn = false; return; }
        var t = N[m.path[0]], dx = t[0] - m.x, dy = t[1] - m.y, d = Math.hypot(dx, dy), step = SPEED * (id === 'biblio' ? 1.35 : 1) * dt;
        m.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'x' : '-x') : (dy > 0 ? 'y' : '-y');
        m.walkT += dt; m.stepOn = Math.floor(m.walkT / 0.18) % 2 === 1;
        if (d <= step) {
          m.x = t[0]; m.y = t[1]; m.node = m.path.shift();
          if (!m.path.length) { m.face = FACE[m.node] || m.face; m.stepOn = false; var cb = m.onArrive; m.onArrive = null; if (cb) cb(); }
        } else { m.x += dx / d * step; m.y += dy / d * step; }
      });
    }

    // ----- Comportements -----
    function wake(m) { if (m.wait && !m.blocked && !m.hold) { m.wait.dead = true; m.wait = null; m.busy = false; } }
    function think() {
      Object.keys(team).forEach(function (id) {
        var m = team[id];
        if (m.busy || m.path.length) return;
        if (id === 'biblio') return thinkLibrarian(m);
        if (o.real && AGENT_OF[id] && o.realWork[AGENT_OF[id]]) return thinkRealWorker(m);
        if (m.tasks.length) return startTask(m);
        wander(m);
      });
    }
    // Agent piloté par Claude Code : il file à son poste et y reste tant que sa session travaille.
    function thinkRealWorker(m) {
      if (m.node !== m.def.home) {
        m.busy = true; m.seat = null; m.activity = 'Va à son pupitre'; o.dirty = true;
        goTo(m, m.def.home, function () { m.busy = false; m.state = 'work'; o.dirty = true; });
        return;
      }
      if (m.state !== 'work') { m.state = 'work'; o.dirty = true; }
    }
    function taken(s) { return Object.keys(team).some(function (k) { return team[k].seat === s; }); }
    function wander(m) {
      m.busy = true;
      var seats = ['M1', 'M2', 'M3', 'M4'].filter(function (s) { return !taken(s); });
      var r = Math.random(), target, label;
      if (r < 0.55 && seats.length) { target = seats[Math.floor(Math.random() * seats.length)]; label = 'Échange avec l’équipe à la table commune'; }
      else if (r < 0.8 && !taken('CF')) { target = 'CF'; label = 'Pause café'; }
      else { target = m.def.home; label = 'Range son poste'; }
      m.seat = target !== m.def.home ? target : null;
      m.activity = 'Se déplace'; o.dirty = true;
      goTo(m, target, function () {
        m.activity = label; o.dirty = true;
        m.wait = after(5 + Math.random() * 5, function () { m.wait = null; m.busy = false; });
      });
    }
    function startTask(m) {
      m.busy = true;
      var t = m.tasks.shift();
      m.activity = 'Va à son poste'; o.dirty = true;
      goTo(m, m.def.home, function () {
        m.state = 'work'; m.activity = TASK[t.kind] + ' · ' + t.prod.title; o.dirty = true;
        log(m.def.name, TASK[t.kind], t.prod);
        after(DUR[t.kind] || 6, function () { finishTask(m, t); });
      });
    }
    function handOff(m, prod, to, onDrop) {
      m.state = 'idle'; m.hold = prod.color; m.activity = 'Attend Navette avec le dossier'; o.dirty = true;
      team.biblio.jobs.push({ from: m.def.pick, to: to, prod: prod, onPick: function () { m.hold = null; m.busy = false; o.dirty = true; }, onDrop: onDrop });
    }
    // Dans les bureaux des collègues, la simulation joue aussi leur validation après quelques secondes.
    function autoValidate(p) { if (!cfg.autoValidate || o.me) return; var s = p.stage; after(10 + Math.random() * 8, function () { if (p.stage === s && o.shelf.indexOf(p) >= 0) o.validate(p); }); }
    function toShelf(p, stage, who, what) { p.stage = stage; o.shelf.push(p); log(who, what, p); tell('review', p); autoValidate(p); }
    function finishTask(m, t) {
      var p = t.prod;
      if (m.id === 'ecrivain') {
        log('Plume', 'Script terminé', p);
        handOff(m, p, 'A', function () { toShelf(p, 'review1', 'Navette', 'Script posé sur l’étagère des reviews'); });
      } else if (m.id === 'son') {
        log('Écho', 'Voix EN et FR prêtes, alignement fait', p);
        handOff(m, p, 'C', function () { p.stage = 'montage'; team.monteur.tasks.push({ kind: 'montage', prod: p }); wake(team.monteur); log('Navette', 'Dossier remis au monteur', p); });
      } else if (m.id === 'monteur') {
        if (!o.errDone && t.kind === 'montage') {
          o.errDone = true;
          m.state = 'err'; m.activity = 'Bloqué : medias/teaser.mp4 introuvable';
          m.blocked = { prod: p };
          log('Raccord', 'Erreur : medias/teaser.mp4 introuvable', p);
          tell('error', p);
          return;
        }
        log('Raccord', 'Aperçu rendu', p);
        handOff(m, p, 'A', function () { toShelf(p, 'review2', 'Navette', 'Aperçu posé sur l’étagère des reviews'); });
      } else if (m.id === 'publieur') {
        log('Buzz', 'Kit de publication prêt', p);
        handOff(m, p, 'TB', function () { p.stage = 'coffre'; o.archived++; log('Navette', 'Vidéo glissée dans le tube du coffre', p); tell('ship', p); });
      }
    }
    function thinkLibrarian(m) {
      if (m.jobs.length) {
        m.busy = true;
        var j = m.jobs.shift();
        m.activity = 'Va chercher « ' + j.prod.title + ' »'; o.dirty = true;
        goTo(m, j.from, function () {
          after(0.5, function () {
            m.load.push(j.prod.color);
            if (j.fromShelf) o.shelf = o.shelf.filter(function (q) { return q !== j.prod; });
            j.onPick();
            m.activity = 'Apporte « ' + j.prod.title + ' »'; o.dirty = true;
            goTo(m, j.to, function () {
              after(0.5, function () {
                var i = m.load.indexOf(j.prod.color); if (i >= 0) m.load.splice(i, 1);
                j.onDrop(); m.busy = false; o.dirty = true;
              });
            });
          });
        });
      } else if (m.node !== 'A') {
        m.busy = true; m.activity = 'Retourne à l’étagère';
        goTo(m, 'A', function () { m.busy = false; m.activity = 'Attend à l’étagère des reviews'; o.dirty = true; });
      } else { m.activity = 'Attend à l’étagère des reviews'; }
    }

    // ----- Actions (depuis l'interface) -----
    o.newIdea = function () {
      var w = team.ecrivain, title = o.ideas[o.ideaIdx % o.ideas.length]; o.ideaIdx++;
      var p = makeProd(title, 'script');
      w.idea = true; o.dirty = true;
      after(1.8, function () { w.idea = false; });
      w.tasks.push({ kind: 'script', prod: p });
      log('Plume', 'Nouvelle idée : ' + title, p);
      wake(w);
    };
    o.validate = function (p) {
      var to = p.stage === 'review1' ? ['SP', team.son, 'voix', 'Script validé', 'Script remis à l’ingé son'] : ['F', team.publieur, 'publication', 'Aperçu validé', 'Aperçu remis au publieur'];
      p.stage = 'route'; log(o.owner.name, to[3], p);
      team.biblio.jobs.push({ from: 'A', to: to[0], prod: p, fromShelf: true, onPick: function () { }, onDrop: function () { p.stage = to[2]; to[1].tasks.push({ kind: to[2], prod: p }); wake(to[1]); log('Navette', to[4], p); } });
      o.dirty = true;
    };
    o.correct = function (p) {
      var back = p.stage === 'review1' ? ['WP', team.ecrivain, 'script'] : ['C', team.monteur, 'montage'];
      log(o.owner.name, 'Correction demandée', p); p.stage = 'route';
      team.biblio.jobs.push({ from: 'A', to: back[0], prod: p, fromShelf: true, onPick: function () { }, onDrop: function () { p.stage = back[2]; back[1].tasks.push({ kind: 'reprise', prod: p }); wake(back[1]); log('Navette', 'Dossier rendu pour correction', p); } });
      o.dirty = true;
    };
    o.relaunch = function () {
      var m = team.monteur; if (!m.blocked) return;
      var p = m.blocked.prod; m.blocked = null;
      m.state = 'work'; m.activity = 'Relance le rendu · ' + p.title; o.dirty = true;
      log('Raccord', 'Relance après ajout du média', p);
      after(4, function () { finishTask(m, { kind: 'montage', prod: p }); });
    };
    // Hors ligne : le bureau s'éteint et tout se fige ; à la connexion, tout reprend là où ça s'était arrêté.
    o.setOnline = function (v) {
      if (o.online === v) return;
      o.online = v; o.dirty = true;
      log(o.owner.name, v ? 'Connecté · le bureau s’allume' : 'Déconnecté · le bureau s’éteint');
    };
    o.tick = function (dt) {
      if (!o.online) return;
      o.simT += dt;
      var due = o.timers.filter(function (x) { return !x.dead && x.at <= o.simT; });
      o.timers = o.timers.filter(function (x) { return !x.dead && x.at > o.simT; });
      due.forEach(function (x) { x.fn(); });
      moveAll(dt);
      think();
      if (!o.real && o.simT > o.nextIdeaAt) { o.nextIdeaAt = o.simT + 40 + Math.random() * 20; if (o.prods.filter(function (p) { return p.stage !== 'coffre'; }).length < 4) o.newIdea(); }
    };
    o.reviews = function () { return o.shelf.filter(function (p) { return p.stage === 'review1' || p.stage === 'review2'; }); };
    o.counts = function () {
      var c = { work: 0, wait: o.reviews().length, err: 0 };
      Object.keys(team).forEach(function (k) { if (team[k].state === 'work') c.work++; if (team[k].state === 'err') c.err++; });
      if (!o.online) c.work = 0;
      return c;
    };

    // ----- Mode réel : Plume, Écho, Raccord et Buzz sont de vraies sessions Claude Code (agents/supervisor.js) -----
    // Le bureau perd ses données de démonstration. Navette transporte chaque dossier quand il change d'étape.
    o.real = false; o.realWork = {}; o.realSeen = {}; o.ag = null; o.agSnap = null;
    o.goReal = function () {
      if (o.real) return;
      o.real = true; o.prods = []; o.shelf = []; o.logs = []; o.timers = []; o.errDone = true; o.archived = 0; o.realWork = {}; o.realSeen = {};
      Object.keys(team).forEach(function (id) {
        var m = team[id];
        m.tasks = []; m.jobs = []; m.hold = null; m.load = []; m.blocked = null; m.busy = false; m.wait = null;
        m.state = 'idle'; m.idea = false; m.path = []; m.onArrive = null; m.seat = null; m.activity = 'Disponible';
      });
      o.dirty = true;
    };
    function prodById(id) { return o.prods.filter(function (p) { return p.id === id; })[0]; }
    // Un personnage suit l'état de son agent : journal, activité, travail ou blocage.
    function syncWorker(aid, a) {
      var w = team[MEMBER_OF[aid]], name = w.def.name;
      o.realSeen[aid] = o.realSeen[aid] || 0;
      (a.journal || []).forEach(function (l) {
        if (l.n <= o.realSeen[aid]) return;
        o.realSeen[aid] = l.n;
        o.logs.push({ t: l.t, who: name, msg: l.texte, kind: l.genre, prod: null });
        if (o.logs.length > 200) o.logs.shift();
      });
      var last = (a.journal || []).filter(function (l) { return l.genre !== 'humain'; }).slice(-1)[0];
      o.realWork[aid] = a.statut === 'travail';
      if (o.realWork[aid]) { w.activity = last ? last.texte : 'Se met au travail'; if (w.state !== 'work' && w.node === w.def.home && !w.path.length) w.state = 'work'; }
      else { if (w.state === 'work') { w.state = 'idle'; w.busy = false; } if (!w.hold) w.activity = AGENTS.label(a.statut); }
      if (a.statut === 'erreur' || a.statut === 'bloque') w.state = 'err'; else if (w.state === 'err') w.state = 'idle';
    }
    // Étape d'un dossier vue depuis un agent : en cours chez lui, en file devant lui, ou déjà transmis (null).
    function realStage(aid, a, t, current) {
      if (!current) return { echo: 'valide', raccord: 'att-raccord', buzz: 'att-buzz' }[aid] || null;
      if (t.etat === 'valide') return t.transmis ? null : { plume: 'valide', echo: 'att-raccord', raccord: 'att-buzz', buzz: 'coffre' }[aid];
      if (aid === 'plume') return a.statut === 'attente' ? 'review1' : 'script';
      if (aid === 'echo') return 'voix';
      if (aid === 'raccord') return a.statut === 'attente' ? 'review2' : 'montage';
      return 'publication';
    }
    // Chaque dossier prend l'étape de l'agent le plus avancé qui le tient ; un dossier transmis
    // que plus personne ne tient a fini la chaîne. Un changement d'étape fait marcher Navette.
    function syncProds(ags) {
      var found = {};
      REAL_IDS.forEach(function (aid) {
        var a = ags[aid]; if (!a) return;
        var add = function (t, current) {
          if (!t || !t.id) return;
          var st = realStage(aid, a, t, current), f = found[t.id] || (found[t.id] = { t: t, st: null });
          if (st) { f.st = st; f.t = t; }
        };
        add(a.tache, true);
        (a.file || []).forEach(function (t) { add(t, false); });
      });
      Object.keys(found).forEach(function (tid) {
        var f = found[tid], st = f.st || 'coffre', t = f.t, p = prodById('real-' + tid);
        if (!p) { p = makeProd(t.titre || t.sujet, st); p.id = 'real-' + tid; p.real = true; }
        p.title = t.titre || t.sujet || p.title; p.dossier = t.dossier || p.dossier || '';
        if (st === 'review1' || st === 'review2') { p.validAgent = st === 'review1' ? 'plume' : 'raccord'; p.valid = (ags[p.validAgent] && ags[p.validAgent].validation) || null; }
        else { p.validAgent = null; p.valid = null; }
        if (p.rs === undefined) {
          p.rs = st; p.stage = st;
          if (st === 'review1' || st === 'review2') o.shelf.push(p);
          if (st === 'coffre') o.archived++;
        } else if (p.rs !== st) { var from = p.rs; p.rs = st; travel(p, from, st); }
      });
    }
    function travel(p, from, to) {
      var a = STN[from] || 'A', b = STN[to] || 'A', fromShelf = from === 'review1' || from === 'review2';
      var arrive = function () {
        p.stage = to;
        if (to === 'review1' || to === 'review2') toShelf(p, to, 'Navette', to === 'review1' ? 'Script posé sur l’étagère des validations' : 'Aperçu posé sur l’étagère des validations');
        else if (to === 'coffre') { o.archived++; log('Navette', 'Vidéo glissée dans le tube du coffre', p); tell('ship', p); }
        else if (DROP[to]) log('Navette', DROP[to], p);
        o.dirty = true;
      };
      if (a === b) { if (fromShelf) o.shelf = o.shelf.filter(function (q) { return q !== p; }); arrive(); return; }
      var job = { from: a, to: b, prod: p, fromShelf: fromShelf, onPick: function () { }, onDrop: arrive };
      // Le poste qui vient de finir garde le dossier en main jusqu'au passage de Navette.
      var m = HOLDER[from] && team[HOLDER[from]];
      if (m && !o.realWork[AGENT_OF[m.id]] && !m.busy && !m.path.length && !m.hold) {
        m.busy = true; m.state = 'idle'; m.hold = p.color; m.activity = 'Attend Navette avec le dossier';
        job.onPick = function () { m.hold = null; m.busy = false; o.dirty = true; };
      }
      p.stage = 'route';
      team.biblio.jobs.push(job);
      o.dirty = true;
    }
    o.syncReal = function (snap) {
      if (!o.real || !snap || !snap.agents) return;
      o.agSnap = snap; o.ag = snap.agents.plume || null;
      REAL_IDS.forEach(function (aid) { if (snap.agents[aid]) syncWorker(aid, snap.agents[aid]); });
      syncProds(snap.agents);
      o.dirty = true;
    };

    // Point de départ propre à chaque bureau.
    if (cfg.seed) cfg.seed(o, {
      shelf: function (title, stage) { var p = makeProd(title, stage); o.shelf.push(p); autoValidate(p); return p; },
      task: function (id, kind, title) { var p = makeProd(title, kind); team[id].tasks.push({ kind: kind, prod: p }); return p; },
      sit: function (id, seat, sec, label) { var m = team[id]; place(m, seat); m.seat = seat; m.busy = true; m.activity = label; m.wait = after(sec, function () { m.wait = null; m.busy = false; }); },
      idea: function (sec) { after(sec, function () { o.newIdea(); }); },
      log: log
    });
    return o;
  }

  // ---------- Dessin d'un bureau ----------
  function faces(list) { return list.map(function (f) { return '<div style="' + f.style + '"></div>'; }).join(''); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function zi(key) { return Math.round(key * 10) + 2; }
  function screenBox(k, pts) { var b = [Infinity, Infinity, -Infinity, -Infinity]; pts.forEach(function (q) { var p = k.P(q[0], q[1], q[2]); b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return b.map(Math.round); }
  var SHELF_PTS = [[0, 12, 0], [1.4, 12, 0], [0, 15.6, 0], [1.4, 15.6, 0], [0, 12, 4.4], [1.4, 15.6, 4.4], [0, 15.6, 4.4], [1.4, 12, 4.4]];

  // Dessine le bureau de la simulation `o` dans `box`. mk(night) fournit le jeu de dessin (TEAM_GFX.make),
  // de jour ou de nuit : la pièce est redessinée quand le bureau s'allume ou s'éteint.
  // opt : { big, onMember(id), onShelf() }
  function view(box, o, mk, opt) {
    opt = opt || {};
    var big = !!opt.big, sel = null, k, SC, LOX, LOY, lastShelf, built = null, q, mem, over, hits, els, sigs;
    function build() {
    built = o.online; lastShelf = null; sigs = {};
    k = mk(!o.online); SC = k.SC; LOX = 130 * SC; LOY = 215 * SC;
    var r = k.room(o.shelf.map(function (p) { return p.color; }), o.archived);
    var sb = screenBox(k, SHELF_PTS);
    var cost = big ? '<div class="dec" data-cost style="' + k.decals.cost + ';width:162px;height:99px;padding:7px 10px;font-size:11.5px;font-weight:700;line-height:1.4;color:#e8e4ff"></div>'
      : '<div class="dec" style="' + k.decals.cost + ';width:162px;height:99px;padding:12px 12px"><div style="height:9px;width:110px;background:#5cc8ff;margin-bottom:12px"></div><div style="height:7px;width:130px;background:#3a3470;margin-bottom:10px"></div><div style="height:7px;width:90px;background:#3a3470;margin-bottom:10px"></div><div style="height:7px;width:60px;background:#6fdc8c"></div></div>';

    box.innerHTML =
      '<div style="position:absolute;inset:0;z-index:0;pointer-events:none">' + faces(r.base) +
        '<div class="dec pix" style="' + k.decals.cork + ';width:174px;padding:5px 8px;font-size:14px;color:#3b2410">SUJETS</div>' + cost +
        '<div class="dec pix" style="' + k.decals.neon + ';width:93px;text-align:center;font-size:17px;color:#ff9cc7;text-shadow:0 0 8px #ff5d9e">SHORTS</div>' +
      '</div>' +
      r.groups.filter(function (g) { return g.id !== 'etagere'; }).map(function (g) { return '<div style="position:absolute;inset:0;pointer-events:none;z-index:' + zi(g.key) + '">' + faces(g.faces) + '</div>'; }).join('') +
      '<div data-shelf style="position:absolute;inset:0;pointer-events:none;z-index:' + zi(14.5) + '"></div>' +
      '<div data-members></div>' +
      '<div data-over style="position:absolute;inset:0;pointer-events:none;z-index:2000"></div>' +
      '<div data-hits style="position:absolute;inset:0;z-index:2100;pointer-events:none"></div>';
    q = function (s) { return box.querySelector(s); };
    mem = q('[data-members]'); over = q('[data-over]'); hits = q('[data-hits]');
    els = { members: {}, hits: {}, bubbles: {} };
    if (big) {
      hits.insertAdjacentHTML('beforeend', '<button class="hit" data-shelfhit aria-label="Validations en attente" style="pointer-events:auto;border-radius:12px;left:' + (sb[0] - 6) + 'px;top:' + (sb[1] - 6) + 'px;width:' + (sb[2] - sb[0] + 12) + 'px;height:' + (sb[3] - sb[1] + 12) + 'px"><span class="tip paper">Validations en attente</span></button>');
      q('[data-shelfhit]').addEventListener('click', function () { if (opt.onShelf) opt.onShelf(); });
      var arm = k.P(0.9, 3.3, 6.4);
      over.insertAdjacentHTML('beforeend', '<div class="ov tag up" data-arm style="left:' + Math.round(arm[0]) + 'px;top:' + Math.round(arm[1]) + 'px"></div>');
    }
    var sc = k.P(0.7, 13.8, 4.5);
    over.insertAdjacentHTML('beforeend', '<div class="ov count' + (big ? '' : ' mini') + '" data-count style="left:' + Math.round(sc[0]) + 'px;top:' + Math.round(sc[1]) + 'px"></div>');
    Object.keys(o.team).forEach(function (id) {
      var m = o.team[id];
      var d = document.createElement('div'); d.className = 'member'; mem.appendChild(d); els.members[id] = d;
      if (big) {
        var b = document.createElement('button'); b.className = 'ag'; b.style.pointerEvents = 'auto';
        b.setAttribute('aria-label', m.def.name + ', ' + m.def.role);
        b.innerHTML = '<span class="tip paper"></span>';
        b.addEventListener('click', function () { if (opt.onMember) opt.onMember(id); });
        hits.appendChild(b); els.hits[id] = b;
        var bu = document.createElement('div'); bu.className = 'bubble'; over.appendChild(bu); els.bubbles[id] = bu;
      }
    });
    }

    function draw(t) {
      if (built !== o.online) build();
      var shelfSig = o.shelf.map(function (p) { return p.color; }).join(',');
      if (shelfSig !== lastShelf) {
        lastShelf = shelfSig;
        var sg = k.shelfGroup(o.shelf.map(function (p) { return p.color; }));
        q('[data-shelf]').innerHTML = faces(sg.faces) + '<div class="dec pix" style="' + k.decals.review + ';width:75px;height:23px;line-height:23px;text-align:center;font-size:13px;color:#2a1a00">À VALIDER</div>';
      }
      var waiting = o.reviews().length, cnt = q('[data-count]');
      cnt.textContent = waiting; cnt.style.display = waiting ? '' : 'none';
      if (big) {
        q('[data-arm]').textContent = 'Archives · ' + o.archived;
        var c = q('[data-cost]');
        if (c && o.real) c.innerHTML = quotaHtml(o);
        else if (c) c.innerHTML = '<div class="pix" style="font-size:13px;color:#5cc8ff">TOKENS · ' + esc(o.owner.name.toUpperCase()) + '</div>' +
          '<div style="display:flex;justify-content:space-between"><span>Aujourd\'hui</span><span>' + ((o.me ? 182 : 96) + Math.floor(o.simT / 4)) + ' k</span></div>' +
          '<div style="display:flex;justify-content:space-between"><span>Abonnement</span><span>personnel</span></div>' +
          '<div style="display:flex;justify-content:space-between"><span>Session 5 h</span><span>' + (o.me ? 38 : 21) + ' %</span></div>' +
          '<div style="display:flex;justify-content:space-between;color:#6fdc8c"><span>Gemini</span><span>4 / 10</span></div>';
      }
      Object.keys(o.team).forEach(function (id) {
        var m = o.team[id], el = els.members[id];
        var asleep = !o.online, walking = m.path.length > 0 && !asleep;
        var st = asleep ? 'sleep' : m.state, step = walking && m.stepOn;
        var sig = [m.face, st, m.load.join(), m.hold, m.idea, step, sel === id].join('|');
        var S = k.local(LOX, LOY);
        var pr = k.person(S, 0, 0, { role: id, face: m.face, state: st, load: m.load, hold: m.hold, idea: m.idea && !asleep, step: step, sel: sel === id });
        if (sig !== sigs[id]) { sigs[id] = sig; el.innerHTML = faces(VOX.render([S])); }
        var p = k.P(m.x, m.y, 0);
        var bob = asleep ? 0 : walking ? -Math.abs(Math.sin(t * 9)) * 3 * SC : (m.state === 'work' ? -Math.abs(Math.sin(t * 5)) * 1.4 * Math.max(SC, 0.6) : 0);
        var left = p[0] - LOX, top = p[1] - LOY + bob;
        el.style.transform = 'translate(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px)';
        el.style.zIndex = zi(m.x + m.y) + 1;
        if (big) {
          var hb = els.hits[id], bb = pr.bbox;
          hb.style.left = (left + bb[0] - 4).toFixed(0) + 'px'; hb.style.top = (top + bb[1] - 4).toFixed(0) + 'px';
          hb.style.width = (bb[2] - bb[0] + 8).toFixed(0) + 'px'; hb.style.height = (bb[3] - bb[1] + 8).toFixed(0) + 'px';
          hb.firstChild.textContent = m.def.name + ' · ' + m.def.role + ' · ' + (asleep ? 'En pause' : m.activity);
          var bu = els.bubbles[id];
          bu.style.left = (left + pr.head[0]).toFixed(0) + 'px'; bu.style.top = (top + pr.head[1]).toFixed(0) + 'px';
          bu.className = 'bubble' + (asleep ? ' on zz' : m.state === 'work' ? ' on' : '');
        }
      });
    }
    build();
    return { draw: draw, select: function (id) { sel = id; }, kit: function () { return k; } };
  }

  // Tableau du mur en mode réel : les limites de l'abonnement Claude, telles que Claude Code les envoie.
  function pct(w) { return w && typeof w.utilization === 'number' ? Math.round(w.utilization * 100) + ' %' : '—'; }
  function quotaHtml(o) {
    var s = o.agSnap || {}, q = s.quota, f = q && q.fenetres || {}, pr = s.pret || {};
    var row = function (a, b, c) { return '<div style="display:flex;justify-content:space-between' + (c ? ';color:' + c : '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; };
    var reset = q && q.repriseA ? ('0' + new Date(q.repriseA).getHours()).slice(-2) + ':' + ('0' + new Date(q.repriseA).getMinutes()).slice(-2) : '—';
    var ags = s.agents || {}, count = function (sts) { return REAL_IDS.filter(function (id) { return ags[id] && sts.indexOf(ags[id].statut) >= 0; }).length; };
    var help = count(['bloque', 'erreur']), busy = count(['travail']);
    return '<div class="pix" style="font-size:13px;color:#5cc8ff">CLAUDE · ' + esc((pr.offre || 'abonnement').toUpperCase()) + '</div>' +
      row('Session 5 h', pct(f.five_hour)) + row('Semaine', pct(f.seven_day)) + row('Remise à zéro', reset) +
      row('Agents', help ? help + ' à aider' : busy + ' au travail', help ? '#ffc23d' : '#6fdc8c');
  }

  // ---------- Vue détaillée d'un bureau ----------
  var DOT = { work: '#5cc8ff', err: '#ff6b6b', idle: '#8a82c4' };
  function stateOf(m) { return m.state === 'err' ? 'err' : m.state === 'work' ? 'work' : 'idle'; }
  function stateLabel(o, m) { return !o.online ? 'Inactif' : m.state === 'err' ? 'Bloqué' : m.state === 'work' ? 'Au travail' : m.path.length ? 'En déplacement' : m.hold ? 'Attend Navette' : 'Disponible'; }

  // hooks : { back(), toast(msg), paused(), togglePause() }
  function detail(root, o, hooks) {
    var mk = function (night) { return G.make(29, 472, 302, o.owner.color, { night: night, partition: !!o.partition }); };
    var ui = { mode: 'team', sel: null }, lastPanel = -1, theirs = !o.me, lastHtml = '';
    root.innerHTML =
      '<header class="topbar env" style="right:auto;width:1100px;z-index:3000">' +
        '<div style="display:flex;align-items:center;gap:16px">' +
          '<button class="btn small" data-back><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg>Shorts</button>' +
          '<span class="sq" style="width:14px;height:14px;background:' + o.owner.color + '"></span>' +
          '<div><div class="eyebrow" data-sub></div><h1 class="h-env">' + (theirs ? 'Bureau de ' + esc(o.owner.name) : 'Mon bureau') + '</h1></div></div>' +
        (theirs ? '' : '<button class="btn small" data-idea>+ Nouveau sujet</button>') +
      '</header>' +
      '<div data-room style="position:absolute;inset:0;isolation:isolate"></div>' +
      '<aside data-panel style="z-index:3000"></aside>';
    var q = function (s) { return root.querySelector(s); };
    var v = view(q('[data-room]'), o, mk, {
      big: true,
      onMember: function (id) { ui = { mode: 'member', sel: id }; v.select(id); o.dirty = true; },
      onShelf: function () { ui = { mode: 'shelf', sel: null }; v.select(null); o.dirty = true; }
    });
    q('[data-back]').addEventListener('click', hooks.back);
    if (q('[data-idea]')) q('[data-idea]').addEventListener('click', function () {
      if (o.real) { ui = { mode: 'member', sel: 'ecrivain', focus: true }; v.select('ecrivain'); o.dirty = true; return; }
      if (!o.online) return; o.newIdea(); hooks.toast('Nouveau sujet transmis à Plume');
    });
    // Actions envoyées au superviseur ; les erreurs s'affichent en bas de l'écran.
    function act(promise, done) {
      promise.then(function (r) { if (r && r.ok === false && r.erreur) hooks.toast(r.erreur); else if (done) done(r); })
        .catch(function (e) { hooks.toast('Erreur : ' + e.message); });
    }
    function agentName(aid) { return o.team[MEMBER_OF[aid]].def.name; }
    function realAgent(aid) {
      var s = o.agSnap, ags = (s && s.agents) || {}, a = ags[aid] || { statut: 'libre', journal: [], file: [] }, block = AGENTS.blocker(s), h = '';
      var m = o.team[MEMBER_OF[aid]], name = m.def.name, file = a.file || [];
      var mine = o.logs.filter(function (l) { return l.who === name; }).slice(-12);
      var st = a.statut === 'travail' ? 'work' : (a.statut === 'erreur' || a.statut === 'bloque') ? 'err' : 'idle';
      h += '<button class="btn small" data-pback style="align-self:flex-start">← Agents</button>' +
        '<div><div style="font-size:12px;font-weight:800;color:#a59ee0">' + esc(m.def.role) + ' · Claude Code</div><h2 class="pix">' + esc(name) + '</h2>' +
        '<span style="display:inline-block;padding:4px 10px;border-radius:8px;border:2px solid #07051a;background:' + DOT[st] + ';color:#0d0b1e;font-size:13px;font-weight:800">' + esc(AGENTS.label(a.statut)) + '</span></div>';
      if (block) {
        h += '<div class="box" style="border-color:#7f5a1d;font-size:13px;line-height:1.45">' + esc(block) +
          (s && s.pret && s.pret.verifie && s.pret.connecte && !s.pret.studioOk ? '<div style="margin-top:10px"><button class="btn second" data-studio>Choisir le dossier du studio</button></div>' : '') +
          (s && s.pret && s.pret.verifie ? '<div style="margin-top:10px"><button class="btn small" data-recheck>Vérifier à nouveau</button></div>' : '') + '</div>';
      }
      if (a.tache) h += '<div class="box" style="font-size:13px;line-height:1.45"><b>' + esc(a.tache.titre || a.tache.sujet) + '</b>' + (a.tache.dossier ? '<br><span style="color:#a59ee0">' + esc(a.tache.dossier) + '</span>' : '') + '</div>';
      if (file.length) h += '<div class="box" style="font-size:13px;line-height:1.45"><b>En file d’attente · ' + file.length + '</b><br>' + file.map(function (t) { return esc(t.titre || t.sujet); }).join('<br>') + '</div>';
      if (a.statut === 'erreur' && a.erreur) h += '<div class="box" style="border-color:#7f1d1d;font-size:13px;line-height:1.45;color:#ffb4b4">' + esc(a.erreur) + '</div>';
      if (a.statut === 'dort' && a.repriseA) h += '<div class="box" style="font-size:13px;line-height:1.45">Limite de l’abonnement atteinte. ' + esc(name) + ' reprendra seul vers <b>' + ('0' + new Date(a.repriseA).getHours()).slice(-2) + ':' + ('0' + new Date(a.repriseA).getMinutes()).slice(-2) + '</b> si l’appli est ouverte.</div>';
      if (a.statut === 'bloque') {
        h += '<div class="box" style="border-color:#7f5a1d;display:flex;flex-direction:column;gap:8px;font-size:13px;line-height:1.45"><b>' + esc(name) + ' a besoin de vous</b>' +
          '<div class="resume">' + esc(a.blocage || '') + '</div>' +
          '<label class="fl" for="rep-' + aid + '">Votre réponse</label>' +
          '<textarea id="rep-' + aid + '" class="field" data-keep="rep-' + aid + '" rows="3" maxlength="2000" placeholder="Ex. : les médias sont dans medias/, continue."></textarea>' +
          (block ? '' : '<button class="btn primary" data-reply="' + aid + '">Répondre à ' + esc(name) + '</button>') + '</div>';
      }
      h += '<div class="box"><h3 class="pix">Journal</h3><div class="journal">' +
        (mine.length ? mine.map(function (l) { return '<div class="log k-' + esc(l.kind || 'info') + '"><b>' + l.t + '</b><span>' + esc(l.msg) + '</span></div>'; }).join('') : '<div style="font-size:12.5px;color:#a59ee0">Rien pour l’instant.</div>') + '</div></div>';
      h += '<div style="display:flex;flex-direction:column;gap:10px;margin-top:auto">';
      if (a.statut === 'libre' && !block) {
        if (aid === 'plume') {
          h += '<label class="fl" for="plume-sujet">Sujet de la prochaine vidéo</label>' +
            '<textarea id="plume-sujet" class="field" data-keep="sujet" rows="3" maxlength="300" placeholder="Ex. : FNAF, était-il seul dans le costume ?"></textarea>' +
            '<button class="btn primary" data-launch>Lancer Plume</button>' +
            '<div style="font-size:12px;color:#a59ee0;line-height:1.4">Plume écrit le script et les sources dans le dépôt du studio, avec votre abonnement Claude, puis attend votre validation. Écho, Raccord et Buzz prennent la suite seuls.</div>';
        } else {
          var prev = ags[PREV_AGENT[aid]], pending = file[0] || (prev && prev.tache && prev.tache.etat === 'valide' && !prev.tache.transmis ? prev.tache : null);
          if (pending) h += '<button class="btn primary" data-chain="' + aid + '">Lancer ' + esc(name) + ' sur « ' + esc(pending.titre || pending.sujet) + ' »</button>';
          h += '<div style="font-size:12px;color:#a59ee0;line-height:1.4">' + ROLE_DESC[aid] + '</div>';
        }
      } else if (a.statut === 'travail') {
        h += '<button class="btn second" data-stop="' + aid + '">Arrêter ' + esc(name) + '</button>';
      } else if (a.statut === 'attente') {
        h += '<button class="btn primary" data-pshelf>Voir la validation</button>';
      } else if (a.statut === 'bloque') {
        h += '<button class="btn second" data-stop="' + aid + '">Abandonner</button>';
      } else if (a.statut === 'erreur' || a.statut === 'interrompu' || a.statut === 'dort') {
        h += (a.sessionId && !block ? '<button class="btn primary" data-resume="' + aid + '">Reprendre</button>' : '') + '<button class="btn second" data-stop="' + aid + '">Abandonner</button>';
      }
      return h + '</div>';
    }
    function realReview(p) {
      var vv = p.valid || {}, files = vv.fichiers || [], k = 'remarque-' + p.id;
      return '<div class="box" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:10px;align-items:flex-start"><span class="sq" style="margin-top:4px;background:' + p.color + '"></span><div><div style="font-weight:800;font-size:14px">' + esc(vv.titre || p.title) + '</div><div style="font-size:12px;color:#a59ee0">Validation ' + (vv.etape || 1) + ' · ' + esc(p.validAgent ? agentName(p.validAgent) : '') + ' · ' + esc(vv.dossier || '') + '</div></div></div>' +
        (vv.resume ? '<div class="resume">' + esc(vv.resume) + '</div>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' + files.map(function (f) { return '<button class="file filebtn" data-open="' + esc(vv.dossier + '/' + f) + '" title="Ouvrir">' + esc(f) + '</button>'; }).join('') + '</div>' +
        '<label class="fl" for="' + k + '">Remarques (obligatoires pour corriger)</label>' +
        '<textarea id="' + k + '" class="field" data-keep="' + k + '" rows="3" maxlength="2000" placeholder="Ce qu’il faut changer…"></textarea>' +
        '<div style="display:flex;gap:8px"><button class="btn primary" style="flex:1" data-rok="' + p.id + '">Valider</button><button class="btn second" style="flex:1" data-rfix="' + p.id + '">Corriger</button></div></div>';
    }
    function paint() { }

    function panel() {
      var pn = q('[data-panel]'), h = '', team = o.team;
      if (!o.online) h += '<div class="box" style="border-color:#4b3f8f;font-size:13px;line-height:1.45"><b>' + esc(o.owner.name) + ' est hors ligne.</b><br>Les agents sont en pause. L’activité reprendra à sa prochaine connexion.</div>';
      if (ui.mode === 'member' && AGENT_OF[ui.sel] && o.real && !theirs) {
        h += realAgent(AGENT_OF[ui.sel]);
      } else if (ui.mode === 'member' && ui.sel) {
        var m = team[ui.sel], st = o.online ? stateOf(m) : 'idle';
        var mine = o.logs.filter(function (l) { return l.who === m.def.name; }).slice(-6);
        h += '<button class="btn small" data-pback style="align-self:flex-start">← Agents</button>' +
          '<div><div style="font-size:12px;font-weight:800;color:#a59ee0">' + esc(m.def.role) + '</div><h2 class="pix">' + esc(m.def.name) + '</h2>' +
          '<span style="display:inline-block;padding:4px 10px;border-radius:8px;border:2px solid #07051a;background:' + DOT[st] + ';color:#0d0b1e;font-size:13px;font-weight:800">' + stateLabel(o, m) + '</span></div>' +
          '<div class="box" style="font-size:13px;line-height:1.45"><b>En ce moment</b><br>' + esc(o.online ? m.activity : 'En pause, bureau hors ligne') + '</div>' +
          '<div class="box"><h3 class="pix">Journal</h3><div style="display:flex;flex-direction:column;gap:6px">' +
            (mine.length ? mine.map(function (l) { var p = o.prods.filter(function (x) { return x.id === l.prod; })[0]; return '<div class="log"><b>' + l.t + '</b><span>' + esc(l.msg) + (p ? ' · ' + esc(p.title) : '') + '</span></div>'; }).join('') : '<div style="font-size:12.5px;color:#a59ee0">Rien pour l’instant.</div>') + '</div></div>' +
          '<div style="display:flex;flex-direction:column;gap:12px;margin-top:auto">' +
            (m.blocked && !theirs ? '<button class="btn primary" data-relaunch>Relancer après ajout du média</button>' : '') +
            (m.id === 'ecrivain' && !theirs && o.online ? '<button class="btn primary" data-pidea>Proposer un sujet</button>' : '') +
            (theirs ? '<div style="font-size:12.5px;color:#a59ee0;line-height:1.4">Lecture seule : les agents de ce bureau sont pilotés par ' + esc(o.owner.name) + '.</div>' : '<button class="btn second" data-todo="Voir la session Claude Code">Voir la session Claude Code</button>') + '</div>';
      } else if (ui.mode === 'shelf') {
        var list = o.reviews(), moving = o.shelf.filter(function (p) { return p.stage === 'route'; });
        h += '<button class="btn small" data-pback style="align-self:flex-start">← Agents</button>' +
          '<div><div style="font-size:12px;font-weight:800;color:#a59ee0">Validations</div><h2 class="pix">' + (list.length ? list.length + ' en attente' : 'Aucune validation en attente') + '</h2></div>' +
          list.map(function (p) {
            if (p.real && !theirs) return realReview(p);
            return '<div class="box" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:10px;align-items:flex-start"><span class="sq" style="margin-top:4px;background:' + p.color + '"></span><div><div style="font-weight:800;font-size:14px">' + esc(p.title) + '</div><div style="font-size:12px;color:#a59ee0">' + STAGE[p.stage] + '</div></div></div>' +
              '<div style="display:flex;gap:6px"><span class="file">' + (p.stage === 'review1' ? 'script.md' : 'rendus/apercu.mp4') + '</span></div>' +
              (theirs ? '<div style="font-size:12px;color:#a59ee0">Validation réservée à ' + esc(o.owner.name) + '</div>'
                : '<div style="display:flex;gap:8px"><button class="btn primary" style="flex:1" data-ok="' + p.id + '">Valider</button><button class="btn second" style="flex:1" data-fix="' + p.id + '">Corriger</button></div>') + '</div>';
          }).join('') +
          (moving.length ? '<div style="font-size:12.5px;color:#a59ee0">Navette va chercher : ' + moving.map(function (p) { return esc(p.title); }).join(', ') + '</div>' : '') +
          (list.length ? '' : '<div style="font-size:13px;color:#d6d1f5;line-height:1.45">Les scripts et aperçus à valider apparaîtront ici.</div>') +
          (o.real ? o.prods.filter(function (p) { return p.stage === 'valide'; }).map(function (p) { return '<div class="log"><span class="sq" style="margin-top:3px;background:#6fdc8c"></span><span><b style="color:#f4f1ff">' + esc(p.title) + '</b><br>' + STAGE.valide + '</span></div>'; }).join('') : '');
      } else {
        var w = o.reviews().length;
        h += '<div><div style="font-size:12px;font-weight:800;color:#a59ee0">' + (theirs ? 'Bureau de ' + esc(o.owner.name) : 'Mon bureau') + ' · ' + (o.online ? 'en ligne' : 'hors ligne') + '</div><h2 class="pix">Agents</h2></div>' +
          '<button class="btn primary" data-pshelf>Validations · ' + w + ' en attente</button>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
          Object.keys(team).map(function (id) {
            var m = team[id], st = o.online ? stateOf(m) : 'idle';
            return '<button class="row" data-member="' + id + '"><span class="sq" style="background:' + DOT[st] + '"></span><span style="flex:1;min-width:0"><b>' + esc(m.def.name) + '</b> <span style="color:#a59ee0">· ' + esc(m.def.role) + '</span><br><span class="act">' + esc(o.online ? m.activity : 'En pause') + '</span></span></button>';
          }).join('') + '</div>' +
          '<div class="box"><h3 class="pix">En production</h3><div style="display:flex;flex-direction:column;gap:6px">' +
            (o.prods.filter(function (p) { return p.stage !== 'coffre'; }).map(function (p) { return '<div class="log"><span class="sq" style="margin-top:3px;background:' + p.color + '"></span><span><b style="color:#f4f1ff">' + esc(p.title) + '</b><br>' + STAGE[p.stage] + '</span></div>'; }).join('') || '<div style="font-size:12.5px;color:#a59ee0">Rien en cours.</div>') + '</div></div>';
      }
      if (h === lastHtml) return;
      lastHtml = h;
      var keep = {}, fe = document.activeElement, fk = fe && pn.contains(fe) ? fe.getAttribute('data-keep') : null, ss = fk ? fe.selectionStart : 0, se = fk ? fe.selectionEnd : 0;
      Array.prototype.forEach.call(pn.querySelectorAll('[data-keep]'), function (e) { keep[e.getAttribute('data-keep')] = e.value; });
      pn.innerHTML = h;
      Array.prototype.forEach.call(pn.querySelectorAll('[data-keep]'), function (e) { var k = e.getAttribute('data-keep'); if (keep[k] != null) e.value = keep[k]; if (k === fk) { e.focus(); try { e.setSelectionRange(ss, se); } catch (x) { } } });
      if (ui.focus) { ui.focus = false; var tf = pn.querySelector('[data-keep="sujet"]'); if (tf) tf.focus(); }
      var qq = function (s) { return pn.querySelector(s); };
      var each = function (s, fn) { Array.prototype.forEach.call(pn.querySelectorAll(s), fn); };
      var byId = function (id) { return o.prods.filter(function (p) { return p.id === id; })[0]; };
      if (qq('[data-pback]')) qq('[data-pback]').addEventListener('click', function () { ui = { mode: 'team' }; v.select(null); o.dirty = true; });
      if (qq('[data-pshelf]')) qq('[data-pshelf]').addEventListener('click', function () { ui = { mode: 'shelf' }; v.select(null); o.dirty = true; });
      if (qq('[data-relaunch]')) qq('[data-relaunch]').addEventListener('click', o.relaunch);
      if (qq('[data-pidea]')) qq('[data-pidea]').addEventListener('click', o.newIdea);
      each('[data-member]', function (b) { b.addEventListener('click', function () { ui = { mode: 'member', sel: b.getAttribute('data-member') }; v.select(ui.sel); o.dirty = true; }); });
      each('[data-ok]', function (b) { b.addEventListener('click', function () { o.validate(byId(b.getAttribute('data-ok'))); }); });
      each('[data-fix]', function (b) { b.addEventListener('click', function () { o.correct(byId(b.getAttribute('data-fix'))); }); });
      var AP = window.AGENTS && AGENTS.api;
      if (AP) {
        var val = function (k) { var e = pn.querySelector('[data-keep="' + k + '"]'); return e ? e.value.trim() : ''; };
        var clear = function (k) { var e = pn.querySelector('[data-keep="' + k + '"]'); if (e) e.value = ''; lastHtml = ''; };
        if (qq('[data-launch]')) qq('[data-launch]').addEventListener('click', function () {
          var sujet = val('sujet'); if (!sujet) { hooks.toast('Écrivez un sujet'); return; }
          act(AP.proposer('plume', sujet, o.owner.name), function () { clear('sujet'); hooks.toast('Sujet transmis à Plume'); });
        });
        if (qq('[data-keep="sujet"]')) qq('[data-keep="sujet"]').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) qq('[data-launch]').click(); });
        each('[data-stop]', function (b) { b.addEventListener('click', function () { act(AP.arreter(b.getAttribute('data-stop'))); }); });
        each('[data-resume]', function (b) { b.addEventListener('click', function () { act(AP.reprendre(b.getAttribute('data-resume'))); }); });
        each('[data-chain]', function (b) {
          b.addEventListener('click', function () { var aid = b.getAttribute('data-chain'); act(AP.lancer(aid), function () { hooks.toast('Dossier transmis à ' + agentName(aid)); }); });
        });
        each('[data-reply]', function (b) {
          b.addEventListener('click', function () {
            var aid = b.getAttribute('data-reply'), k = 'rep-' + aid;
            if (!val(k)) { hooks.toast('Écrivez d’abord votre réponse'); var e = pn.querySelector('[data-keep="' + k + '"]'); if (e) e.focus(); return; }
            act(AP.repondre(aid, val(k)), function () { clear(k); hooks.toast('Réponse transmise à ' + agentName(aid)); });
          });
        });
        if (qq('[data-studio]')) qq('[data-studio]').addEventListener('click', function () { act(AP.choisirStudio()); });
        if (qq('[data-recheck]')) qq('[data-recheck]').addEventListener('click', function () { act(AP.verifier()); });
        each('[data-rok]', function (b) {
          b.addEventListener('click', function () {
            var p = byId(b.getAttribute('data-rok')); if (!p || !p.validAgent) return;
            var k = 'remarque-' + p.id, aid = p.validAgent;
            act(AP.valider(aid, 'ok', val(k)), function () { clear(k); hooks.toast(aid === 'plume' ? 'Script validé' : 'Aperçu validé'); });
          });
        });
        each('[data-rfix]', function (b) {
          b.addEventListener('click', function () {
            var p = byId(b.getAttribute('data-rfix')); if (!p || !p.validAgent) return;
            var k = 'remarque-' + p.id, aid = p.validAgent;
            if (!val(k)) { hooks.toast('Écrivez d’abord ce qu’il faut corriger'); var e = pn.querySelector('[data-keep="' + k + '"]'); if (e) e.focus(); return; }
            act(AP.valider(aid, 'corriger', val(k)), function () { clear(k); hooks.toast('Corrections transmises à ' + agentName(aid)); });
          });
        });
        each('[data-open]', function (b) { b.addEventListener('click', function () { act(AP.ouvrir(b.getAttribute('data-open'))); }); });
      }
      each('[data-todo]', function (b) { b.addEventListener('click', function () { hooks.toast('« ' + b.getAttribute('data-todo') + ' » : bientôt disponible'); }); });
    }
    var seenOnline = null;
    return {
      draw: function (t) {
        v.draw(t);
        if (seenOnline !== o.online) { seenOnline = o.online; q('[data-sub]').textContent = (theirs ? 'Lecture seule · ' : '') + (o.online ? (o.real && !theirs ? 'En ligne · agents reliés à Claude Code' : 'En ligne · 5 agents') : 'Hors ligne'); o.dirty = true; }
        if (o.dirty && t - lastPanel > 0.25) { o.dirty = false; lastPanel = t; panel(); }
      },
      paint: paint
    };
  }

  return { create: create, view: view, detail: detail, STAGE: STAGE };
})();
