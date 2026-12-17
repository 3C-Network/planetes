// Planètes : lien entre la page et le superviseur des agents (agents/supervisor.js).
// Disponible seulement dans l'appli de bureau : dans un navigateur, les bureaux restent simulés.
var AGENTS = (function () {
  var api = window.planetesAgents || null, snap = null, subs = [];
  function emit() { subs.forEach(function (fn) { try { fn(snap); } catch (e) { console.error(e); } }); }
  function set(s) { if (s) { snap = s; emit(); } return s; }
  if (api) {
    api.onMaj(set);
    api.etat().then(set).then(function () { return api.verifier(); }).then(set);
  }
  // Libellés des états envoyés par le superviseur.
  var LABEL = { libre: 'Disponible', travail: 'Au travail', attente: 'Attend votre validation', dort: 'En pause · limite atteinte', erreur: 'En erreur', bloque: 'Attend votre aide', interrompu: 'En pause', pause: 'En pause' };
  // ---------- Mesures, en clair ----------
  function nb(n) { n = Math.round(n || 0); return n < 1000 ? String(n) : n < 99950 ? (n / 1000).toFixed(1).replace('.0', '').replace('.', ',') + ' k' : n < 999500 ? Math.round(n / 1000) + ' k' : (n / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + ' M'; }
  function duree(ms) {
    var s = Math.round((ms || 0) / 1000), m = Math.floor(s / 60);
    return s < 60 ? s + ' s' : m < 10 ? m + ' min' + (s % 60 ? ' ' + ('0' + s % 60).slice(-2) : '') : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + ('0' + m % 60).slice(-2);
  }
  function heure(ms) { var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  // Part de la limite de 5 heures pour un poids de tokens (estimée par le superviseur), ou '' tant qu'elle n'est pas connue.
  function limite(poids) {
    var tx = snap && snap.taux, p = tx && poids ? poids * tx : 0;
    return p ? '≈ ' + (p < 0.01 ? 'moins de 1' : Math.round(p * 100)) + ' % de la limite' : '';
  }
  // « claude-opus-5-5 » → « Opus 5.5 ». Un nom d'une autre forme reste tel quel.
  function modele(m) {
    var r = String(m || '').match(/^claude-([a-z]+)(?:-(\d{1,2}))?(?:-(\d{1,2}))?(?![\da-z])/i);
    return r ? r[1].charAt(0).toUpperCase() + r[1].slice(1) + (r[2] ? ' ' + r[2] + (r[3] ? '.' + r[3] : '') : '') : String(m || '');
  }
  // Le rendu final, calculé par Planètes pendant que vous regardez l'aperçu.
  function rendu(r) {
    if (!r) return '';
    if (r.etat === 'pret') return 'Vidéo finale déjà prête : elle partira dès votre validation.';
    if (r.etat === 'arrete') return 'Calcul de la vidéo finale en pause, il reprendra au démarrage.';
    if (r.etat === 'erreur') return 'La vidéo finale n’a pas pu être calculée d’avance : Raccord s’en chargera après votre validation.';
    return 'Planètes calcule la vidéo finale, sans IA : ' + String(r.langue || '').toUpperCase() + ' ' + (r.pct || 0) + ' %' + ((r.langues || []).length > 1 ? ' (' + (r.langues.indexOf(r.langue) + 1) + ' sur ' + r.langues.length + ')' : '') + '.';
  }
  // Depuis quand un agent au travail n'a-t-il rien envoyé, et est-ce normal ? null s'il ne travaille pas.
  function nouvelles(a, nom) {
    if (!a || a.statut !== 'travail') return null;
    if (a.rendu) return { texte: rendu(a.rendu), long: false };
    var now = Date.now(), vu = a.vuA || (a.tache && a.tache.debutA) || now, s = now - vu;
    var act = (a.journal || []).filter(function (l) { return l.enCours; }).slice(-1)[0];
    var t = s < 10000 ? 'Dernière nouvelle à l’instant' : 'Dernière nouvelle il y a ' + duree(s);
    if (s < 90000) return { texte: t, long: false };
    if (act) return { texte: 'Rassurez-vous, toujours en cours : ' + act.texte + ' (depuis ' + duree(now - act.debutA) + ')', long: true };
    if (s < 600000) return { texte: 'Rassurez-vous, la session de ' + nom + ' est toujours ouverte. ' + t, long: true };
    return { texte: nom + ' n’a rien envoyé depuis ' + duree(s) + '. Sa session est toujours ouverte.', long: true };
  }
  // ---------- Répondre à un agent ----------
  // Le même formulaire sert dans la fenêtre d'alerte et dans le panneau de l'agent. Ce qui est choisi ou écrit est gardé
  // ici tant que la question est la même : on peut fermer la fenêtre et finir sa réponse dans le panneau.
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var brouillons = {};
  function brouillon(aid, a) {
    var b = brouillons[aid];
    if (!b || b.cle !== a.blocage) b = brouillons[aid] = { cle: a.blocage, choix: {}, libre: {} };
    return b;
  }
  function demandes(a) { return (a.questions || []).length ? a.questions : [{ question: '', pourquoi: '', choix: [] }]; }
  function formulaire(aid, a, nom, ou) {
    return '<div class="qsts" data-form="' + aid + '">' + demandes(a).map(function (q, i) {
      var id = ou + '-rep-' + aid + '-' + i, choix = q.choix || [];
      return '<div class="qst"' + (q.question ? ' role="group" aria-label="' + esc(q.question) + '"' : '') + '>' + (q.question ? '<b>' + esc(q.question) + '</b>' : '') + (q.pourquoi ? '<p>' + esc(q.pourquoi) + '</p>' : '') +
        (choix.length ? '<div class="choix">' + choix.map(function (c, n) { return '<button type="button" data-q="' + i + '" data-n="' + n + '" aria-pressed="false">' + esc(c) + '</button>'; }).join('') + '</div>' : '') +
        (choix.length ? '' : '<label class="fl" for="' + id + '">Votre réponse à ' + esc(nom) + '</label>') +
        '<textarea id="' + id + '" class="field' + (choix.length ? ' court' : '') + '" data-keep="' + id + '" data-libre="' + i + '" rows="' + (choix.length ? 1 : 2) + '"' + (choix.length ? ' placeholder="Autre réponse ou précision" aria-label="Autre réponse ou précision"' : '') + '></textarea></div>';
    }).join('') + '</div>';
  }
  // Rend le formulaire vivant ; renvoie la fonction qui envoie la réponse.
  function brancher(el, aid, dire, fait) {
    var f = el.querySelector('[data-form="' + aid + '"]'); if (!f) return function () {};
    function a() { return snap.agents[aid]; }
    function peindre() {
      var b = brouillon(aid, a());
      Array.prototype.forEach.call(f.querySelectorAll('[data-q]'), function (x) { x.setAttribute('aria-pressed', String(b.choix[x.getAttribute('data-q')] === Number(x.getAttribute('data-n')))); });
    }
    Array.prototype.forEach.call(f.querySelectorAll('[data-q]'), function (x) {
      x.addEventListener('click', function () {
        var b = brouillon(aid, a()), q = x.getAttribute('data-q'), n = Number(x.getAttribute('data-n'));
        if (b.choix[q] === n) delete b.choix[q]; else b.choix[q] = n;
        peindre();
      });
    });
    Array.prototype.forEach.call(f.querySelectorAll('[data-libre]'), function (t) {
      t.value = brouillon(aid, a()).libre[t.getAttribute('data-libre')] || '';
      t.addEventListener('input', function () { brouillon(aid, a()).libre[t.getAttribute('data-libre')] = t.value; });
    });
    peindre();
    return function () {
      var b = brouillon(aid, a()), qs = demandes(a()), manque = -1;
      var l = qs.map(function (q, i) {
        var c = b.choix[i] != null ? q.choix[b.choix[i]] : '', libre = (b.libre[i] || '').trim();
        if (!c && !libre && manque < 0) manque = i;
        var r = c && libre ? c + ' (précision : ' + libre + ')' : c || libre;
        return qs.length > 1 ? '« ' + q.question + ' » ' + r : r;
      });
      if (manque >= 0) { dire(qs.length > 1 ? 'Répondez à chaque question' : 'Choisissez ou écrivez d’abord votre réponse'); var t = f.querySelector('[data-libre="' + manque + '"]'); if (t) t.focus(); return; }
      api.repondre(aid, l.join('\n')).then(function (r) {
        if (r && r.ok === false) return dire(r.erreur || 'La réponse n’est pas partie');
        delete brouillons[aid];
        dire(r && r.differe ? 'Réponse gardée : elle partira à la reprise' : 'Réponse envoyée');
        if (fait) fait();
      }).catch(function (e) { dire('Erreur : ' + e.message); });
    };
  }
  return {
    rendu: rendu,
    formulaire: formulaire, brancher: brancher,
    nb: nb, duree: duree, heure: heure, nouvelles: nouvelles, limite: limite, modele: modele,
    // Mesures d'une tâche en une ligne.
    mesure: function (m) { var l = limite(m.poids); return nb(m.neufs) + ' tokens · ' + (m.actions || 0) + ' action' + (m.actions > 1 ? 's' : '') + ' · ' + duree(m.ms) + ' de travail' + (l ? ' · ' + l : ''); },
    available: function () { return !!api; },
    snap: function () { return snap; },
    on: function (fn) { subs.push(fn); if (snap) fn(snap); },
    label: function (st) { return LABEL[st] || st; },
    // Problème qui empêche de lancer un agent, ou '' si tout est prêt.
    blocker: function (s) {
      s = s || snap;
      if (!s || !s.pret || !s.pret.verifie) return 'Vérification de Claude Code…';
      if (!s.pret.installe) return 'Claude Code n’est pas installé sur ce PC.';
      if (!s.pret.connecte && s.pret.erreur) return s.pret.erreur;
      if (!s.pret.connecte) return 'Claude Code n’est pas connecté. Ouvrez un terminal, tapez « claude » et connectez-vous avec votre compte.';
      if (!s.pret.studioOk) return 'Le dossier du studio (agents-video-studio) est introuvable.';
      return '';
    },
    api: api
  };
})();
