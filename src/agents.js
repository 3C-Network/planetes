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
  var LABEL = { libre: 'Disponible', travail: 'Au travail', dort: 'En pause · limite atteinte', erreur: 'Bloqué', interrompu: 'Interrompu' };
  return {
    available: function () { return !!api; },
    snap: function () { return snap; },
    on: function (fn) { subs.push(fn); if (snap) fn(snap); },
    label: function (st) { return LABEL[st] || st; },
    // Problème qui empêche de lancer un agent, ou '' si tout est prêt.
    blocker: function (s) {
      s = s || snap;
      if (!s || !s.pret || !s.pret.verifie) return 'Vérification de Claude Code…';
      if (!s.pret.installe) return 'Claude Code n’est pas installé sur ce PC.';
      if (!s.pret.connecte) return 'Claude Code n’est pas connecté. Ouvrez un terminal, tapez « claude » et connectez-vous avec votre compte.';
      if (!s.pret.studioOk) return 'Le dossier du studio (agents-video-studio) est introuvable.';
      return '';
    },
    // Problème qui empêche Écho et Raccord de lancer les commandes du studio.
    studioBlocker: function (s) {
      s = s || snap;
      if (!s || !s.pret || !s.pret.verifie) return 'Vérification du studio…';
      if (!s.pret.studioOk) return 'Le dossier du studio (agents-video-studio) est introuvable.';
      if (!s.pret.npm) return 'Node.js (npm) n’est pas installé sur ce PC.';
      if (!s.pret.dependances) return 'Les outils du studio ne sont pas installés : lancez « npm install » dans le dossier studio du dépôt.';
      return '';
    },
    api: api
  };
})();
