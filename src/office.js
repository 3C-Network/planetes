// Planètes : une usine Shorts vivante. Chaque membre de l'équipe a la sienne, avec ses six agents et deux bibliothécaires.
// OFFICE.create() fabrique la simulation d'une usine, OFFICE.detail() monte l'écran de l'usine (plan, tableau de bord, discussions).
var OFFICE = (function () {
  var G = TEAM_GFX, PL = G.PLAN, FZ = PL.FZ, N = PL.nodes;
  // Aperçu d'un texte long, et nom court d'une tâche (son titre, sinon le début de l'idée) : jamais pour ce que lit l'agent.
  function court(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
  function intitule(t) { return t.titre || court(t.sujet, 80); }
  var SPEED = 3.2, LIFT = 13; // cases par seconde à pied, et dans l'ascenseur

  // ---------- Plan de circulation ----------
  var ADJ = {};
  PL.edges.forEach(function (e) { (ADJ[e[0]] = ADJ[e[0]] || []).push(e[1]); (ADJ[e[1]] = ADJ[e[1]] || []).push(e[0]); });
  function len(a, b) { var p = N[a], q = N[b]; return p[0] !== q[0] ? 5 : Math.hypot(p[1] - q[1], p[2] - q[2]); }
  function route(a, b) {
    if (a === b) return [a];
    var dist = {}, prev = {}, Q = Object.keys(N);
    Q.forEach(function (n) { dist[n] = Infinity; }); dist[a] = 0;
    while (Q.length) {
      var bi = 0; for (var i = 1; i < Q.length; i++) if (dist[Q[i]] < dist[Q[bi]]) bi = i;
      var u = Q.splice(bi, 1)[0]; if (u === b || dist[u] === Infinity) break;
      (ADJ[u] || []).forEach(function (v) { var d = dist[u] + len(u, v); if (d < dist[v]) { dist[v] = d; prev[v] = u; } });
    }
    var p = [b]; while (p[0] !== a) { if (!prev[p[0]]) return [a]; p.unshift(prev[p[0]]); }
    return p;
  }

  // ---------- L'équipe (la même dans chaque usine) ----------
  var MEMBERS = [
    { id: 'ecrivain', agent: 'plume', name: 'Plume', role: 'Écrivain', home: 'PLh', pick: 'PLp', rest: 'PLr', restLabel: 'Feuillette un livre', items: 'Béret, écharpe et plume. Écrit les scripts dans le studio d’écriture.' },
    { id: 'son', agent: 'echo', name: 'Écho', role: 'Ingé son', home: 'ECh', pick: 'ECp', rest: 'ECr', restLabel: 'Teste un micro en cabine', items: 'Casque et perche. Fait la voix et l’alignement dans le studio son.' },
    { id: 'documentaliste', agent: 'bobine', name: 'Bobine', role: 'Documentaliste', home: 'BOh', pick: 'BOp', rest: 'BOr', restLabel: 'Range ses bobines dans la baie', items: 'Chapeau d’explorateur, jumelles et bobine. Déniche sur internet les images et les extraits vidéo de chaque scène, à côté de Raccord.' },
    { id: 'monteur', agent: 'raccord', name: 'Raccord', role: 'Monteur', home: 'RAh', pick: 'RAp', rest: 'RAr', restLabel: 'Se détend sur le pouf', items: 'Casquette à l’envers et clap. Monte la vidéo sur son poste à deux écrans.' },
    { id: 'relecteur', agent: 'loupe', name: 'Loupe', role: 'Relecteur', home: 'RLh', pick: 'RLp', rest: 'RLr', restLabel: 'Revoit un passage sur le grand écran', items: 'Bonnet, loupe et carnet. Relit chaque aperçu avant vous, d’après la charte du studio.' },
    { id: 'publieur', agent: 'buzz', name: 'Buzz', role: 'Publieur', home: 'BZh', pick: 'BZp', rest: 'BZr', restLabel: 'Regarde les statistiques', items: 'Casquette verte, cravate et téléphone. Prépare le kit de publication.' },
    { id: 'biblio1', name: 'Navette', role: 'Bibliothécaire', home: 'D1', biblio: true, tint: '#ff5a5a', cart: '#a0673f' },
    { id: 'biblio2', name: 'Relais', role: 'Bibliothécaire', home: 'D2', biblio: true, tint: '#5cc8ff', cart: '#6b5fb0' }
  ];
  var WORKERS = MEMBERS.filter(function (m) { return !m.biblio; }), LIBRARIANS = MEMBERS.filter(function (m) { return m.biblio; });
  var REAL_IDS = ['plume', 'echo', 'bobine', 'raccord', 'loupe', 'buzz'];
  var MEMBER_OF = { plume: 'ecrivain', echo: 'son', bobine: 'documentaliste', raccord: 'monteur', loupe: 'relecteur', buzz: 'publieur' };
  var AGENT_OF = { ecrivain: 'plume', son: 'echo', documentaliste: 'bobine', monteur: 'raccord', relecteur: 'loupe', publieur: 'buzz' };
  var WANDER = { CF1: 'Pause café', CF2: 'Pause café', CF3: 'Pause café', CF4: 'Pause café', CF5: 'Pause café', CF6: 'Pause café', CFM: 'Se sert un café', MT1: 'Réunion improvisée', MT2: 'Réunion improvisée', MT3: 'Réunion improvisée', MT4: 'Réunion improvisée' };
  // Où se trouve un dossier à chaque étape : les bibliothécaires le transportent d'un poste à l'autre.
  var STN = { script: 'PLp', review1: 'VAL', valide: 'ECp', voix: 'ECp', 'att-bobine': 'BOp', medias: 'BOp', 'att-raccord': 'RAp', montage: 'RAp', 'att-relecture': 'RLp', relecture: 'RLp', 'att-corrections': 'RAp', corrections: 'RAp', review2: 'VAL', 'att-buzz': 'BZp', publication: 'BZp', coffre: 'TB' };
  var HOLDER = { script: 'ecrivain', voix: 'son', medias: 'documentaliste', montage: 'monteur', relecture: 'relecteur', corrections: 'monteur', publication: 'publieur' };
  var DROP = { script: 'Dossier rendu à Plume', valide: 'Script validé déposé chez Écho', voix: 'Script remis à Écho', 'att-bobine': 'Voix déposée chez Bobine', medias: 'Dossier remis à Bobine', 'att-raccord': 'Médias déposés chez Raccord',
    montage: 'Dossier remis à Raccord', 'att-relecture': 'Montage déposé chez Loupe', relecture: 'Montage remis à Loupe', 'att-corrections': 'Relecture rapportée à Raccord', corrections: 'Relecture remise à Raccord', 'att-buzz': 'Vidéo finale déposée chez Buzz', publication: 'Vidéo finale remise à Buzz' };
  var STAGE = { script: 'Plume écrit le script', review1: 'Script à valider', valide: 'Script validé · attend Écho', voix: 'Écho enregistre la voix', 'att-bobine': 'Voix prête · attend Bobine', medias: 'Bobine cherche les médias', 'att-raccord': 'Médias prêts · attend Raccord',
    montage: 'Raccord monte la vidéo', 'att-relecture': 'Montage prêt · attend Loupe', relecture: 'Loupe relit le montage', 'att-corrections': 'Relu · attend Raccord', corrections: 'Raccord applique la relecture', review2: 'Aperçu à valider', 'att-buzz': 'Vidéo finale · attend Buzz', publication: 'Buzz prépare le kit de publication', route: 'Transporté par un bibliothécaire', coffre: 'Envoyée au coffre vidéo' };
  var STEPS = ['Script', 'Validation 1', 'Voix', 'Médias', 'Montage', 'Relecture', 'Validation 2', 'Rendu final', 'Kit', 'Coffre'];
  var STEP_OF = { script: 0, review1: 1, valide: 2, voix: 2, 'att-bobine': 3, medias: 3, 'att-raccord': 4, montage: 4, 'att-relecture': 5, relecture: 5, 'att-corrections': 5, corrections: 5, review2: 6, 'att-buzz': 8, publication: 8, coffre: 9 };
  // Chaîne sans voix : ni Écho ni Bobine, le script validé va directement chez Raccord.
  var DIRECT = { 'att-raccord': 'Script validé · attend Raccord' }, DROP_DIRECT = { 'att-raccord': 'Script validé déposé chez Raccord', montage: 'Script validé remis à Raccord' };
  var DUR = { script: 9, voix: 8, medias: 8, montage: 9, relecture: 7, corrections: 5, publication: 7, reprise: 5 };
  var TASK = { script: 'Écrit le script', voix: 'Enregistre la voix', medias: 'Cherche les médias de', montage: 'Monte la vidéo', relecture: 'Relit le montage', corrections: 'Applique la relecture', publication: 'Prépare le kit de publication', reprise: 'Reprend selon vos remarques' };

  function nowHHMM() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function hhmm(ms) { var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function ago(ms) { var m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 1 ? 'à l’instant' : m < 60 ? 'depuis ' + m + ' min' : 'depuis ' + Math.floor(m / 60) + ' h ' + ('0' + (m % 60)).slice(-2); }

  // ---------- Simulation d'une usine ----------
  // cfg : { key, owner: { name, color }, me, online, archived, autoRun, ideas, queue, scriptedError, seed(o, api), on: { event(o, kind, prod) } }
  function create(cfg) {
    var o = {
      key: cfg.key, owner: cfg.owner, me: !!cfg.me, online: !!cfg.online, afk: false, team: {}, prods: [], shelf: [], logs: [], logSeq: 0, jobs: [],
      archived: cfg.archived || 0, simT: 0, workT: 0, timers: [], seq: 0, errDone: !cfg.scriptedError, dirty: true,
      auto: !!cfg.autoRun, running: !!cfg.autoRun, ideas: [], ideaSeq: 0, autoIdeas: cfg.ideas || ['Nouveau sujet'], autoIdx: 0, nextIdeaAt: 20 + Math.random() * 20
    };
    var team = o.team;
    function after(sec, fn, work) { var t = { at: (work ? o.workT : o.simT) + sec, work: !!work, fn: fn, dead: false }; o.timers.push(t); return t; }
    function log(who, msg, prod, kind) { o.logs.push({ id: ++o.logSeq, t: nowHHMM(), who: who, msg: msg, prod: prod ? prod.id : null, kind: kind || 'journal' }); if (o.logs.length > 300) o.logs.shift(); o.dirty = true; }
    function tell(kind, prod) { if (cfg.on && cfg.on.event) cfg.on.event(o, kind, prod); }
    function makeProd(title, stage) { var p = { id: o.key + '-' + (++o.seq), title: title, color: o.owner.color, owner: o.owner.name, stage: stage, since: Date.now() }; o.prods.push(p); return p; }
    o.log = log;

    MEMBERS.forEach(function (d) {
      var q = N[d.home];
      team[d.id] = { def: d, id: d.id, x: q[1], y: q[2], z: q[0] * FZ, node: d.home, face: q[3] || 'y', path: [], onArrive: null, ride: false, state: 'idle', activity: 'Arrive à l’usine',
        tasks: [], task: null, load: [], hold: null, idea: false, busy: false, seat: null, wait: null, blocked: null, walkT: 0, stepOn: false, job: null };
    });

    function goTo(m, node, cb) {
      if (m.seat && m.seat !== node) m.seat = null;
      var p = route(m.node, node);
      m.path = p.slice(1); m.onArrive = cb || null;
      if (!m.path.length) { m.face = N[node][3] || m.face; if (cb) after(0, cb); }
    }
    function moveAll(dt) {
      Object.keys(team).forEach(function (id) {
        var m = team[id];
        if (!m.path.length) { m.stepOn = false; m.ride = false; return; }
        var t = N[m.path[0]], tz = t[0] * FZ, dx = t[1] - m.x, dy = t[2] - m.y, dz = tz - m.z;
        if (Math.abs(dz) > 1e-3) {
          // Ascenseur : montée ou descente sur place.
          m.ride = true; m.stepOn = false;
          var sz = LIFT * dt;
          if (Math.abs(dz) <= sz) m.z = tz; else { m.z += Math.sign(dz) * sz; return; }
        }
        m.ride = false;
        var d = Math.hypot(dx, dy), step = SPEED * (m.def.biblio ? 1.25 : 1) * dt;
        if (d > 1e-3) m.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'x' : '-x') : (dy > 0 ? 'y' : '-y');
        m.walkT += dt; m.stepOn = d > 1e-3 && Math.floor(m.walkT / 0.18) % 2 === 1;
        if (d <= step) {
          m.x = t[1]; m.y = t[2]; m.node = m.path.shift();
          if (!m.path.length) { m.face = N[m.node][3] || m.face; m.stepOn = false; var cb = m.onArrive; m.onArrive = null; if (cb) cb(); }
        } else { m.x += dx / d * step; m.y += dy / d * step; }
      });
    }

    // ----- Comportements -----
    function wake(m) { if (m.wait && !m.blocked && !m.hold && !m.task) { m.wait.dead = true; m.wait = null; m.busy = false; } }
    function think() {
      Object.keys(team).forEach(function (id) {
        var m = team[id];
        if (m.busy || m.path.length) return;
        if (m.def.biblio) return thinkLibrarian(m);
        if (o.real) return thinkReal(m);
        if (o.running && m.tasks.length) return startTask(m);
        if (id === 'ecrivain' && o.running && o.ideas.length && !plumeBusy()) return takeIdea();
        idle(m);
      });
    }
    function plumeBusy() { var w = team.ecrivain; return w.task || w.hold || w.tasks.length; }
    function taken(s) { return Object.keys(team).some(function (k) { return team[k].seat === s; }); }
    // Temps libre : poste de travail, café, salle de réunion ou coin détente.
    function idle(m) {
      m.busy = true;
      var spots = Object.keys(WANDER).concat([m.def.rest]).filter(function (s) { return !taken(s); });
      var away = (o.running || o.real) ? 0.35 : 0.6;
      if (Math.random() < away && spots.length) {
        var target = spots[Math.floor(Math.random() * spots.length)];
        m.seat = target; m.activity = 'Se déplace'; o.dirty = true;
        goTo(m, target, function () {
          m.activity = WANDER[target] || m.def.restLabel; o.dirty = true;
          m.wait = after(7 + Math.random() * 7, function () { m.wait = null; m.busy = false; });
        });
      } else {
        m.seat = null;
        var stay = function () { m.activity = o.running ? 'À son poste, prêt' : 'À son poste'; o.dirty = true; m.wait = after(5 + Math.random() * 6, function () { m.wait = null; m.busy = false; }); };
        if (m.node !== m.def.home) { m.activity = 'Retourne à son poste'; goTo(m, m.def.home, stay); } else stay();
      }
    }
    function startTask(m) {
      m.busy = true;
      var t = m.tasks.shift(); m.task = t;
      m.activity = 'Va à son poste'; o.dirty = true;
      goTo(m, m.def.home, function () {
        m.state = 'work'; m.activity = TASK[t.kind] + ' « ' + t.prod.title + ' »'; o.dirty = true;
        log(m.def.name, TASK[t.kind] + ' « ' + t.prod.title + ' »', t.prod);
        after(DUR[t.kind] || 6, function () { m.task = null; finishTask(m, t); }, true);
      });
    }
    function handOff(m, prod, to, onDrop) {
      m.state = 'idle'; m.hold = prod.color; m.activity = 'Attend un bibliothécaire avec le dossier'; o.dirty = true;
      o.jobs.push({ from: m.def.pick, to: to, prod: prod, onPick: function () { m.hold = null; m.busy = false; o.dirty = true; }, onDrop: onDrop });
    }
    function autoValidate(p) { if (!cfg.autoRun || o.me) return; var s = p.stage; after(10 + Math.random() * 8, function () { if (p.stage === s && o.shelf.indexOf(p) >= 0) o.validate(p); }); }
    function toShelf(p, stage, who, what) { p.stage = stage; p.since = Date.now(); o.shelf.push(p); log(who, what, p, 'livraison'); tell('review', p); autoValidate(p); }
    function finishTask(m, t) {
      var p = t.prod;
      if (m.id === 'ecrivain') {
        log('Plume', 'Script terminé, je le confie à un bibliothécaire pour votre validation.', p);
        handOff(m, p, 'VAL', function (lib) { toShelf(p, 'review1', lib, 'Script posé sur l’étagère des validations'); });
      } else if (m.id === 'son') {
        log('Écho', 'Voix EN et FR prêtes, alignement fait.', p);
        handOff(m, p, 'BOp', function (lib) { p.stage = 'medias'; p.since = Date.now(); team.documentaliste.tasks.push({ kind: 'medias', prod: p }); wake(team.documentaliste); log(lib, 'Dossier remis à Bobine', p, 'livraison'); });
      } else if (m.id === 'documentaliste') {
        log('Bobine', 'Médias trouvés : six extraits officiels et deux images, crédits dans medias.md.', p);
        handOff(m, p, 'RAp', function (lib) { p.stage = 'montage'; p.since = Date.now(); team.monteur.tasks.push({ kind: 'montage', prod: p }); wake(team.monteur); log(lib, 'Médias remis à Raccord', p, 'livraison'); });
      } else if (m.id === 'monteur') {
        if (!o.errDone && t.kind === 'montage') {
          o.errDone = true;
          m.state = 'err'; m.activity = 'Bloqué : rendu interrompu, mémoire pleine';
          m.blocked = { prod: p };
          log('Raccord', 'Le rendu s’est arrêté : la mémoire du PC est pleine. Fermez quelques applis, puis relancez-moi.', p, 'alerte');
          tell('error', p);
          return;
        }
        if (t.kind === 'montage') {
          log('Raccord', 'Aperçu rendu, je le confie à Loupe pour une relecture.', p);
          handOff(m, p, 'RLp', function (lib) { p.stage = 'relecture'; p.since = Date.now(); team.relecteur.tasks.push({ kind: 'relecture', prod: p }); wake(team.relecteur); log(lib, 'Aperçu remis à Loupe', p, 'livraison'); });
        } else {
          log('Raccord', 'Relecture appliquée, aperçu rendu : je l’envoie pour votre validation.', p);
          handOff(m, p, 'VAL', function (lib) { toShelf(p, 'review2', lib, 'Aperçu posé sur l’étagère des validations'); });
        }
      } else if (m.id === 'relecteur') {
        log('Loupe', 'Relecture faite : deux plans trop chargés et un sous-titre à remonter. Notes dans relecture.en.md.', p);
        handOff(m, p, 'RAp', function (lib) { p.stage = 'corrections'; p.since = Date.now(); team.monteur.tasks.push({ kind: 'corrections', prod: p }); wake(team.monteur); log(lib, 'Relecture remise à Raccord', p, 'livraison'); });
      } else if (m.id === 'publieur') {
        log('Buzz', 'Kit de publication prêt.', p);
        handOff(m, p, 'TB', function (lib) { p.stage = 'coffre'; o.archived++; log(lib, 'Vidéo glissée dans le tube du coffre', p, 'livraison'); tell('ship', p); });
      }
    }
    // Les bibliothécaires se partagent les courses : le premier libre prend la plus ancienne.
    function thinkLibrarian(m) {
      if (o.jobs.length && (o.running || o.real)) {
        m.busy = true;
        var j = o.jobs.shift(); m.job = j;
        m.activity = 'Va chercher « ' + j.prod.title + ' »'; o.dirty = true;
        goTo(m, j.from, function () {
          after(0.6, function () {
            m.load.push(j.prod.color);
            if (j.fromShelf) o.shelf = o.shelf.filter(function (q) { return q !== j.prod; });
            j.onPick();
            m.activity = 'Apporte « ' + j.prod.title + ' »'; o.dirty = true;
            goTo(m, j.to, function () {
              after(0.6, function () {
                var i = m.load.indexOf(j.prod.color); if (i >= 0) m.load.splice(i, 1);
                m.job = null; j.onDrop(m.def.name); m.busy = false; o.dirty = true;
              });
            });
          });
        });
      } else if (m.node !== m.def.home) {
        m.busy = true; m.activity = 'Range son chariot';
        goTo(m, m.def.home, function () { m.busy = false; m.activity = 'Attend une course'; o.dirty = true; });
      } else if (m.activity !== 'Attend une course') { m.activity = 'Attend une course'; o.dirty = true; }
    }

    // ----- Actions (depuis l'interface) -----
    function takeIdea() {
      var w = team.ecrivain, idea = o.ideas.shift();
      var p = makeProd(court(idea.sujet, 80), 'script');
      w.idea = true; o.dirty = true;
      after(1.8, function () { w.idea = false; });
      w.tasks.push({ kind: 'script', prod: p });
      log('Plume', 'Je prends l’idée suivante : « ' + idea.sujet + ' ».', p, 'sujet');
      wake(w);
    }
    o.addIdea = function (sujet) {
      sujet = String(sujet || '').trim();
      if (!sujet) return false;
      o.ideas.push({ id: o.key + '-i' + (++o.ideaSeq), sujet: sujet, at: Date.now() }); o.dirty = true;
      return true;
    };
    o.removeIdea = function (id) { o.ideas = o.ideas.filter(function (i) { return i.id !== id; }); o.dirty = true; };
    o.setRunning = function (v) {
      if (o.running === !!v) return;
      o.running = !!v; o.dirty = true;
      log(o.owner.name, v ? 'Production démarrée' : 'Production arrêtée', null, 'humain');
      if (v) Object.keys(team).forEach(function (id) { wake(team[id]); });
    };
    o.validate = function (p) {
      var to = p.stage === 'review1' ? ['ECp', team.son, 'voix', 'Script validé', 'Script remis à Écho'] : ['BZp', team.publieur, 'publication', 'Aperçu validé', 'Aperçu remis à Buzz'];
      p.stage = 'route'; log(o.owner.name, to[3] + ' : « ' + p.title + ' »', p, 'humain');
      o.jobs.unshift({ from: 'VAL', to: to[0], prod: p, fromShelf: true, onPick: function () { }, onDrop: function (lib) { p.stage = to[2]; p.since = Date.now(); to[1].tasks.push({ kind: to[2], prod: p }); wake(to[1]); log(lib, to[4], p, 'livraison'); } });
      o.dirty = true;
    };
    o.correct = function (p) {
      var back = p.stage === 'review1' ? ['PLp', team.ecrivain, 'script'] : ['RAp', team.monteur, 'montage'];
      log(o.owner.name, 'Corrections demandées : « ' + p.title + ' »', p, 'humain'); p.stage = 'route';
      o.jobs.unshift({ from: 'VAL', to: back[0], prod: p, fromShelf: true, onPick: function () { }, onDrop: function (lib) { p.stage = back[2]; back[1].tasks.push({ kind: 'reprise', prod: p }); wake(back[1]); log(lib, 'Dossier rendu pour correction', p, 'livraison'); } });
      o.dirty = true;
    };
    o.relaunch = function () {
      var m = team.monteur; if (!m.blocked) return;
      var p = m.blocked.prod; m.blocked = null;
      m.state = 'work'; m.activity = 'Relance le rendu « ' + p.title + ' »'; o.dirty = true;
      log(o.owner.name, 'Relance demandée', p, 'humain');
      log('Raccord', 'Je relance le rendu.', p);
      m.task = { kind: 'montage', prod: p };
      after(4, function () { m.task = null; finishTask(m, { kind: 'montage', prod: p }); }, true);
    };
    // Hors ligne : l'usine s'éteint et tout se fige ; à la connexion, tout reprend là où ça s'était arrêté.
    o.setOnline = function (v) {
      if (o.online === v) return;
      o.online = v; o.dirty = true;
      if (o.auto) o.running = v;
      log(o.owner.name, v ? 'Connecté · l’usine s’allume' : 'Déconnecté · l’usine s’éteint', null, 'info');
    };
    o.tick = function (dt) {
      if (!o.online) return;
      o.simT += dt; if (o.running) o.workT += dt;
      var due = o.timers.filter(function (x) { return !x.dead && x.at <= (x.work ? o.workT : o.simT); });
      o.timers = o.timers.filter(function (x) { return !x.dead && x.at > (x.work ? o.workT : o.simT); });
      due.forEach(function (x) { x.fn(); });
      moveAll(dt);
      think();
      if (o.auto && !o.real && o.simT > o.nextIdeaAt) {
        o.nextIdeaAt = o.simT + 40 + Math.random() * 20;
        if (o.prods.filter(function (p) { return p.stage !== 'coffre'; }).length < 4) o.addIdea(o.autoIdeas[o.autoIdx++ % o.autoIdeas.length]);
      }
    };
    o.reviews = function () { return o.shelf.filter(function (p) { return p.stage === 'review1' || p.stage === 'review2'; }); };
    o.counts = function () {
      var c = { work: 0, wait: o.reviews().length, err: 0 };
      if (o.real) Object.keys(o.realAg || {}).forEach(function (k) { var s = o.realAg[k].statut; if (s === 'travail') c.work++; if (s === 'bloque' || s === 'erreur') c.err++; });
      else Object.keys(team).forEach(function (k) { if (team[k].state === 'work' && o.running) c.work++; if (team[k].state === 'err') c.err++; });
      if (!o.online) c.work = 0;
      return c;
    };
    o.carrying = function (p) { var l = null; LIBRARIANS.forEach(function (d) { var m = team[d.id]; if (m.job && m.job.prod === p) l = m.def.name; }); return l; };

    // ----- Mode réel : les six agents sont de vraies sessions Claude Code (agents/supervisor.js) -----
    // L'usine perd ses données de démonstration. Les bibliothécaires transportent chaque dossier quand il change d'étape.
    o.real = false; o.realAg = {}; o.realSeen = {}; o.agSnap = null;
    o.goReal = function () {
      if (o.real) return;
      o.real = true; o.prods = []; o.shelf = []; o.logs = []; o.timers = []; o.jobs = []; o.errDone = true; o.archived = 0; o.realAg = {}; o.realSeen = {}; o.ideas = []; o.running = false;
      Object.keys(team).forEach(function (id) {
        var m = team[id];
        m.tasks = []; m.task = null; m.hold = null; m.load = []; m.blocked = null; m.busy = false; m.wait = null; m.job = null;
        m.state = 'idle'; m.idea = false; m.path = []; m.onArrive = null; m.seat = null; m.activity = 'Disponible';
        var q = N[m.def.home]; m.x = q[1]; m.y = q[2]; m.z = q[0] * FZ; m.node = m.def.home; m.face = q[3] || 'y';
      });
      o.dirty = true;
    };
    var STAY = { travail: 'work', attente: 'wait', bloque: 'err', erreur: 'err', pause: 'idle', interrompu: 'idle', dort: 'sleep' };
    function thinkReal(m) {
      var a = o.realAg[AGENT_OF[m.id]] || { statut: 'libre' };
      if (STAY[a.statut]) {
        if (m.node !== m.def.home) { m.busy = true; m.seat = null; m.state = 'idle'; goTo(m, m.def.home, function () { m.busy = false; o.dirty = true; }); return; }
        if (m.state !== STAY[a.statut]) { m.state = STAY[a.statut]; o.dirty = true; }
        return;
      }
      if (m.state !== 'idle') { m.state = 'idle'; o.dirty = true; }
      idle(m);
    }
    function prodById(id) { return o.prods.filter(function (p) { return p.id === id; })[0]; }
    function syncWorker(aid, a) {
      var w = team[MEMBER_OF[aid]];
      o.realAg[aid] = a;
      if (STAY[a.statut] && w.wait) { w.wait.dead = true; w.wait = null; if (!w.path.length) w.busy = false; }
      if (w.idea && a.statut !== 'travail') w.idea = false;
    }
    // Étape d'un dossier vue depuis un agent : en cours chez lui, en file devant lui, ou déjà transmis (null).
    function realStage(aid, a, t, current) {
      if (!current) return aid === 'raccord' ? (t.phase === 'corrections' ? 'att-corrections' : 'att-raccord') : ({ echo: 'valide', bobine: 'att-bobine', loupe: 'att-relecture', buzz: 'att-buzz' }[aid] || null);
      if (t.etat === 'valide') return t.transmis ? null : aid === 'raccord' ? (t.phase === 'rendu-final' || t.relu ? 'att-buzz' : 'att-relecture') : { plume: t.sansVoix ? 'att-raccord' : 'valide', echo: 'att-bobine', bobine: 'att-raccord', loupe: 'att-corrections', buzz: 'coffre' }[aid];
      if (aid === 'plume') return a.statut === 'attente' ? 'review1' : 'script';
      if (aid === 'echo') return 'voix';
      if (aid === 'bobine') return 'medias';
      if (aid === 'raccord') return a.statut === 'attente' ? 'review2' : t.phase === 'corrections' ? 'corrections' : 'montage';
      if (aid === 'loupe') return 'relecture';
      return 'publication';
    }
    // Chaque dossier prend l'étape de l'agent le plus avancé qui le tient ; un dossier transmis
    // que plus personne ne tient a fini la chaîne. Un changement d'étape fait rouler un chariot.
    // Écho et Bobine travaillent en même temps sur un dossier (snap.jonctions : ce que chacun a déjà livré).
    // Il est montré chez Écho tant qu'elle y travaille, puis chez Bobine. Les tokens des deux s'additionnent (k : neufs ou poids).
    function duo(ags, j, tid) {
      function chez(aid) { var t = ags[aid].tache; return !!(!j[aid] && t && t.id === tid); }
      function part(aid, k) { return j[aid] ? (j[aid].cumul[k] || 0) - (j.cumul[k] || 0) : chez(aid) && ags[aid].tache.mesure ? ags[aid].tache.mesure[k] || 0 : 0; }
      function total(k) { return (j.cumul[k] || 0) + part('echo', k) + part('bobine', k); }
      return { st: chez('echo') ? 'voix' : chez('bobine') ? 'medias' : j.echo ? 'att-bobine' : 'valide', deux: chez('echo') && chez('bobine'), tokens: total('neufs'), poids: total('poids') };
    }
    function somme(t, k) { return ((t.cumul && t.cumul[k]) || 0) + ((t.mesure && t.mesure[k]) || 0); }
    function syncProds(ags) {
      var found = {}, jonctions = (o.agSnap && o.agSnap.jonctions) || {};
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
        var f = found[tid], d = jonctions[tid] ? duo(ags, jonctions[tid], tid) : null, st = d ? d.st : f.st || 'coffre', t = f.t, p = prodById('real-' + tid);
        if (!p) { p = makeProd(intitule(t), st); p.id = 'real-' + tid; p.real = true; p.since = t.debutA || Date.now(); }
        p.title = intitule(t) || p.title; p.dossier = t.dossier || p.dossier || '';
        p.final = st === 'montage' && t.phase === 'rendu-final';
        p.deux = !!(d && d.deux);
        p.direct = !!t.sansVoix;
        p.rendu = p.final ? ags.raccord.rendu : null;
        p.tokens = d ? d.tokens : somme(t, 'neufs');
        p.poids = d ? d.poids : somme(t, 'poids');
        if (st === 'review1' || st === 'review2') { p.validAgent = st === 'review1' ? 'plume' : 'raccord'; p.valid = (ags[p.validAgent] && ags[p.validAgent].validation) || null; }
        else { p.validAgent = null; p.valid = null; }
        if (p.rs === undefined) {
          p.rs = st; p.stage = st;
          if (st === 'review1' || st === 'review2') o.shelf.push(p);
          if (st === 'coffre') o.archived++;
        } else if (p.rs !== st) { var from = p.rs; p.rs = st; p.since = Date.now(); travel(p, from, st); }
      });
    }
    function travel(p, from, to) {
      var a = STN[from] || 'VAL', b = STN[to] || 'VAL', fromShelf = from === 'review1' || from === 'review2';
      var arrive = function (lib) {
        p.stage = to;
        if (to === 'review1' || to === 'review2') toShelf(p, to, lib || 'Navette', to === 'review1' ? 'Script posé sur l’étagère des validations' : 'Aperçu posé sur l’étagère des validations');
        else if (to === 'coffre') { o.archived++; log(lib || 'Navette', 'Vidéo glissée dans le tube du coffre', p, 'livraison'); tell('ship', p); }
        else if (DROP[to]) log(lib || 'Navette', (p.direct && from !== 'review2' && DROP_DIRECT[to]) || DROP[to], p, 'livraison');
        o.dirty = true;
      };
      if (a === b) { if (fromShelf) o.shelf = o.shelf.filter(function (q) { return q !== p; }); arrive(); return; }
      var job = { from: a, to: b, prod: p, fromShelf: fromShelf, onPick: function () { }, onDrop: arrive };
      // Le poste qui vient de finir garde le dossier en main jusqu'au passage du chariot.
      var m = HOLDER[from] && team[HOLDER[from]];
      if (m && !m.hold) { m.hold = p.color; job.onPick = function () { m.hold = null; o.dirty = true; }; }
      p.stage = 'route';
      o.jobs.push(job);
      o.dirty = true;
    }
    o.syncReal = function (snap) {
      if (!o.real || !snap || !snap.agents) return;
      o.agSnap = snap;
      o.running = snap.production === 'marche';
      REAL_IDS.forEach(function (aid) { if (snap.agents[aid]) syncWorker(aid, snap.agents[aid]); });
      syncProds(snap.agents);
      o.dirty = true;
    };

    // Point de départ propre à chaque usine.
    if (cfg.seed) cfg.seed(o, {
      shelf: function (title, stage) { var p = makeProd(title, stage); o.shelf.push(p); autoValidate(p); return p; },
      task: function (id, kind, title) { var p = makeProd(title, kind); team[id].tasks.push({ kind: kind, prod: p }); return p; },
      sit: function (id, seat, sec, label) { var m = team[id], q = N[seat]; m.x = q[1]; m.y = q[2]; m.z = q[0] * FZ; m.node = seat; m.face = q[3] || m.face; m.seat = seat; m.busy = true; m.activity = label; m.wait = after(sec, function () { m.wait = null; m.busy = false; }); },
      idea: function (s) { o.addIdea(s); },
      log: log
    });
    return o;
  }

  // ---------- Dessin de l'usine (plan en vue éclatée) ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var U = 24, LOX = 130 * U / 29, LOY = 215 * U / 29;
  var GEO = (function () {
    var k0 = G.make(U, 0, 0), b0 = k0.floorBox(0), b1 = k0.floorBox(1);
    var x0 = Math.min(b0[0], b1[0]) - 230, y0 = b1[1] - 70;
    return { OX: -x0, OY: -y0, W: Math.max(b0[2], b1[2]) - x0 + 60, H: b0[3] - y0 + 50 };
  })();

  // opt : { onMember(id), onShelf(), onIdeas() }
  function view(box, o, opt) {
    var k = null, sig = null, q, mem, over, hits, els, sigs, layers;
    function shelfColors() { return o.shelf.map(function (p) { return p.color; }); }
    function build() {
      k = G.make(U, GEO.OX, GEO.OY, o.owner.color, { night: !o.online });
      var st = { shelf: shelfColors(), archived: o.archived, running: o.running };
      var fl = [k.floor(0, st), k.floor(1, st)];
      layers = [[], []];
      var h = '';
      fl.forEach(function (F, f) {
        var base = f ? 4000 : 1;
        h += '<div class="lyr f' + f + '" style="z-index:' + base + '">' + VOX.html(F.base) +
          k.decals.sols.filter(function (s) { return s[2] === f; }).map(function (s) { return '<div class="dec sign floor-sign" style="' + s[0] + '">' + s[1] + '</div>'; }).join('') +
          (f ? '<div class="dec sign" style="' + k.decals.sujets + ';width:149px;text-align:center;font-size:15px;color:#3b2410">SUJETS</div>' : '') + '</div>';
        var boxes = VOX.sortBoxes(F.groups.map(function (g) { g.box.g = g; return g.box; }));
        boxes.forEach(function (b, i) {
          var g = b.g; g.z = (f ? 5000 : 100) + i * 20 + 10; g.sp = VOX.spans(g.box);
          layers[f].push(g);
          h += '<div class="lyr f' + f + '" style="z-index:' + g.z + '">' + VOX.html(g.faces) + '</div>';
        });
        if (!f) h += '<div class="lyr f0" style="z-index:2900">' +
          '<div class="dec sign" style="' + k.decals.valider + ';width:58px;text-align:center;font-size:11px;line-height:17px;color:#2a1a00">À VALIDER</div>' +
          '<div class="dec sign" data-arch style="' + k.decals.archives + ';width:115px;text-align:center;font-size:11px;color:#e8e4ff"></div>' +
          '<div class="dec sign" style="' + k.decals.cafe + ';width:82px;text-align:center;font-size:17px;line-height:26px;color:#ffb3d6;text-shadow:0 0 8px #ff5d9e">CAFÉ</div>' +
          '<div class="dec" data-board style="' + k.decals.idees + ';width:96px;height:57px;padding:4px 6px;font:800 7.5px/1.25 var(--f-ui);color:#1a1233"></div></div>';
      });
      // Gaine de l'ascenseur et repères verticaux de la vue éclatée.
      var guides = [[G.PLAN.W, G.PLAN.D], [0, G.PLAN.D], [G.PLAN.W, 0]].map(function (c) { var a = k.P(c[0], c[1], -0.7), b = k.P(c[0], c[1], FZ - 0.7); return '<line x1="' + a[0].toFixed(0) + '" y1="' + a[1].toFixed(0) + '" x2="' + b[0].toFixed(0) + '" y2="' + b[1].toFixed(0) + '"/>'; }).join('');
      h += '<div class="lyr fx" style="z-index:3000">' + VOX.html(k.shaft()) + '<svg class="guides" width="' + GEO.W + '" height="' + GEO.H + '">' + guides + '</svg></div>';
      var t0 = k.P(0, G.PLAN.D, 0), t1 = k.P(0, G.PLAN.D, FZ);
      h += '<div data-members></div>' +
        '<div data-over class="lyr" style="z-index:9000">' +
          '<div class="floor-tag" style="left:' + (t1[0] - 24).toFixed(0) + 'px;top:' + (t1[1] - 30).toFixed(0) + 'px"><b>Étage</b><span>Production</span></div>' +
          '<div class="floor-tag" style="left:' + (t0[0] - 24).toFixed(0) + 'px;top:' + (t0[1] - 30).toFixed(0) + 'px"><b>Rez-de-chaussée</b><span>Accueil et logistique</span></div>' +
        '</div>' +
        '<div data-hits class="lyr" style="z-index:9100"></div>';
      box.innerHTML = h;
      q = function (s) { return box.querySelector(s); };
      mem = q('[data-members]'); over = q('[data-over]'); hits = q('[data-hits]');
      els = { members: {}, hits: {}, bubbles: {}, compteurs: {} }; sigs = {};
      var sb = k.screenBox([[1.4, 0.1, 0], [5.8, 1.1, 0], [1.4, 1.1, 4.0], [5.8, 0.1, 4.0], [5.8, 1.1, 0]], 0);
      hits.insertAdjacentHTML('beforeend', '<button class="hit f0" data-shelfhit aria-label="Validations en attente" style="pointer-events:auto;border-radius:12px;left:' + (sb[0] - 6) + 'px;top:' + (sb[1] - 6) + 'px;width:' + (sb[2] - sb[0] + 12) + 'px;height:' + (sb[3] - sb[1] + 12) + 'px"><span class="tip paper">Validations en attente</span></button>');
      var bb = k.screenBox([[6.15, 15.0, 1.4], [6.4, 19.0, 1.4], [6.15, 15.0, 3.8], [6.4, 19.0, 3.8]], 0);
      hits.insertAdjacentHTML('beforeend', '<button class="hit f0" data-boardhit aria-label="Idées à produire" style="pointer-events:auto;border-radius:10px;left:' + (bb[0] - 6) + 'px;top:' + (bb[1] - 6) + 'px;width:' + (bb[2] - bb[0] + 12) + 'px;height:' + (bb[3] - bb[1] + 12) + 'px"><span class="tip paper">Idées à produire</span></button>');
      q('[data-shelfhit]').addEventListener('click', function () { if (opt.onShelf) opt.onShelf(); });
      q('[data-boardhit]').addEventListener('click', function () { if (opt.onIdeas) opt.onIdeas(); });
      var sc = k.P(3.6, 0.6, 4.6);
      over.insertAdjacentHTML('beforeend', '<div class="ov count f0" data-count style="left:' + Math.round(sc[0]) + 'px;top:' + Math.round(sc[1]) + 'px"></div>');
      Object.keys(o.team).forEach(function (id) {
        var m = o.team[id];
        var d = document.createElement('div'); d.className = 'member'; mem.appendChild(d); els.members[id] = d;
        var b = document.createElement('button'); b.className = 'ag'; b.style.pointerEvents = 'auto';
        b.setAttribute('aria-label', m.def.name + ', ' + m.def.role);
        b.innerHTML = '<span class="tip paper"></span>';
        b.addEventListener('click', function () { if (opt.onMember) opt.onMember(id); });
        hits.appendChild(b); els.hits[id] = b;
        var bu = document.createElement('div'); bu.className = 'bubble'; over.appendChild(bu); els.bubbles[id] = bu;
        var co = document.createElement('div'); co.className = 'compteur'; over.appendChild(co); els.compteurs[id] = co;
      });
    }
    var sel = null, lastBoard = null, lastArch = null;
    function ideas() { return o.real ? ((o.agSnap && o.agSnap.idees) || []) : o.ideas; }
    function draw(t) {
      var s = [o.online, o.owner.color, shelfColors().join(','), o.running].join('|');
      if (s !== sig) { sig = s; build(); lastBoard = null; lastArch = null; }
      var waiting = o.reviews().length, cnt = q('[data-count]');
      if (cnt.textContent !== String(waiting)) { cnt.textContent = waiting; cnt.classList.remove('bump'); void cnt.offsetWidth; cnt.classList.add('bump'); }
      cnt.style.display = waiting ? '' : 'none';
      var arch = 'ARCHIVES · ' + o.archived; if (arch !== lastArch) { lastArch = arch; q('[data-arch]').textContent = arch; }
      var list = ideas(), bd = '<div style="font-size:9px;color:#6b5fb0">IDÉES · ' + list.length + '</div>' + list.slice(0, 3).map(function (i) { return '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">• ' + esc(i.sujet) + '</div>'; }).join('');
      if (bd !== lastBoard) { lastBoard = bd; q('[data-board]').innerHTML = bd; }
      // Personnages. Deux personnages trop proches s'écartent un peu à l'affichage (ils ne se grimpent plus dessus),
      // et l'ordre de dessin suit la profondeur : devant les meubles qu'ils ont derrière eux, et devant les personnages plus au fond.
      var ids = Object.keys(o.team), pos = {};
      ids.forEach(function (id) { var m = o.team[id]; pos[id] = { x: m.x, y: m.y, f: m.ride ? -1 : (m.z > FZ / 2 ? 1 : 0) }; });
      for (var it = 0; it < 2; it++) ids.forEach(function (a, i) {
        ids.slice(i + 1).forEach(function (b) {
          var p = pos[a], q = pos[b]; if (p.f < 0 || p.f !== q.f) return;
          var dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), need = 1.7;
          if (d >= need) return;
          if (d < 1e-3) { dx = 0.7; dy = -0.7; d = 1; }
          var push = Math.min(0.55, (need - d) / 2);
          p.x -= dx / d * push; p.y -= dy / d * push; q.x += dx / d * push; q.y += dy / d * push;
        });
      });
      var zs = {}, scr = {};
      ids.forEach(function (id) {
        var m = o.team[id], el = els.members[id], P0 = pos[id];
        var asleep = !o.online, walking = m.path.length > 0 && !asleep && !m.ride;
        var vis = asleep ? 'sleep' : m.state === 'wait' ? 'idle' : (m.state === 'work' && !o.running && !o.real) ? 'idle' : m.state;
        var step = walking && m.stepOn;
        var key = [m.face, vis, m.load.join(), m.hold, m.idea, step, sel === id, m.ride].join('|');
        var S = k.local(LOX, LOY);
        var pr = k.person(S, 0, 0, { role: m.def.biblio ? 'biblio' : id, tint: m.def.tint, cart: m.def.cart, face: m.face, state: vis, load: m.load, hold: m.hold, idea: m.idea && !asleep, step: step, sel: sel === id, lift: m.ride });
        if (key !== sigs[id]) { sigs[id] = key; el.innerHTML = VOX.html(VOX.render([S])); }
        var p = k.P(P0.x, P0.y, m.z);
        var bob = asleep ? 0 : walking ? -Math.abs(Math.sin(t * 9)) * 2.4 : (vis === 'work' ? -Math.abs(Math.sin(t * 5)) * 1.2 : 0);
        var left = p[0] - LOX, top = p[1] - LOY + bob;
        el.style.transform = 'translate(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px)';
        var fc = P0.f < 0 ? 'fx' : 'f' + P0.f;
        if (el.className !== 'member ' + fc) el.className = 'member ' + fc;
        var z;
        if (m.ride) z = 3500;
        else {
          var f = P0.f, r = 1.0, pb = { x: P0.x - r, y: P0.y - r, z: m.z, w: 2 * r, d: 2 * r, h: 2.6, o: {} }, ps = VOX.spans(pb), maxI = -1;
          layers[f].forEach(function (g, i) { if (VOX.overlap(g.sp, ps) && VOX.before(g.box, pb)) maxI = Math.max(maxI, i); });
          z = (f ? 5000 : 100) + (maxI + 1) * 20;
        }
        zs[id] = z; scr[id] = { l: left + pr.bbox[0], t: top + pr.bbox[1], r: left + pr.bbox[2], b: top + pr.bbox[3] };
        var hb = els.hits[id], b = pr.bbox;
        if (hb.className !== 'ag ' + fc) hb.className = 'ag ' + fc;
        hb.style.left = (left + b[0] - 4).toFixed(0) + 'px'; hb.style.top = (top + b[1] - 4).toFixed(0) + 'px';
        hb.style.width = (b[2] - b[0] + 8).toFixed(0) + 'px'; hb.style.height = (b[3] - b[1] + 8).toFixed(0) + 'px';
        // Agent réel au travail : ses mesures au-dessus de sa tête et dans l'infobulle.
        var ra = o.real && !asleep && o.realAg[AGENT_OF[id]], me = ra && ra.statut === 'travail' && ra.tache && ra.tache.mesure;
        var tip = m.def.name + ' · ' + (asleep ? 'Usine éteinte' : me ? AGT[AGENT_OF[id]].verb + ' · ' + AGENTS.mesure(me) : m.activity);
        if (hb.firstChild.textContent !== tip) hb.firstChild.textContent = tip;
        var bu = els.bubbles[id];
        bu.style.left = (left + pr.head[0]).toFixed(0) + 'px'; bu.style.top = (top + pr.head[1]).toFixed(0) + 'px';
        var bc = 'bubble ' + fc + (asleep || vis === 'sleep' ? ' on zz' : m.state === 'wait' ? ' on bang' : vis === 'work' ? ' on' : '');
        if (bu.className !== bc) bu.className = bc;
        var co = els.compteurs[id], ct = me ? AGENTS.nb(me.neufs) + ' · ' + AGENTS.duree(me.ms) : '', cc = 'compteur ' + fc + (me ? ' on' : '');
        if (co.textContent !== ct) co.textContent = ct;
        if (co.className !== cc) co.className = cc;
        co.style.left = bu.style.left; co.style.top = bu.style.top;
      });
      // Entre personnages qui se recouvrent à l'écran : celui de devant est dessiné au-dessus.
      ids.filter(function (id) { return pos[id].f >= 0; }).sort(function (a, b) { return (pos[a].x + pos[a].y) - (pos[b].x + pos[b].y); }).forEach(function (id, i, l) {
        for (var j = 0; j < i; j++) {
          var e = l[j], A = scr[id], E = scr[e];
          if (pos[e].f === pos[id].f && A.l < E.r && E.l < A.r && A.t < E.b && E.t < A.b && zs[id] <= zs[e]) zs[id] = zs[e] + 1;
        }
      });
      ids.forEach(function (id) { els.members[id].style.zIndex = zs[id]; });
    }
    function showFloor(f) { box.classList.remove('show-0', 'show-1', 'show-all'); box.classList.add('show-' + f); }
    return { draw: draw, show: showFloor, select: function (id) { sel = id; }, kit: function () { return k; }, floorOf: function (id) { var m = o.team[id]; return m && m.z > FZ / 2 ? 1 : 0; } };
  }

  // ---------- Écran d'une usine : plan, commande de production, tableau de bord ----------
  var DOT = { work: '#5cc8ff', err: '#ff6b6b', wait: '#ffc23d', idle: '#8a82c4', sleep: '#6b62a8', pause: '#8a82c4' };
  var AGT = {
    plume: { verb: 'Écrit le script', idle: 'Attend la prochaine idée' },
    echo: { verb: 'Enregistre la voix et l’aligne', idle: 'Attend un script validé' },
    bobine: { verb: 'Cherche les médias', idle: 'Attend un script validé' },
    raccord: { verb: 'Monte la vidéo', idle: 'Attend la voix et les médias' },
    loupe: { verb: 'Relit le montage', idle: 'Attend un montage à relire' },
    buzz: { verb: 'Rédige le kit de publication', idle: 'Attend une vidéo finale' }
  };

  // hooks : { back(), toast(msg) }
  function detail(root, o, hooks) {
    var theirs = !o.me, ui = { mode: 'team', sel: null }, last = { head: '', body: '', foot: '', bar: '' }, seen = {}, lastPanel = -1, lastTick = 0;
    root.innerHTML =
      '<div class="vp" data-vp><div class="world" data-world style="width:' + GEO.W + 'px;height:' + GEO.H + 'px"></div></div>' +
      '<header class="topbar env" style="right:380px">' +
        '<div class="tb-l"><button class="btn small" data-back><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg>Shorts</button>' +
          '<span class="sq" data-col style="width:14px;height:14px;background:' + o.owner.color + '"></span>' +
          '<div><div class="eyebrow" data-sub></div><h1 class="h-env">' + (theirs ? 'Usine de ' + esc(o.owner.name) : 'Mon usine') + '</h1></div></div>' +
        '<div class="seg" role="group" aria-label="Étages" data-nodrag>' +
          '<button class="on" data-floor="1">Étage</button><button data-floor="0">Rez-de-chaussée</button><button data-floor="all">Tout</button></div>' +
      '</header>' +
      '<div class="chunk zoombar" style="left:20px;transform:none" data-nodrag><button class="btn small mini" data-zoom="-1" aria-label="Dézoomer">−</button><button class="btn small mini" data-zoom="1" aria-label="Zoomer">+</button></div>' +
      '<div class="prodbar" data-bar data-nodrag></div>' +
      '<aside class="panel" data-panel><div class="p-head" data-head></div><div class="p-body" data-body></div><div class="p-foot" data-foot></div></aside>';
    var q = function (s) { return root.querySelector(s); };
    var v = view(q('[data-world]'), o, {
      onMember: function (id) { if (cam.dragged()) return; setUi({ mode: 'member', sel: id }); },
      onShelf: function () { if (cam.dragged()) return; setUi({ mode: 'shelf' }); },
      onIdeas: function () { if (cam.dragged()) return; setUi({ mode: 'ideas' }); }
    });
    var cam = CAMERA.attach(q('[data-vp]'), q('[data-world]'), { w: GEO.W, h: GEO.H, min: 0.35, max: 1.8, area: function () { var S = window.STAGE || { w: 1440, h: 900 }; return [20, 84, S.w - 420, S.h - 184]; } });
    v.draw(0);
    var floorSel = '1';
    function showFloor(f, anim) {
      floorSel = String(f);
      root.classList.toggle('all-floors', floorSel === 'all'); // les étiquettes d'étage ne servent qu'en vue complète
      v.show(floorSel); // un seul étage à l'écran, sauf en vue complète
      Array.prototype.forEach.call(root.querySelectorAll('[data-floor]'), function (b) { b.classList.toggle('on', b.getAttribute('data-floor') === floorSel); });
      if (f === 'all') cam.fit(anim); else cam.show(v.kit().floorBox(+f), null, anim);
    }
    showFloor(1, false);
    // La fenêtre change de taille : on recadre l'étage affiché.
    var vpEl = q('[data-vp]');
    window.addEventListener('stage-resize', function onResize() { if (!root.contains(vpEl)) { window.removeEventListener('stage-resize', onResize); return; } showFloor(floorSel === 'all' ? 'all' : +floorSel, false); });
    Array.prototype.forEach.call(root.querySelectorAll('[data-floor]'), function (b) { b.addEventListener('click', function () { var f = b.getAttribute('data-floor'); showFloor(f === 'all' ? 'all' : +f, true); }); });
    Array.prototype.forEach.call(root.querySelectorAll('[data-zoom]'), function (b) { b.addEventListener('click', function () { cam.zoom(+b.getAttribute('data-zoom') > 0 ? 1.25 : 0.8); }); });
    q('[data-back]').addEventListener('click', hooks.back);
    function setUi(u) {
      ui = u; v.select(u.mode === 'member' ? u.sel : null); o.dirty = true; last.head = last.body = last.foot = ''; panel(true);
      if (u.mode === 'member' && floorSel !== 'all') { var f = v.floorOf(u.sel); if (String(f) !== floorSel) showFloor(f, true); }
      if (u.mode === 'shelf' && floorSel === '1') showFloor(0, true);
    }

    // ----- Données -----
    var AP = window.AGENTS && AGENTS.api;
    var real = function () { return o.real && !theirs; };
    function snap() { return o.agSnap || {}; }
    function ag(aid) { return (snap().agents || {})[aid] || { statut: 'libre', journal: [], file: [] }; }
    function ideas() { return o.real ? (snap().idees || []) : o.ideas; }
    function act(promise, done) {
      promise.then(function (r) { if (r && r.ok === false && r.erreur) hooks.toast(r.erreur); else if (done) done(r); })
        .catch(function (e) { hooks.toast('Erreur : ' + e.message); });
    }
    function memberName(aid) { return o.team[MEMBER_OF[aid]].def.name; }
    // Ce que fait un agent, en une phrase, et la précision qui va avec.
    function taskLine(m) {
      if (!o.online) return { main: 'Usine éteinte', sub: '', st: 'sleep' };
      if (m.def.biblio) return { main: m.job ? m.activity : 'Attend une course', sub: m.job ? 'Chariot de ' + m.def.name : '', st: m.job ? 'work' : 'idle' };
      if (real()) {
        var aid = AGENT_OF[m.id], a = ag(aid), title = a.tache ? intitule(a.tache) : '';
        var lastMsg = (a.journal || []).filter(function (l) { return l.genre === 'journal'; }).slice(-1)[0];
        if (a.statut === 'travail' && a.rendu) return { main: 'Vidéo validée' + (title ? ' : « ' + title + ' »' : ''), sub: AGENTS.rendu(a.rendu), st: 'work' };
        if (a.statut === 'travail') return { main: (aid === 'raccord' && a.tache && a.tache.phase === 'rendu-final' ? 'Fait le rendu final' : aid === 'raccord' && a.tache && a.tache.phase === 'retouche' ? 'Retouche la vidéo' : aid === 'raccord' && a.tache && a.tache.phase === 'corrections' ? 'Applique la relecture de Loupe' : AGT[aid].verb) + (title ? ' « ' + title + ' »' : ''), sub: lastMsg ? lastMsg.texte : 'Se met au travail…', st: 'work', since: a.tache && a.tache.debutA };
        if (a.statut === 'attente') return { main: 'Attend votre validation ' + (aid === 'plume' ? 'du script' : 'de l’aperçu'), sub: title, st: 'wait' };
        if (a.statut === 'bloque') return { main: (a.questions || []).length ? 'Vous pose une question' : 'A besoin de votre réponse', sub: a.blocage || '', st: 'err', pill: (a.questions || []).length ? 'Question' : '' };
        if (a.statut === 'erreur') return { main: 'S’est arrêté sur une erreur', sub: a.erreur || '', st: 'err' };
        if (a.statut === 'pause' || a.statut === 'interrompu') return { main: 'En pause · reprend au démarrage', sub: title, st: 'pause' };
        if (a.statut === 'dort') return { main: a.seuil ? 'Votre seuil de limite est atteint' : 'Limite de l’abonnement atteinte', sub: a.repriseA ? 'Reprise vers ' + hhmm(a.repriseA) : '', st: 'sleep' };
        var f = (a.file || [])[0];
        if (a.limite && f) return { main: 'Attend la remise à zéro de la limite, vers ' + hhmm(a.limite.repriseA), sub: intitule(f), st: 'wait', pill: 'Retenu' };
        return { main: f ? 'Dossier en attente : « ' + intitule(f) + ' »' : AGT[aid].idle, sub: f && !o.running ? 'Démarrez la production pour qu’il s’y mette' : '', st: 'idle' };
      }
      if (m.state === 'err') return { main: 'Bloqué', sub: m.activity, st: 'err' };
      if (m.task && !o.running) return { main: 'En pause · reprend au démarrage', sub: m.activity, st: 'pause' };
      if (m.state === 'work') return { main: m.activity, sub: '', st: 'work' };
      if (m.hold) return { main: 'Attend un bibliothécaire', sub: 'Dossier prêt à partir', st: 'wait' };
      return { main: m.activity, sub: m.tasks.length ? m.tasks.length + (m.tasks.length > 1 ? ' dossiers en attente' : ' dossier en attente') : '', st: 'idle' };
    }
    function pill(st, txt) { return '<span class="pill st-' + st + '">' + esc(txt) + '</span>'; }
    var ST_TXT = { work: 'Au travail', wait: 'Vous attend', err: 'Besoin d’aide', idle: 'Disponible', sleep: 'En pause', pause: 'En pause' };

    // ----- Commande de production (au centre, en bas du plan) -----
    function bar() {
      var list = ideas(), c = o.counts(), running = o.running, h;
      var block = real() && window.AGENTS ? AGENTS.blocker(snap()) : '';
      var info = (c.wait ? c.wait + (c.wait > 1 ? ' validations vous attendent' : ' validation vous attend') + (c.work ? ' · ' + c.work + ' au travail' : '') : running ? (c.work ? c.work + ' au travail' : 'Tout le monde est prêt') : 'Les agents attendent votre signal') + ' · ' + list.length + ' idée' + (list.length > 1 ? 's' : '') + ' en attente';
      if (!o.online) h = '<span class="led off"></span><div class="pb-t"><b>Usine éteinte</b><span>' + esc(o.owner.name) + ' est hors ligne</span></div>';
      else if (theirs) h = '<span class="led ' + (running ? 'on' : 'off') + '"></span><div class="pb-t"><b>Production ' + (running ? 'en marche' : 'à l’arrêt') + '</b><span>Pilotée par ' + esc(o.owner.name) + '</span></div>';
      else h = '<span class="led ' + (running ? 'on' : 'off') + '"></span><div class="pb-t"><b>Production ' + (running ? 'en marche' : 'à l’arrêt') + '</b><span>' + esc(block || info) + '</span></div>' +
        '<button class="btn small" data-ideasbtn>Idées · ' + list.length + '</button>' +
        (running ? '<button class="btn stop" data-run="0"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="2" width="10" height="10" rx="1.5" fill="currentColor"/></svg>Arrêter</button>'
          : '<button class="btn go" data-run="1"' + (block ? ' disabled' : '') + '><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9.5-5.5z" fill="currentColor"/></svg>Démarrer</button>');
      if (h === last.bar) return;
      var el = q('[data-bar]'); el.classList.toggle('running', running && o.online);
      last.bar = h; el.innerHTML = h;
      var rb = el.querySelector('[data-run]');
      if (rb) rb.addEventListener('click', function () {
        var on = rb.getAttribute('data-run') === '1';
        if (real() && AP) act(AP.production(on), function () { hooks.toast(on ? 'Production démarrée : les agents se mettent au travail' : 'Production arrêtée : chacun s’arrête où il en est'); });
        else { o.setRunning(on); hooks.toast(on ? 'Production démarrée' : 'Production arrêtée'); }
      });
      var ib = el.querySelector('[data-ideasbtn]'); if (ib) ib.addEventListener('click', function () { setUi({ mode: 'ideas' }); });
    }

    // Tokens et durée d'une action ou d'un groupe. « ≈ » : réponse partagée entre plusieurs actions.
    function mesures(l) {
      var tk = 0, ms = 0, env = false, cours = false;
      l.forEach(function (a) { var x = a.l || {}; tk += x.tk || 0; ms += x.ms || 0; env = env || x.env; cours = cours || x.enCours; });
      if (!tk && !ms && !cours) return '';
      return '<em class="mes" title="Tokens lus pour la première fois ou écrits, et durée">' + (tk ? (env && l.length === 1 ? '≈ ' : '') + AGENTS.nb(tk) + ' tk' : '') + (cours ? (tk ? ' · ' : '') + 'en cours' : ms ? (tk ? ' · ' : '') + (ms < 1000 ? '< 1 s' : AGENTS.duree(ms)) : '') + '</em>';
    }
    // Action refusée : ce que l'agent demandait et pourquoi, au clic sur « i ».
    function refusee(it, cls) {
      var r = it.l.refus;
      return '<div class="msg them k-alerte' + cls + '"><details class="b refus" data-open="refus-' + it.key + '"><summary><span>' + esc(it.msg) + '</span><span class="info" title="Voir ce qui a été refusé">i</span></summary>' +
        '<dl><dt>' + esc(r.outil) + ' demandée</dt><dd class="brut">' + esc(r.demande) + '</dd><dt>Pourquoi ce refus</dt><dd>' + esc(r.pourquoi) + '</dd>' + (r.detail ? '<dt>Message de Claude Code</dt><dd>' + esc(r.detail) + '</dd>' : '') + '</dl></details><time>' + it.t + '</time></div>';
    }

    // Texte long : le début, puis « Voir plus » pour le lire en entier. Le panneau garde les plis ouverts (data-open).
    function pli(cle, texte) {
      texte = String(texte);
      var debut = texte.split('\n').slice(0, 8).join('\n');
      if (debut.length > 400) debut = debut.slice(0, 400).replace(/\s+\S*$/, '');
      if (texte.length - debut.length < 40) return esc(texte);
      return '<details class="pli" data-open="pli-' + esc(cle) + '"><summary><span class="pli-d">' + esc(debut) + '… </span><span class="pli-b"></span></summary><div>' + esc(texte) + '</div></details>';
    }

    // ----- Fil de discussion d'un agent -----
    function thread(m) {
      var items = [];
      if (real() && !m.def.biblio) {
        (ag(AGENT_OF[m.id]).journal || []).forEach(function (l) { items.push({ key: 'n' + l.n, t: l.t, kind: l.genre || 'info', msg: l.texte + (l.fois > 1 ? ' (' + l.fois + ' fois)' : ''), l: l }); });
      } else {
        o.logs.forEach(function (l) { if (l.who === m.def.name || (l.kind === 'humain' && l.prod && involves(m, l.prod))) items.push({ key: 's' + l.id, t: l.t, kind: l.kind || 'journal', msg: l.msg }); });
      }
      items = items.slice(-240);
      var out = [], acts = [];
      function flush() {
        if (!acts.length) return;
        var k0 = acts[0].key, lastA = acts[acts.length - 1];
        out.push('<details class="acts' + (seen[k0] ? '' : ' new') + '" data-open="' + k0 + '"><summary><span class="gear"></span><span class="sum-t">' + acts.length + ' action' + (acts.length > 1 ? 's' : '') + ' · ' + esc(court(lastA.msg, 160)) + '</span>' + mesures(acts) + '</summary>' +
          acts.map(function (a) { return '<div class="act-l"><b>' + a.t + '</b><span>' + pli(a.key, a.msg) + '</span>' + mesures([a]) + '</div>'; }).join('') + '</details>');
        acts.forEach(function (a) { seen[a.key] = 1; });
        acts = [];
      }
      items.forEach(function (it) {
        if (it.kind === 'auto') { acts.push(it); return; }
        flush();
        var isNew = !seen[it.key]; seen[it.key] = 1;
        var cls = isNew ? ' new' : '';
        if (it.l && it.l.refus) out.push(refusee(it, cls));
        else if (it.kind === 'humain') out.push('<div class="msg me' + cls + '"><div class="b">' + pli(it.key, it.msg) + '</div><time>' + it.t + ' · vous</time></div>');
        else if (it.kind === 'sujet') out.push('<div class="sys' + cls + '"><span>' + pli(it.key, it.msg) + '</span></div>');
        else if (it.kind === 'livraison' || it.kind === 'info') out.push('<div class="note' + cls + '"><span class="ok"></span><span>' + pli(it.key, it.msg) + '</span><time>' + it.t + '</time></div>');
        else out.push('<div class="msg them k-' + esc(it.kind) + cls + '"><div class="b">' + (it.kind === 'validation' ? '<b>Demande de validation</b><br>' : it.kind === 'question' ? '<b>Question pour vous</b><br>' : it.kind === 'reponse' ? '<b>Réponse à votre question</b><br>' : '') + pli(it.key, it.msg) + '</div><time>' + it.t + (it.kind === 'reponse' ? ' ' + mesures([it]) : '') + '</time></div>');
      });
      flush();
      return out.length ? out.join('') : '<div class="empty">Rien pour l’instant. ' + esc(m.def.name) + ' écrira ici ce qu’il fait.</div>';
    }
    function involves(m, prodId) { return o.logs.some(function (l) { return l.prod === prodId && l.who === m.def.name; }); }

    // ----- Carte d'une production : où en est-elle ? -----
    function prodCard(p) {
      var idx = p.stage === 'route' ? (p.lastIdx || 0) : (p.final ? 7 : STEP_OF[p.stage] || 0);
      if (p.stage !== 'route') p.lastIdx = idx;
      // Sans voix, les étapes Voix et Médias n'existent pas.
      var pas = p.direct ? STEPS.filter(function (s) { return s !== 'Voix' && s !== 'Médias'; }) : STEPS;
      idx = Math.max(0, pas.indexOf(STEPS[idx]));
      var who = p.stage === 'route' ? (o.carrying(p) ? o.carrying(p) + ' transporte le dossier' : 'En attente d’un chariot') : p.final ? (p.rendu ? AGENTS.rendu(p.rendu) : 'Raccord fait le rendu final') : p.deux ? 'Écho enregistre la voix, Bobine cherche les médias' : (p.direct && DIRECT[p.stage]) || STAGE[p.stage];
      return '<div class="prod"><div class="prod-h"><span class="sq" style="background:' + p.color + '"></span><b>' + esc(p.title) + '</b></div>' +
        '<div class="steps" title="' + esc(pas[idx]) + '">' + pas.map(function (s, i) { return '<i class="' + (i < idx ? 'done' : i === idx ? 'cur' : '') + '" title="' + esc(s) + '"></i>'; }).join('') + '</div>' +
        (p.tokens ? '<div class="prod-s"><span>' + AGENTS.nb(p.tokens) + ' tokens depuis le début' + (AGENTS.limite(p.poids) ? ' · ' + AGENTS.limite(p.poids) : '') + '</span></div>' : '') +
        '<div class="prod-s"><span>' + esc(who) + '</span><span>Étape ' + (idx + 1) + ' / ' + pas.length + '</span></div></div>';
    }
    function reviewCard(p) {
      if (p.real && real()) {
        var vv = p.valid || {}, files = vv.fichiers || [], k = 'remarque-' + p.id;
        return '<div class="card"><div class="card-h"><span class="sq" style="background:' + p.color + '"></span><div><b>' + esc(vv.titre || p.title) + '</b><span>Validation ' + (vv.etape || 1) + ' · ' + esc(p.validAgent ? memberName(p.validAgent) : '') + '</span></div></div>' +
          (vv.resume ? '<div class="resume">' + esc(vv.resume) + '</div>' : '') +
          (files.length ? '<div class="files">' + files.map(function (f) { return /\.md$/i.test(f) ? boutonMd(vv.dossier + '/' + f) : '<button class="file filebtn" data-open="' + esc(vv.dossier + '/' + f) + '" title="Ouvrir">' + esc(f) + '</button>'; }).join('') + '</div>' : '') +
          (p.validAgent === 'raccord' && ag('raccord').rendu ? '<div class="hint">' + esc(AGENTS.rendu(ag('raccord').rendu)) + '</div>' : '') +
          '<label class="fl" for="' + k + '">Vos remarques (obligatoires pour demander des corrections)</label>' +
          '<textarea id="' + k + '" class="field" data-keep="' + k + '" rows="2" placeholder="Ce qu’il faut changer…"></textarea>' +
          '<div class="row2"><button class="btn primary" data-rok="' + p.id + '">Valider</button><button class="btn second" data-rfix="' + p.id + '">Demander des corrections</button></div></div>';
      }
      return '<div class="card"><div class="card-h"><span class="sq" style="background:' + p.color + '"></span><div><b>' + esc(p.title) + '</b><span>' + (p.stage === 'review1' ? 'Script à valider · Plume' : 'Aperçu à valider · Raccord') + '</span></div></div>' +
        '<div class="files"><span class="file">' + (p.stage === 'review1' ? 'script.md' : 'rendus/apercu.mp4') + '</span></div>' +
        (theirs ? '<div class="hint">Validation réservée à ' + esc(o.owner.name) + '.</div>'
          : '<div class="row2"><button class="btn primary" data-ok="' + p.id + '">Valider</button><button class="btn second" data-fix="' + p.id + '">Demander des corrections</button></div>') + '</div>';
    }

    function nouvelles(a, nom) { var n = AGENTS.nouvelles(a, nom); return n ? '<span class="' + (n.long ? 'calme' : '') + '">' + esc(court(n.texte, 180)) + '</span>' : ''; }

    // ----- Parler à un agent : question (il ne s'arrête pas), correction et relance (elles l'interrompent) -----
    function poser(aid, a, nom, lib) {
      return '<label class="fl" for="dire-' + aid + '">' + lib + '</label><textarea id="dire-' + aid + '" class="field" data-keep="dire-' + aid + '" rows="2"></textarea>';
    }
    function boutonQuestion(aid, a, block, cls) { return '<button class="btn ' + cls + '" data-ask="' + aid + '"' + (block || a.question || !a.sessionId ? ' disabled' : '') + '>' + (a.question ? 'Répond…' : 'Poser la question') + '</button>'; }
    function parler(aid, a, nom, block) {
      var trav = a.statut === 'travail', sur = confirme.aid === aid && Date.now() < confirme.fin;
      return poser(aid, a, nom, 'Dire quelque chose à ' + esc(nom)) +
        '<div class="row2">' + boutonQuestion(aid, a, block, 'primary') + '<button class="btn second" data-fixnow="' + aid + '"' + (block ? ' disabled' : '') + '>Corriger</button></div>' +
        '<div class="hint">' + (trav ? '<b>Question</b> : ' + esc(nom) + ' répond sans arrêter son travail. <b>Corriger</b> : coupe l’action en cours, puis reprend avec votre message.'
          : '<b>Question</b> : réponse tout de suite. <b>Corriger</b> : votre message l’attend, il le lira à la reprise.') + '</div>' +
        (trav ? '<button class="linkbtn sm clair" data-kick="' + aid + '">' + (sur ? 'Cliquer encore pour couper l’action en cours et relancer' : nom + ' semble planté ? Relancer') + '</button>' : '');
    }
    // Attente, erreur ou travail livré : la question reste possible, repliée sous les actions principales.
    function parlerPlie(aid, a, nom, block) {
      if (!a.sessionId || !a.tache) return '';
      return '<details class="dire" data-open="dire-' + aid + '"><summary>Poser une question à ' + esc(nom) + '</summary>' + poser(aid, a, nom, 'Votre question') + '<div class="row2">' + boutonQuestion(aid, a, block, 'second') + '</div></details>';
    }

    // Modèle de Raccord, pour comparer une vidéo sur chacun. Il vaut à partir du prochain montage.
    function choixModele() {
      var v = (snap().reglages || {}).modeleRaccord || '';
      return '<label class="fl" for="modele-raccord">Modèle de Raccord</label><select id="modele-raccord" class="field" data-modele>' +
        [['', 'Celui du compte'], ['opus', 'Opus'], ['sonnet', 'Sonnet']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') +
        '</select><div class="hint">Vaut à partir du prochain montage, jusqu’à la fin de la vidéo. Pour comparer, gardez le même sujet : coût, relecture de Loupe, votre avis.</div>';
    }

    // ----- Chaînes : celle de chaque idée, et la mienne (préremplie sur les idées, seule charte modifiable ici) -----
    var chIdee = '';
    function chaines() { return (real() && snap().chaines) || []; }
    function chaineIdee() { var l = chaines(), c = chIdee || (snap().reglages || {}).chaine; return l.indexOf(c) >= 0 ? c : l[0] || ''; }
    function choixChaine() {
      var l = chaines(), c = chaineIdee();
      return l.length ? '<label class="fl" for="idee-chaine">Chaîne</label><select id="idee-chaine" class="field court" data-ichaine>' + l.map(function (x) { return '<option value="' + esc(x) + '"' + (x === c ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '';
    }
    function boutonMd(rel, lib) { return '<button class="file filebtn" data-md="' + esc(rel) + '" title="Ouvrir dans Planètes">' + esc(lib || rel.split('/').pop()) + '</button>'; }
    function vueChaine() {
      var l = chaines(), mien = (snap().reglages || {}).chaine || '';
      var body = '<label class="fl" for="ma-chaine">Ma chaîne</label><select id="ma-chaine" class="field court" data-machaine><option value="">Aucune</option>' +
        l.map(function (x) { return '<option value="' + esc(x) + '"' + (x === mien ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' +
        '<div class="hint">Elle est proposée sur chaque nouvelle idée. Sa charte est la seule que vous modifiez dans Planètes.</div>' +
        '<h3>Chartes</h3><div class="files">' + (mien ? boutonMd('chaines/' + mien + '/charte.md', 'Charte de ' + mien) : '') + boutonMd('CHARTE.md', 'Règles communes (lecture seule)') +
        l.filter(function (x) { return x !== mien; }).map(function (x) { return boutonMd('chaines/' + x + '/charte.md', x + ' (lecture seule)'); }).join('') + '</div>' +
        '<div class="hint">Les règles communes et les skills sont à toute l’équipe : ils se modifient par une demande de fusion sur GitHub (studio), relue par un autre membre. Pour partager une nouvelle chaîne, envoyez son dossier <b>chaines/&lt;chaîne&gt;</b> sur GitHub.</div>';
      var foot = '<label class="fl" for="nouvelle-chaine">Ouvrir ma chaîne</label><input id="nouvelle-chaine" class="field court" data-keep="nouvelle-chaine" placeholder="Identifiant, par exemple : carnet" maxlength="31">' +
        '<div class="row2"><button class="btn primary" data-creerchaine>Créer depuis le modèle</button></div>';
      return { body: body, foot: foot };
    }
    // ----- Vidéos terminées : marquer comme publiée (chaîne, plateforme, langue, lien, date) -----
    function chargerVideos() { if (AP) act(AP.terminees(), function (r) { if (ui.mode === 'pub') { ui.videos = r.videos; o.dirty = true; last.body = ''; } }); }
    function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function boutonsVideo(l) { return (l || []).map(function (r) { return '<button class="file filebtn" data-open="' + esc(r.chemin) + '" title="Ouvrir la vidéo finale">▶ Vidéo ' + esc(r.langue.toUpperCase()) + '</button>'; }).join(''); }
    // Coût d'une version : un résumé, et le détail par agent en un clic.
    function part(x) { return x.limite ? (x.limite < 0.01 ? '< 1' : Math.round(x.limite * 100)) + ' %' : '—'; }
    function vueCout(c, cle, titre) {
      if (!c) return '<div class="hint">' + titre + ' non mesuré.</div>';
      var t = c.total, ligne = function (nom, m, x) { return '<tr><th scope="row">' + esc(nom) + (m ? '<small>' + esc(m) + '</small>' : '') + '</th><td>' + part(x) + '</td><td>' + AGENTS.nb(x.neufs) + '</td><td>' + x.actions + '</td><td>' + AGENTS.duree(x.ms) + '</td></tr>'; };
      return '<details class="dire" data-open="' + esc(cle) + '"><summary>' + titre + ' : ' + (t.limite ? '≈ ' + part(t) + ' de la limite · ' : '') + AGENTS.nb(t.neufs) + ' tokens</summary>' +
        '<table class="cout"><thead><tr><th scope="col">Agent</th><th scope="col">Limite</th><th scope="col">Tokens</th><th scope="col">Actions</th><th scope="col">Durée</th></tr></thead><tbody>' +
        c.agents.map(function (a) { return ligne(a.nom, AGENTS.modele(a.modele), a); }).join('') + '</tbody><tfoot>' + ligne('Total', '', t) + '</tfoot></table>' +
        '<div class="hint">Limite : part estimée de la limite de 5 heures. Votre propre usage de Claude pendant la production peut y être compté.</div></details>';
    }
    // Retravailler une vidéo finie : retoucher le montage (Raccord) ou repartir du script (Plume).
    function vueReprise(v, i) {
      var anc = v.anciennes || [], fini = (v.rendus || []).length > 0, h = '';
      if (v.enCours) h += '<div class="hint"><b>Version ' + v.version + ' en préparation.</b> L’ancienne reste disponible ci-dessous.</div>';
      else if (!fini && anc.length) h += '<div class="hint">La version ' + v.version + ' a été abandonnée avant la fin.</div><div class="row2"><button class="btn second" data-revenir="' + i + '">Revenir à la version ' + anc[0].version + '</button></div>';
      else if (fini) h += '<details class="dire" data-open="repr-' + esc(v.dossier) + '"><summary>Retravailler cette vidéo</summary>' +
        '<textarea class="field" data-keep="repr-' + i + '" rows="3" placeholder="Ce qui n’a pas marché, et ce que vous voulez changer" aria-label="Remarques pour la nouvelle version"></textarea>' +
        '<div class="row2"><button class="btn primary" data-reprise="' + i + ':montage">Retoucher le montage</button><button class="btn second" data-reprise="' + i + ':script">Repartir du script</button></div>' +
        '<div class="hint"><b>Retoucher le montage</b> : Raccord corrige les images, le rythme ou les sons ; le script et la voix ne changent pas. <b>Repartir du script</b> : Plume le réécrit, puis toute la chaîne refait la vidéo avec les médias déjà trouvés. La version actuelle est gardée.' +
          (v.publiee.length ? ' Pour republier, passez l’ancienne en privé plutôt que de la supprimer : ses chiffres restent.' : '') + '</div></details>';
      return h + anc.map(function (a) {
        var d = v.dossier + '/versions/v' + a.version;
        return '<div class="files anc"><span class="hint">Version ' + a.version + '</span>' + boutonsVideo(a.rendus) + boutonMd(d + '/script.md') + boutonMd(d + '/publication.md') + '</div>' + vueCout(a.cout, 'cout-' + d, 'Coût de la version ' + a.version);
      }).join('');
    }
    function vueVideos() {
      var vs = ui.videos;
      if (!vs) return '<div class="empty">Chargement…</div>';
      if (!vs.length) return '<div class="empty">Aucune vidéo terminée pour l’instant. Une vidéo arrive ici quand Buzz a écrit son kit de publication.</div>';
      return vs.map(function (v, i) {
        return '<div class="card"><div class="card-h"><div><b>' + esc(v.titre) + '</b><span>' + esc((v.chaine || 'chaîne inconnue') + (v.version > 1 ? ' · version ' + v.version : '') + ' · ' + v.dossier.split('/').pop()) + '</span></div></div>' +
          '<div class="files">' + boutonMd(v.dossier + '/script.md') + boutonMd(v.dossier + '/publication.md') + '</div>' +
          '<div class="files">' + boutonsVideo(v.rendus) +
            '<button class="file filebtn" data-open="' + esc(v.dossier) + '" title="Ouvrir dans l’explorateur de fichiers">Ouvrir le dossier</button></div>' +
          ((v.rendus || []).length || (v.anciennes || []).length ? '' : '<div class="hint">Aucune vidéo finale dans ce dossier.</div>') +
          (v.enCours && !v.cout ? '' : vueCout(v.cout, 'cout-' + v.dossier, v.enCours ? 'Coût jusqu’ici' : v.version > 1 ? 'Coût de la version ' + v.version : 'Coût')) +
          (v.publiee.length ? '<ul class="ideas pubs">' + v.publiee.map(function (p, n) { return '<li><span>' + esc(p.plateforme + ' · ' + p.langue + ' · ' + p.date + (v.version > 1 ? ' · version ' + (p.version || 1) : '')) + '<br><em>' + esc(p.lien) + '</em></span><button class="x" data-rmpub="' + i + ':' + n + '" aria-label="Retirer cette publication">×</button></li>'; }).join('') + '</ul>'
            : '<div class="hint">Pas encore marquée comme publiée.</div>') + vueReprise(v, i) +
          '<details class="dire" data-open="pub-' + esc(v.dossier) + '"><summary>Marquer comme publiée</summary>' +
            '<div class="row2"><select class="field court" data-pf="' + i + '" aria-label="Plateforme"><option>TikTok</option><option>YouTube Shorts</option><option>Instagram</option></select>' +
            '<select class="field court" data-lg="' + i + '" aria-label="Langue"><option>FR</option><option>EN</option></select></div>' +
            '<input class="field court" data-keep="lien-' + i + '" placeholder="Lien de la vidéo (https://…)" aria-label="Lien de la vidéo">' +
            '<div class="row2"><input type="date" class="field court" data-dt="' + i + '" value="' + aujourdhui() + '" aria-label="Date de publication"><button class="btn primary" data-pub="' + i + '">Enregistrer</button></div></details></div>';
      }).join('');
    }
    // ----- Un .md ouvert dans l'appli. En quittant, on ne perd pas des modifications sans le savoir. -----
    function quitterMd() {
      var e = q('[data-keep="md"]');
      if (ui.mode === 'md' && ui.md.modifiable && e && e.value !== ui.md.texte && !window.confirm('Quitter sans enregistrer vos modifications ?')) return false;
      var r = ui.retour || { mode: 'team' };
      setUi(r);
      if (r.mode === 'pub') chargerVideos();
      return true;
    }

    // ----- Les trois zones du panneau : en-tête, contenu qui défile, pied -----
    function render() {
      var team = o.team, head = '', body = '', foot = '';
      var back = '<button class="btn small mini" data-pback>← Tableau de bord</button>';
      var block = real() && window.AGENTS ? AGENTS.blocker(snap()) : '';
      if (ui.mode === 'member' && team[ui.sel]) {
        var m = team[ui.sel], tl = taskLine(m), aid = AGENT_OF[m.id], a = real() && aid ? ag(aid) : null;
        head = back + '<div class="who"><span class="sq" style="background:' + DOT[tl.st] + '"></span><div><div class="eyebrow">' + esc(m.def.role) + (aid && real() ? ' · Claude Code' : '') + '</div><h2>' + esc(m.def.name) + '</h2></div>' + pill(tl.st, tl.pill || ST_TXT[tl.st]) + '</div>' +
          '<div class="now"><b>' + esc(tl.main) + '</b>' + (tl.since ? '<span>' + ago(tl.since) + '</span>' : '') + (a && a.tache && a.tache.mesure ? '<span>' + AGENTS.mesure(a.tache.mesure) + '</span>' : '') + (a && a.modele ? '<span>Modèle : ' + esc(AGENTS.modele(a.modele)) + '</span>' : '') + nouvelles(a, m.def.name) + '</div>';
        if (m.def.biblio) {
          body = '<div class="empty">' + esc(m.def.name) + ' transporte les dossiers entre les studios, l’étagère des validations et le tube du coffre, avec son chariot. L’ascenseur relie les deux étages.</div>' + thread(m);
        } else body = thread(m) + (a && a.question ? '<div class="note"><span class="gear"></span><span>' + esc(m.def.name) + ' répond à votre question…</span></div>' : '');
        if (theirs) foot = '<div class="hint">Lecture seule : les agents de cette usine sont pilotés par ' + esc(o.owner.name) + '.</div>';
        else if (a) {
          if (a.statut === 'attente') {
            var p = o.prods.filter(function (x) { return x.validAgent === aid && (x.stage === 'review1' || x.stage === 'review2'); })[0];
            foot = p ? reviewCard(p) : '<button class="btn primary" data-pshelf>Voir la validation</button>';
          } else if (a.statut === 'bloque') {
            foot = AGENTS.formulaire(aid, a, m.def.name, 'pn') +
              '<div class="row2"><button class="btn primary" data-reply="' + aid + '"' + (block ? ' disabled' : '') + '>Envoyer</button><button class="btn second" data-stop="' + aid + '">Abandonner la tâche</button></div>';
          } else if (a.statut === 'dort' && a.seuil) {
            foot = '<div class="hint">Les agents s’arrêtent à ' + Math.round(snap().reglages.seuil * 100) + ' % de la limite de 5 heures, comme vous l’avez choisi. ' + esc(m.def.name) + ' reprendra tout seul à la remise à zéro.</div><div class="row2"><button class="btn primary" data-outre' + (block ? ' disabled' : '') + '>Continuer quand même</button><button class="btn second" data-stop="' + aid + '">Abandonner la tâche</button></div>';
          } else if (a.statut === 'erreur' || a.statut === 'dort') {
            foot = '<div class="row2">' + (a.sessionId && !block ? '<button class="btn primary" data-resume="' + aid + '">Réessayer</button>' : '') + '<button class="btn second" data-stop="' + aid + '">Abandonner la tâche</button></div>';
          } else if (a.statut === 'pause' || a.statut === 'interrompu') {
            foot = '<div class="hint">' + esc(m.def.name) + ' reprendra exactement où il en était quand vous démarrerez la production.</div>' + parler(aid, a, m.def.name, block) + '<button class="btn second" data-stop="' + aid + '">Abandonner la tâche</button>';
          } else if (a.statut === 'travail' && a.rendu) {
            foot = '<div class="hint">Raccord a fini sa part : Planètes calcule la version finale, puis transmet le dossier à Buzz.</div><button class="btn second" data-stop="' + aid + '">Abandonner la tâche</button>';
          } else if (a.limite) {
            foot = '<div class="hint">Limite de 5 heures déjà utilisée à ' + Math.round(a.limite.part * 100) + ' %' + (a.limite.seuil < 1 ? ', pour un seuil de ' + Math.round(a.limite.seuil * 100) + ' %' : '') + '. Un montage coupé par la limite coûte bien plus cher à reprendre : il partira tout seul à la remise à zéro.</div><button class="btn primary" data-lancer' + (block ? ' disabled' : '') + '>Lancer maintenant</button>';
          } else if (a.statut === 'travail') {
            foot = parler(aid, a, m.def.name, block);
          } else if (aid === 'plume') {
            foot = '<button class="btn primary" data-pideas>Idées à produire · ' + ideas().length + '</button>';
          } else foot = '<div class="hint">' + esc(m.def.items) + '</div>';
          if (aid === 'raccord' && a.statut === 'libre') foot += choixModele();
          if (a.statut === 'dort') foot = parler(aid, a, m.def.name, block) + foot;
          else if (['travail', 'pause', 'interrompu'].indexOf(a.statut) < 0) foot += parlerPlie(aid, a, m.def.name, block);
        } else if (!m.def.biblio) {
          if (m.blocked) foot = '<button class="btn primary" data-relaunch>Relancer Raccord</button>';
          else if (m.id === 'ecrivain') foot = '<button class="btn primary" data-pideas>Idées à produire · ' + ideas().length + '</button>';
          else foot = '<div class="hint">' + esc(m.def.items) + '</div>';
        }
      } else if (ui.mode === 'shelf') {
        var list = o.reviews();
        head = back + '<div class="who"><div><div class="eyebrow">Bibliothèque</div><h2>Validations</h2></div>' + pill(list.length ? 'wait' : 'idle', list.length ? list.length + ' en attente' : 'Rien à valider') + '</div>';
        body = list.map(reviewCard).join('') || '<div class="empty">Les scripts et les aperçus à valider arrivent ici, posés par les bibliothécaires sur l’étagère.</div>';
        var moving = o.prods.filter(function (p) { return p.stage === 'route'; });
        if (moving.length) body += '<div class="hint">En chemin : ' + moving.map(function (p) { return '« ' + esc(p.title) + ' »'; }).join(', ') + '</div>';
      } else if (ui.mode === 'chaine') {
        var vc = vueChaine();
        head = back + '<div class="who"><div><div class="eyebrow">Studio</div><h2>Ma chaîne</h2></div></div>';
        body = vc.body; foot = vc.foot;
      } else if (ui.mode === 'pub') {
        head = back + '<div class="who"><div><div class="eyebrow">Pour le bilan</div><h2>Vidéos terminées</h2></div></div>' +
          '<div class="now"><span>Ouvrez-les, retravaillez-les, et notez chaque mise en ligne (chaîne, plateforme, langue, lien, date) : c’est ce que le bilan comparera.</span></div>';
        body = vueVideos();
      } else if (ui.mode === 'md') {
        var mdf = ui.md;
        head = '<button class="btn small mini" data-mdback>← Retour</button><div class="who"><div><div class="eyebrow">' + (mdf.modifiable ? 'Modifiable' : 'Lecture seule') + '</div><h2>' + esc(mdf.rel.split('/').pop()) + '</h2></div></div><div class="now"><span>' + esc(mdf.rel) + '</span></div>';
        body = '<textarea class="field mdtxt" data-keep="md" spellcheck="false" aria-label="Contenu de ' + esc(mdf.rel) + '"' + (mdf.modifiable ? '' : ' readonly') + '>' + esc(mdf.texte) + '</textarea>';
        foot = mdf.modifiable ? '<div class="row2"><button class="btn primary" data-mdsave>Enregistrer</button></div><div class="hint">Les agents relisent ce fichier à leur prochaine étape.</div>'
          : '<div class="hint">' + (mdf.rel === 'CHARTE.md' ? 'Commun à toute l’équipe : il se modifie par une demande de fusion sur GitHub (studio).' : 'Charte d’une autre chaîne : seul son ou sa responsable la modifie.') + '</div>';
      } else if (ui.mode === 'ideas') {
        var il = ideas(), cur = real() ? ag('plume') : null, w = team.ecrivain;
        head = back + '<div class="who"><div><div class="eyebrow">Tableau de la salle de réunion</div><h2>Idées à produire</h2></div>' + pill(o.running ? 'work' : 'idle', o.running ? 'En marche' : 'À l’arrêt') + '</div>' +
          '<div class="now"><span>Plume les écrit dans l’ordre, une par une, tant que la production tourne.</span></div>';
        var current = cur && cur.tache && ['travail', 'attente', 'pause', 'bloque'].indexOf(cur.statut) >= 0 ? intitule(cur.tache) : (!real() && w.task ? w.task.prod.title : '');
        body = (current ? '<div class="note"><span class="ok"></span>Plume travaille sur « ' + esc(current) + ' »</div>' : '') +
          (il.length ? '<ol class="ideas">' + il.map(function (i, n) { return '<li' + (seen['i' + i.id] ? '' : ' class="new"') + '><span class="num">' + (n + 1) + '</span><span class="t">' + pli('idee-' + i.id, i.sujet) + (i.chaine ? '<em class="ich">' + esc(i.chaine) + '</em>' : '') + '</span>' + (theirs ? '' : '<button class="x" data-rmidea="' + esc(i.id) + '" aria-label="Retirer cette idée">×</button>') + '</li>'; }).join('') + '</ol>'
            : '<div class="empty">Aucune idée en attente. Ajoutez-en plusieurs, puis démarrez la production : toute l’équipe s’enchaîne.</div>');
        il.forEach(function (i) { seen['i' + i.id] = 1; });
        if (!theirs) foot = choixChaine() + '<label class="fl" for="idee">Nouvelle idée de vidéo</label><textarea id="idee" class="field" data-keep="idee" rows="2" placeholder="Ex. : la véritable origine du Creeper de Minecraft"></textarea>' +
          '<div class="row2"><button class="btn primary" data-addidea>Ajouter</button>' + (o.running ? '' : '<button class="btn go" data-run2>Démarrer la production</button>') + '</div><div class="kbd">Entrée pour ajouter · Maj + Entrée pour aller à la ligne</div>';
      } else {
        // Tableau de bord.
        var nWait = o.reviews().length, blocked = WORKERS.filter(function (d) { return taskLine(team[d.id]).st === 'err'; });
        head = '<div class="who"><div><div class="eyebrow">' + (theirs ? 'Usine de ' + esc(o.owner.name) : 'Mon usine') + ' · ' + (o.online ? (o.afk ? 'absent' : 'en ligne') : 'hors ligne') + '</div><h2>Tableau de bord</h2></div></div>';
        if (block) head += '<div class="alert">' + esc(block) + (snap().pret && snap().pret.verifie && snap().pret.connecte && !snap().pret.studioOk ? '<button class="btn second mini" data-studio>Choisir le dossier du studio</button>' : '') + (snap().pret && snap().pret.verifie ? '<button class="btn small mini" data-recheck>Vérifier à nouveau</button>' : '') + '</div>';
        if (!o.online) body += '<div class="alert soft"><b>' + esc(o.owner.name) + ' est hors ligne.</b> L’usine est éteinte ; tout reprendra à sa prochaine connexion.</div>';
        if (!theirs && (nWait || blocked.length)) {
          body += '<h3>Pour vous</h3>';
          if (nWait) body += '<button class="todo" data-pshelf><span class="sq" style="background:#ffc23d"></span><span><b>' + nWait + ' validation' + (nWait > 1 ? 's' : '') + ' en attente</b><br>Ouvrir l’étagère des validations</span></button>';
          blocked.forEach(function (d) { body += '<button class="todo" data-member="' + d.id + '"><span class="sq" style="background:#ff6b6b"></span><span><b>' + esc(d.name) + ' a besoin de vous</b><br>' + esc(court(taskLine(team[d.id]).sub, 90)) + '</span></button>'; });
        }
        var prods = o.prods.filter(function (p) { return p.stage !== 'coffre'; });
        body += '<h3>Productions <span class="count-s">' + prods.length + '</span></h3>' + (prods.length ? prods.map(prodCard).join('') : '<div class="empty">Aucune vidéo en cours. Ajoutez des idées, puis démarrez la production.</div>');
        body += '<h3>L’équipe</h3>' + WORKERS.map(function (d) {
          var m = team[d.id], tl = taskLine(m);
          return '<button class="row" data-member="' + d.id + '"><span class="sq" style="background:' + DOT[tl.st] + '"></span><span class="row-t"><b>' + esc(d.name) + '</b> <em>' + esc(d.role) + '</em><br><span class="act">' + esc(tl.main) + '</span>' + (tl.sub ? '<br><span class="sub">' + esc(court(tl.sub, 110)) + '</span>' : '') + '</span></button>';
        }).join('');
        var moving = LIBRARIANS.filter(function (d) { return team[d.id].job; }).length;
        body += '<div class="libs">' + LIBRARIANS.map(function (d) { var m = team[d.id]; return '<button class="lib" data-member="' + d.id + '" title="' + esc(d.name + ' · ' + m.activity) + '"><span style="background:' + d.tint + '"></span>' + esc(d.name) + '</button>'; }).join('') +
          '<em>' + (moving ? moving + ' en course' : 'Chariots au repos') + '</em></div>';
        foot = theirs ? '<div class="hint">Lecture seule : les validations et la production restent réservées à ' + esc(o.owner.name) + '.</div>'
          : '<button class="btn primary" data-pideas>Idées à produire · ' + ideas().length + '</button>' +
            (real() ? '<div class="row2"><button class="btn second" data-pchaine>Ma chaîne' + ((snap().reglages || {}).chaine ? ' · ' + esc(snap().reglages.chaine) : '') + '</button><button class="btn second" data-ppub>Vidéos terminées</button></div>' : '');
      }
      return { head: head, body: body, foot: foot };
    }
    function panel(force) {
      var r = render(), pn = q('[data-panel]');
      var keep = {}, fe = document.activeElement, fk = fe && pn.contains(fe) ? fe.getAttribute('data-keep') : null, ss = fk ? fe.selectionStart : 0, se = fk ? fe.selectionEnd : 0;
      var fil = q('[data-body]'), enBas = ui.mode === 'member' && fil.scrollHeight - fil.scrollTop - fil.clientHeight < 40;
      Array.prototype.forEach.call(pn.querySelectorAll('[data-keep]'), function (e) { keep[e.getAttribute('data-keep')] = e.value; });
      ['head', 'body', 'foot'].forEach(function (part) {
        if (!force && r[part] === last[part]) return;
        var el = q('[data-' + part + ']');
        var open = {};
        Array.prototype.forEach.call(el.querySelectorAll('details[data-open]'), function (d) { open[d.getAttribute('data-open')] = d.open; });
        if (part === 'body') {
          // Le fil reste où on l'a laissé ; s'il était en bas, il suit les nouveaux messages.
          var stick = el.scrollHeight - el.scrollTop - el.clientHeight < 40, top = el.scrollTop;
          el.innerHTML = r.body;
          el.scrollTop = force && ui.mode === 'member' ? el.scrollHeight : stick && ui.mode === 'member' ? el.scrollHeight : force ? 0 : top;
        } else el.innerHTML = r[part];
        Array.prototype.forEach.call(el.querySelectorAll('details[data-open]'), function (d) { if (open[d.getAttribute('data-open')]) d.open = true; });
        last[part] = r[part];
        wire(el);
      });
      if (enBas) fil.scrollTop = fil.scrollHeight; // le pied a pu grandir : le dernier message reste visible
      Array.prototype.forEach.call(pn.querySelectorAll('[data-keep]'), function (e) { var k = e.getAttribute('data-keep'); if (keep[k] != null && e.value === '') e.value = keep[k]; if (k === fk && document.activeElement !== e) { e.focus(); try { e.setSelectionRange(ss, se); } catch (x) { } } });
      if (ui.focus) { ui.focus = false; var tf = pn.querySelector('[data-keep="idee"]'); if (tf) tf.focus(); }
    }
    function wire(pn) {
      var qq = function (s) { return pn.querySelector(s); };
      var each = function (s, fn) { Array.prototype.forEach.call(pn.querySelectorAll(s), fn); };
      var byId = function (id) { return o.prods.filter(function (p) { return p.id === id; })[0]; };
      var val = function (k) { var e = q('[data-keep="' + k + '"]'); return e ? e.value.trim() : ''; };
      var clear = function (k) { var e = q('[data-keep="' + k + '"]'); if (e) e.value = ''; last.foot = ''; last.body = ''; };
      each('[data-pback]', function (b) { b.addEventListener('click', function () { setUi({ mode: 'team' }); }); });
      each('[data-pshelf]', function (b) { b.addEventListener('click', function () { setUi({ mode: 'shelf' }); }); });
      each('[data-pideas]', function (b) { b.addEventListener('click', function () { setUi({ mode: 'ideas', focus: true }); }); });
      each('[data-member]', function (b) { b.addEventListener('click', function () { setUi({ mode: 'member', sel: b.getAttribute('data-member') }); }); });
      if (qq('[data-relaunch]')) qq('[data-relaunch]').addEventListener('click', function () { o.relaunch(); hooks.toast('Raccord relance le rendu'); });
      each('[data-ok]', function (b) { b.addEventListener('click', function () { o.validate(byId(b.getAttribute('data-ok'))); hooks.toast('Validé : un bibliothécaire emporte le dossier'); }); });
      each('[data-fix]', function (b) { b.addEventListener('click', function () { o.correct(byId(b.getAttribute('data-fix'))); hooks.toast('Corrections demandées'); }); });
      var addIdea = function () {
        var s = val('idee'); if (!s) { hooks.toast('Écrivez d’abord une idée'); return; }
        if (real() && AP) act(AP.idee(s, o.owner.name, chaineIdee()), function () { clear('idee'); hooks.toast('Idée ajoutée'); });
        else { o.addIdea(s); clear('idee'); hooks.toast('Idée ajoutée'); }
      };
      if (qq('[data-addidea]')) qq('[data-addidea]').addEventListener('click', addIdea);
      if (qq('[data-keep="idee"]')) qq('[data-keep="idee"]').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addIdea(); } });
      if (qq('[data-run2]')) qq('[data-run2]').addEventListener('click', function () { var b = q('[data-bar] [data-run="1"]'); if (b) b.click(); });
      each('[data-rmidea]', function (b) {
        b.addEventListener('click', function () { var id = b.getAttribute('data-rmidea'); if (real() && AP) act(AP.retirerIdee(id)); else o.removeIdea(id); });
      });
      if (!AP) return;
      if (qq('[data-lancer]')) qq('[data-lancer]').addEventListener('click', function () { act(AP.lancerMontage(), function () { hooks.toast('Raccord commence le montage'); }); });
      if (qq('[data-modele]')) qq('[data-modele]').addEventListener('change', function (e) { act(AP.modeleRaccord(e.target.value), function () { hooks.toast('Modèle de Raccord enregistré'); }); });
      each('[data-stop]', function (b) { b.addEventListener('click', function () { act(AP.arreter(b.getAttribute('data-stop')), function () { hooks.toast('Tâche abandonnée'); }); }); });
      if (qq('[data-outre]')) qq('[data-outre]').addEventListener('click', function () { act(AP.ignorerSeuil(), function () { hooks.toast('Seuil ignoré jusqu’à la remise à zéro'); }); });
      each('[data-resume]', function (b) { b.addEventListener('click', function () { act(AP.reprendre(b.getAttribute('data-resume'))); }); });
      each('[data-reply]', function (b) { b.addEventListener('click', AGENTS.brancher(pn, b.getAttribute('data-reply'), hooks.toast)); });
      var parle = function (attr, vide, envoi, dit) {
        each('[' + attr + ']', function (b) {
          b.addEventListener('click', function () {
            var aid = b.getAttribute(attr), k = 'dire-' + aid, t = val(k);
            if (!t) { hooks.toast(vide); var e = q('[data-keep="' + k + '"]'); if (e) e.focus(); return; }
            act(envoi(aid, t), function (r) { clear(k); o.dirty = true; hooks.toast(dit(memberName(aid), r)); });
          });
        });
      };
      parle('data-ask', 'Écrivez d’abord votre question', AP.questionner, function (n) { return n + ' va répondre dans son fil'; });
      parle('data-fixnow', 'Écrivez d’abord ce qu’il faut corriger', AP.recadrer, function (n, r) { return r && r.differe ? 'Message gardé : ' + n + ' le lira à la reprise' : n + ' reprend avec votre correction'; });
      each('[data-kick]', function (b) {
        b.addEventListener('click', function () {
          var aid = b.getAttribute('data-kick');
          if (confirme.aid === aid && Date.now() < confirme.fin) { confirme.aid = ''; act(AP.recadrer(aid, ''), function () { hooks.toast(memberName(aid) + ' est relancé'); }); }
          else { confirme = { aid: aid, fin: Date.now() + 6000 }; setTimeout(function () { o.dirty = true; }, 6100); }
          o.dirty = true;
        });
      });
      if (qq('[data-studio]')) qq('[data-studio]').addEventListener('click', function () { act(AP.choisirStudio()); });
      if (qq('[data-recheck]')) qq('[data-recheck]').addEventListener('click', function () { act(AP.verifier()); });
      each('[data-rok]', function (b) {
        b.addEventListener('click', function () {
          var p = byId(b.getAttribute('data-rok')); if (!p || !p.validAgent) return;
          var k = 'remarque-' + p.id, aid = p.validAgent;
          act(AP.valider(aid, 'ok', val(k)), function (r) { clear(k); hooks.toast((aid === 'plume' ? 'Script validé' : 'Aperçu validé') + (r && r.differe ? ' · transmis à la reprise' : '')); });
        });
      });
      each('[data-rfix]', function (b) {
        b.addEventListener('click', function () {
          var p = byId(b.getAttribute('data-rfix')); if (!p || !p.validAgent) return;
          var k = 'remarque-' + p.id, aid = p.validAgent;
          if (!val(k)) { hooks.toast('Écrivez d’abord ce qu’il faut corriger'); var e = q('[data-keep="' + k + '"]'); if (e) e.focus(); return; }
          act(AP.valider(aid, 'corriger', val(k)), function (r) { clear(k); hooks.toast('Corrections envoyées à ' + memberName(aid) + (r && r.differe ? ' · à la reprise' : '')); });
        });
      });
      each('[data-open]', function (b) { if (b.tagName === 'BUTTON') b.addEventListener('click', function () { act(AP.ouvrir(b.getAttribute('data-open'))); }); });
      // Chaînes, vidéos terminées et fichiers .md.
      if (qq('[data-ichaine]')) qq('[data-ichaine]').addEventListener('change', function (e) { chIdee = e.target.value; });
      if (qq('[data-machaine]')) qq('[data-machaine]').addEventListener('change', function (e) { act(AP.maChaine(e.target.value), function () { hooks.toast('Ma chaîne : ' + (e.target.value || 'aucune')); }); });
      if (qq('[data-creerchaine]')) qq('[data-creerchaine]').addEventListener('click', function () {
        var id = val('nouvelle-chaine'); if (!id) { hooks.toast('Écrivez d’abord l’identifiant de la chaîne'); return; }
        act(AP.creerChaine(id), function () { clear('nouvelle-chaine'); hooks.toast('Chaîne créée : remplissez sa charte'); });
      });
      each('[data-pchaine]', function (b) { b.addEventListener('click', function () { setUi({ mode: 'chaine' }); }); });
      each('[data-ppub]', function (b) { b.addEventListener('click', function () { setUi({ mode: 'pub' }); chargerVideos(); }); });
      each('[data-md]', function (b) {
        b.addEventListener('click', function () { var retour = ui; act(AP.lireMd(b.getAttribute('data-md')), function (r) { setUi({ mode: 'md', md: r, retour: retour }); }); });
      });
      if (qq('[data-mdback]')) qq('[data-mdback]').addEventListener('click', quitterMd);
      if (qq('[data-mdsave]')) qq('[data-mdsave]').addEventListener('click', function () {
        var m = ui.md, texte = q('[data-keep="md"]').value;
        act(AP.ecrireMd(m.rel, texte, m.mtime), function (r) { m.texte = texte; m.mtime = r.mtime; hooks.toast('Enregistré'); });
      });
      each('[data-pub]', function (b) {
        b.addEventListener('click', function () {
          var i = b.getAttribute('data-pub'), v = ui.videos[i], champ = function (a) { return q('[' + a + '="' + i + '"]').value; };
          act(AP.marquerPubliee(v.dossier, { chaine: v.chaine, plateforme: champ('data-pf'), langue: champ('data-lg'), lien: val('lien-' + i), date: champ('data-dt') }),
            function (r) { clear('lien-' + i); ui.videos = r.videos; o.dirty = true; last.body = ''; hooks.toast('Publication notée'); });
        });
      });
      var listeVideos = function (r) { ui.videos = r.videos; o.dirty = true; last.body = ''; };
      each('[data-reprise]', function (b) {
        b.addEventListener('click', function () {
          var x = b.getAttribute('data-reprise').split(':'), k = 'repr-' + x[0], t = val(k);
          if (!t) { hooks.toast('Écrivez d’abord ce qu’il faut changer'); var e = q('[data-keep="' + k + '"]'); if (e) e.focus(); return; }
          act(AP.retravailler(ui.videos[x[0]].dossier, x[1], t), function (r) { clear(k); listeVideos(r); hooks.toast(x[1] === 'script' ? 'Nouvelle version confiée à Plume' : 'Nouvelle version confiée à Raccord'); });
        });
      });
      each('[data-revenir]', function (b) {
        b.addEventListener('click', function () { act(AP.revenirVersion(ui.videos[b.getAttribute('data-revenir')].dossier), function (r) { listeVideos(r); hooks.toast('L’ancienne version a repris sa place'); }); });
      });
      each('[data-rmpub]', function (b) {
        b.addEventListener('click', function () {
          var x = b.getAttribute('data-rmpub').split(':'), v = ui.videos[x[0]];
          act(AP.retirerPubliee(v.dossier, +x[1]), function (r) { ui.videos = r.videos; o.dirty = true; last.body = ''; });
        });
      });
    }
    var seenSub = null, confirme = { aid: '', fin: 0 }; // confirme : relance à confirmer d'un second clic
    return {
      draw: function (t) {
        v.draw(t);
        var sub = (theirs ? 'Lecture seule · ' : '') + (o.online ? (o.afk ? 'Absent' : 'En ligne') + ' · ' + (o.real && !theirs ? 'agents reliés à Claude Code' : WORKERS.length + ' agents, ' + LIBRARIANS.length + ' bibliothécaires') : 'Hors ligne');
        if (seenSub !== sub) { seenSub = sub; var el = q('[data-sub]'); el.textContent = sub; el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); q('[data-col]').style.background = o.owner.color; }
        if (t - lastTick > (o.real ? 5 : 15)) { lastTick = t; o.dirty = true; }
        if (o.dirty && t - lastPanel > 0.25) { o.dirty = false; lastPanel = t; panel(false); bar(); }
      },
      agent: function (aid) { setUi({ mode: 'member', sel: MEMBER_OF[aid] }); },
      voit: function (aid) { return ui.mode === 'member' && ui.sel === MEMBER_OF[aid]; },
      escape: function () { if (ui.mode === 'md') { quitterMd(); return true; } if (ui.mode !== 'team') { setUi({ mode: 'team' }); return true; } return false; }
    };
  }

  return { create: create, detail: detail, STAGE: STAGE, MEMBERS: MEMBERS };
})();
