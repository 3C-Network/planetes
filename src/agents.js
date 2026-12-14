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
  // Depuis quand un agent au travail n'a-t-il rien envoyé, et est-ce normal ? null s'il ne travaille pas.
  function nouvelles(a, nom) {
    if (!a || a.statut !== 'travail') return null;
    var now = Date.now(), vu = a.vuA || (a.tache && a.tache.debutA) || now, s = now - vu;
    var act = (a.journal || []).filter(function (l) { return l.enCours; }).slice(-1)[0];
    var t = s < 10000 ? 'Dernière nouvelle à l’instant' : 'Dernière nouvelle il y a ' + duree(s);
    if (s < 90000) return { texte: t, long: false };
    if (act) return { texte: 'Rassurez-vous, toujours en cours : ' + act.texte + ' (depuis ' + duree(now - act.debutA) + ')', long: true };
    if (s < 600000) return { texte: 'Rassurez-vous, la session de ' + nom + ' est toujours ouverte. ' + t, long: true };
    return { texte: nom + ' n’a rien envoyé depuis ' + duree(s) + '. Sa session est toujours ouverte.', long: true };
  }
  return {
    nb: nb, duree: duree, heure: heure, nouvelles: nouvelles,
    // Mesures d'une tâche en une ligne.
    mesure: function (m) { return nb(m.neufs) + ' tokens · ' + (m.actions || 0) + ' action' + (m.actions > 1 ? 's' : '') + ' · ' + duree(m.ms) + ' de travail'; },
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
