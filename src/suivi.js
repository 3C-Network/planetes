// Planètes : le suivi de mes agents, présent sur tous les écrans (agents réels seulement).
// - Métriques : une pastille en haut, qui se déroule (limite de l'abonnement et seuil des agents, tokens du jour, chaque agent).
// - Alertes : une fenêtre quand un agent s'arrête sur une erreur, est bloqué, ou que la limite est atteinte.
var SUIVI = (function () {
  var NOMS = { plume: 'Plume', echo: 'Écho', bobine: 'Bobine', raccord: 'Raccord', loupe: 'Loupe', buzz: 'Buzz' };
  var ETATS = { libre: 'Disponible', travail: 'Au travail', attente: 'Attend votre validation', dort: 'Limite atteinte', erreur: 'En erreur', bloque: 'Attend votre réponse', interrompu: 'En pause', pause: 'En pause' };
  var COUL = { travail: '#5cc8ff', attente: '#ffc23d', erreur: '#ff6b6b', bloque: '#ff6b6b', dort: '#ff8a5c' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function court(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
  function put(el, h) { if (el._h === h) return false; el._h = h; el.innerHTML = h; return true; }
  function aller(aid) { hud.open = false; if (window.APP) APP.agent(aid); }
  function boutons(el) {
    Array.prototype.forEach.call(el.querySelectorAll('[data-aller]'), function (b) { b.addEventListener('click', function () { aller(b.getAttribute('data-aller')); }); });
  }

  var stage = document.getElementById('stage');
  var hud = document.createElement('details'); hud.className = 'hud'; hud.hidden = true;
  hud.innerHTML = '<summary title="Métriques de mes agents"></summary><div class="hud-b chunk"></div>';
  stage.appendChild(hud);
  var alerte = document.createElement('div'); alerte.className = 'alerte paper'; alerte.hidden = true; alerte.setAttribute('role', 'alertdialog'); alerte.setAttribute('aria-label', 'Un agent a besoin de vous');
  stage.appendChild(alerte);
  document.addEventListener('click', function (e) { if (hud.open && !hud.contains(e.target)) hud.open = false; });

  // ---------- Métriques ----------
  // Fenêtres de limite de l'abonnement : part utilisée et remise à zéro. Passée l'heure, la fenêtre est repartie de zéro.
  function fenetres(q) {
    var f = q && q.fenetres, l = [];
    if (!f) return l;
    [['five_hour', '5 heures'], ['seven_day', 'Semaine']].forEach(function (k) {
      var w = f[k[0]]; if (!w || typeof w.utilization !== 'number') return;
      var fin = (w.resetsAt || 0) * 1000, passe = fin && fin < Date.now();
      l.push({ cle: k[0], nom: k[1], part: passe ? 0 : Math.min(100, Math.round(w.utilization * 100)), fin: passe ? 0 : fin });
    });
    return l;
  }
  function quand(ms) {
    var d = new Date(ms), h = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return d.toDateString() === new Date().toDateString() ? 'à ' + h : ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'][d.getDay()] + ' à ' + h;
  }
  // Seuil des agents : un curseur posé sur la barre des 5 heures. Pendant qu'on le glisse, le panneau n'est pas redessiné.
  var glisse = null;
  function seuilTexte(s, p) {
    var b = Math.round((s.budgetMontage || 0) * 100), besoin = Math.min(b, p * 0.8);
    if (p >= 100) return 'Les agents peuvent utiliser toute la limite. Glissez le curseur de la barre pour en garder une part.';
    return '<b>Les agents s’arrêtent à ' + p + ' %</b> et reprennent à la remise à zéro. Votre propre usage de Claude compte aussi. ' +
      (p * 0.8 >= b ? 'Un montage ne commence que si la limite est utilisée à ' + Math.round(p - besoin) + ' % au plus.'
        : 'Un montage peut coûter jusqu’à ' + b + ' % : avec ce seuil, il sera sans doute coupé, et le reprendre coûte plus cher.');
  }
  function barre5h(s, f) {
    var p = Math.round(s.reglages.seuil * 100), part = f ? f.part : 0;
    return '<div class="lim"><span>5 heures</span><div class="jauge-s"><div class="jauge' + (part >= Math.min(80, p) ? ' haut' : '') + '"><i style="width:' + part + '%"></i></div>' +
      '<input type="range" id="seuil" min="0" max="100" step="5" value="' + p + '" aria-label="Seuil : part de la limite de 5 heures que les agents peuvent utiliser" aria-valuetext="' + p + ' %"></div><b>' + (f ? part + ' %' : '—') + '</b>' +
      '<em>' + (!f ? 'Connue dès qu’un agent travaille' : f.fin ? 'Remise à zéro ' + quand(f.fin) : 'Remise à zéro faite') + '</em></div>' +
      '<p id="seuil-t">' + seuilTexte(s, p) + '</p>' + (s.seuilIgnore ? '<p>Seuil ignoré jusqu’à la remise à zéro, comme demandé.</p>' : '');
  }
  function brancherSeuil(el) {
    var r = el.querySelector('#seuil'); if (!r) return;
    var lire = function () { if (+r.value < 10) r.value = 10; return +r.value; };
    r.addEventListener('input', function () { glisse = lire(); r.setAttribute('aria-valuetext', glisse + ' %'); el.querySelector('#seuil-t').innerHTML = seuilTexte(AGENTS.snap(), glisse); });
    r.addEventListener('change', function () {
      AGENTS.api.seuil(lire()).then(function (x) { if (x && x.ok === false) APP.toast(x.erreur); }).catch(function (e) { APP.toast('Erreur : ' + e.message); }).then(function () { glisse = null; tour(); });
    });
  }
  function metriques(s) {
    var ids = s.ordre || Object.keys(NOMS), w = fenetres(s.quota), j = s.jour || {};
    var actifs = ids.filter(function (id) { return s.agents[id].statut === 'travail'; }).length;
    put(hud.firstChild, '<span class="led ' + (actifs ? 'on' : 'off') + '"></span><b>' + actifs + ' au travail</b><span>' + AGENTS.nb(j.neufs) + ' tokens</span>' +
      (w[0] ? '<span class="' + (w[0].part >= 80 ? 'haut' : '') + '">limite ' + w[0].part + ' %' + (w[0].cle === 'five_hour' && s.reglages.seuil < 1 ? ' / ' + Math.round(s.reglages.seuil * 100) + ' %' : '') + '</span>' : '') + '<i aria-hidden="true">▾</i>');
    if (!hud.open) { glisse = null; return; }
    if (glisse !== null) return;
    var h = '<h3>Limite de l’abonnement</h3>' + barre5h(s, w.filter(function (f) { return f.cle === 'five_hour'; })[0]) + w.filter(function (f) { return f.cle !== 'five_hour'; }).map(function (f) {
      return '<div class="lim"><span>' + f.nom + '</span><div class="jauge' + (f.part >= 80 ? ' haut' : '') + '"><i style="width:' + f.part + '%"></i></div><b>' + f.part + ' %</b><em>' + (f.fin ? 'Remise à zéro ' + quand(f.fin) : 'Remise à zéro faite') + '</em></div>';
    }).join('') + (w.length ? '<p>Relevé à ' + AGENTS.heure(s.quota.maj) + ', pour tout votre compte Claude.</p>' : '') +
      '<h3>Aujourd’hui</h3><div class="tot"><div><b>' + AGENTS.nb(j.neufs) + '</b>tokens</div><div><b>' + (j.actions || 0) + '</b>actions</div><div><b>' + AGENTS.duree(j.ms) + '</b>de travail</div></div>' +
      '<p>Sans le contexte déjà connu que Claude relit à chaque réponse (' + AGENTS.nb(j.cache) + ' tokens), qui pèse bien moins.' +
      (s.taux ? ' La part de la limite de chaque agent est estimée d’après les relevés de Claude.' : ' La part de la limite de chaque agent s’affichera après quelques relevés de Claude.') + '</p>' +
      '<h3>Agents</h3>' + ids.map(function (id) {
        var a = s.agents[id], m = a.tache && a.tache.mesure, n = AGENTS.nouvelles(a, NOMS[id]);
        return '<button class="hud-a" data-aller="' + id + '"><span class="sq" style="background:' + (COUL[a.statut] || '#8a82c4') + '"></span><span><b>' + NOMS[id] + '</b> ' + (a.statut === 'dort' && a.seuil ? 'Seuil atteint' : ETATS[a.statut]) + (a.modele ? ' · ' + esc(AGENTS.modele(a.modele)) : '') +
          (m ? '<br>' + AGENTS.mesure(m) : '') + (n ? '<br>' + esc(court(n.texte, 110)) : '') + '</span></button>';
      }).join('');
    var b = hud.lastChild, haut = b.scrollTop;
    var au = document.activeElement && document.activeElement.id === 'seuil';
    if (put(b, h)) { boutons(b); brancherSeuil(b); b.scrollTop = haut; if (au) b.querySelector('#seuil').focus(); }
  }

  // ---------- Alertes ----------
  // Une question d'agent s'affiche avec ses réponses à cliquer : on y répond sans quitter l'écran.
  var vus = null, liste = [], limiteVue = false, montageVu = false;
  function probleme(a) { return a.statut === 'erreur' ? 'erreur|' + a.erreur : a.statut === 'bloque' ? 'bloque|' + a.blocage : ''; }
  function surveiller(s) {
    var ids = s.ordre || Object.keys(NOMS), dort = ids.filter(function (id) { return s.agents[id].statut === 'dort'; }), premier = !vus;
    vus = vus || {};
    ids.forEach(function (id) {
      var p = probleme(s.agents[id]);
      if (p === (vus[id] || '')) return;
      vus[id] = p;
      liste = liste.filter(function (x) { return x.id !== id; });
      // Au lancement, les soucis déjà connus restent dans le tableau de bord. Inutile aussi d'alerter sur l'agent qu'on regarde.
      if (p && !premier && !QG.voit(id)) liste.push({ id: id, titre: NOMS[id] + (p.indexOf('erreur') === 0 ? ' a rencontré une erreur' : (s.agents[id].questions || []).length ? ' a une question' : ' attend votre réponse'), reponse: s.agents[id].statut === 'bloque', texte: p.slice(p.indexOf('|') + 1) });
    });
    if (!dort.length) { limiteVue = false; liste = liste.filter(function (x) { return !x.limite; }); }
    else if (!limiteVue) {
      limiteVue = true;
      var sl = s.agents[dort[0]].seuil;
      if (!premier) liste.push({ id: dort[0], limite: true, seuil: sl, titre: sl ? 'Votre seuil de ' + Math.round(s.reglages.seuil * 100) + ' % est atteint' : 'Limite de l’abonnement atteinte', texte: 'Le travail reprendra tout seul vers ' + AGENTS.heure(s.agents[dort[0]].repriseA) + ', si Planètes reste ouvert et la production démarrée.' });
    }
  }
  // Montage retenu par la limite bien entamée : à vous de choisir. Sans réponse, il attend la remise à zéro.
  function surveillerMontage(s) {
    var r = s.agents.raccord, l = r && r.limite, t = r && (r.file || [])[0];
    if (!l) { montageVu = false; liste = liste.filter(function (x) { return !x.montage; }); return; }
    if (montageVu) return;
    montageVu = true;
    liste.push({ id: 'raccord', montage: true, titre: 'Lancer le montage maintenant ?', texte: (t ? '« ' + court(t.titre || t.sujet, 80) + ' » est prêt à monter, mais la' : 'La') + ' limite de 5 heures est déjà utilisée à ' + Math.round(l.part * 100) + ' %' + (l.seuil < 1 ? ', et vos agents s’arrêtent à ' + Math.round(l.seuil * 100) + ' %' : '') + '. Si elle coupe le montage, le reprendre coûtera bien plus cher. Sinon, il partira tout seul vers ' + AGENTS.heure(l.repriseA) + '.' });
  }
  function montrerAlertes() {
    liste = liste.filter(function (x) { return !QG.voit(x.id); });
    var on = liste.length > 0 && QG.reel();
    alerte.hidden = !on;
    if (!on) return;
    var ag = AGENTS.snap().agents;
    var h = liste.map(function (x) {
      var a = ag[x.id];
      if (x.reponse) return '<div class="al-l"><b class="al-t">' + esc(x.titre) + '</b>' + ((a.questions || []).length ? (a.tache ? '<p>Pour « ' + esc(court(a.tache.titre || a.tache.sujet, 80)) + ' »</p>' : '') : '<p>' + esc(court(x.texte, 600)) + '</p>') + AGENTS.formulaire(x.id, a, NOMS[x.id], 'al') +
        '<div class="al-b"><button class="btn primary mini" data-envoi="' + x.id + '">Envoyer</button><button class="linkbtn sm" data-aller="' + x.id + '">Mener à ' + NOMS[x.id] + '</button></div></div>';
      if (x.montage) return '<div class="al-l"><b class="al-t">' + esc(x.titre) + '</b><p>' + esc(x.texte) + '</p><div class="al-b"><button class="btn primary mini" data-attendre>Attendre</button><button class="btn second mini" data-lancer>Lancer maintenant</button></div></div>';
      if (x.seuil) return '<div class="al-l"><b class="al-t">' + esc(x.titre) + '</b><p>' + esc(x.texte) + '</p><div class="al-b"><button class="btn primary mini" data-garder>Attendre</button><button class="btn second mini" data-outre>Continuer quand même</button></div></div>';
      return '<div class="al-l"><b class="al-t">' + esc(x.titre) + '</b><p>' + esc(court(x.texte, 260)) + '</p><button class="btn primary mini" data-aller="' + x.id + '">Mener à ' + NOMS[x.id] + '</button></div>';
    }).join('') + (liste.every(function (x) { return x.montage || x.seuil; }) ? '' : '<button class="linkbtn sm" data-tard>Plus tard</button>');
    // Une autre alerte qui arrive ne fait pas perdre la place dans le champ où l'on écrit.
    var fe = document.activeElement, fid = fe && alerte.contains(fe) ? fe.id : '', pos = fid ? fe.selectionStart : 0;
    if (put(alerte, h)) {
      boutons(alerte); var tard = alerte.querySelector('[data-tard]'); if (tard) tard.addEventListener('click', fermer);
      var sans = function () { liste = liste.filter(function (x) { return !x.montage; }); montrerAlertes(); };
      var at = alerte.querySelector('[data-attendre]'), la = alerte.querySelector('[data-lancer]');
      if (at) at.addEventListener('click', sans);
      if (la) la.addEventListener('click', function () {
        AGENTS.api.lancerMontage().then(function (r) { if (r && r.ok === false) APP.toast(r.erreur); else { sans(); APP.toast('Raccord commence le montage'); } }).catch(function (e) { APP.toast('Erreur : ' + e.message); });
      });
      var sansSeuil = function () { liste = liste.filter(function (x) { return !x.seuil; }); montrerAlertes(); };
      var ga = alerte.querySelector('[data-garder]'), ou = alerte.querySelector('[data-outre]');
      if (ga) ga.addEventListener('click', sansSeuil);
      if (ou) ou.addEventListener('click', function () {
        AGENTS.api.ignorerSeuil().then(function (r) { if (r && r.ok === false) APP.toast(r.erreur); else { sansSeuil(); APP.toast('Seuil ignoré jusqu’à la remise à zéro'); } }).catch(function (e) { APP.toast('Erreur : ' + e.message); });
      });
      liste.forEach(function (x) {
        if (!x.reponse) return;
        var envoyer = AGENTS.brancher(alerte, x.id, APP.toast);
        alerte.querySelector('[data-envoi="' + x.id + '"]').addEventListener('click', envoyer);
      });
      var re = fid && document.getElementById(fid); if (re) { re.focus(); try { re.setSelectionRange(pos, pos); } catch (e) { /* champ sans curseur */ } }
    }
  }
  function fermer() { liste = []; montrerAlertes(); }

  function tour() {
    var s = window.AGENTS && AGENTS.snap(), on = !!(s && s.agents && QG.reel());
    if (hud.hidden === on) hud.hidden = !on;
    if (!on) { alerte.hidden = true; return; }
    hud.classList.toggle('usine', QG.dansUsine());
    metriques(s);
    montrerAlertes();
  }
  hud.addEventListener('toggle', tour);
  if (window.AGENTS) AGENTS.on(function (s) { if (s && s.agents) { surveiller(s); surveillerMontage(s); tour(); } });
  setInterval(tour, 1000);

  return {
    // Échap : referme d'abord ce qui est ouvert par-dessus l'écran.
    escape: function () { if (!alerte.hidden) { fermer(); return true; } if (hud.open) { hud.open = false; return true; } return false; }
  };
})();
