// Pont minimal entre la page et le processus principal : version, mises à jour et agents.
// La page n'a jamais accès à Node : elle demande, le processus principal vérifie et agit.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('planetesApp', {
  version: () => ipcRenderer.invoke('app-version'),
  onUpdateReady: (cb) => { ipcRenderer.on('update-ready', (_e, version) => cb(String(version || ''))); },
  restartToUpdate: () => ipcRenderer.send('update-restart')
});

contextBridge.exposeInMainWorld('planetesAgents', {
  etat: () => ipcRenderer.invoke('agents-etat'),
  verifier: () => ipcRenderer.invoke('agents-verifier'),
  production: (on) => ipcRenderer.invoke('agents-production', !!on),
  idee: (sujet, owner, chaine) => ipcRenderer.invoke('agents-idee', String(sujet || ''), String(owner || ''), String(chaine || '')),
  maChaine: (c) => ipcRenderer.invoke('agents-ma-chaine', String(c || '')),
  creerChaine: (id) => ipcRenderer.invoke('agents-creer-chaine', String(id || '')),
  terminees: () => ipcRenderer.invoke('agents-terminees'),
  marquerPubliee: (dossier, e) => ipcRenderer.invoke('agents-publiee', String(dossier || ''), {
    chaine: String(e.chaine || ''), plateforme: String(e.plateforme || ''), langue: String(e.langue || ''), lien: String(e.lien || ''), date: String(e.date || '') }),
  retravailler: (dossier, mode, remarques) => ipcRenderer.invoke('agents-retravailler', String(dossier || ''), mode === 'script' ? 'script' : 'montage', String(remarques || '')),
  revenirVersion: (dossier) => ipcRenderer.invoke('agents-revenir', String(dossier || '')),
  retirerPubliee: (dossier, n) => ipcRenderer.invoke('agents-retirer-publiee', String(dossier || ''), Number(n)),
  lireMd: (rel) => ipcRenderer.invoke('agents-lire-md', String(rel || '')),
  ecrireMd: (rel, texte, mtime) => ipcRenderer.invoke('agents-ecrire-md', String(rel || ''), String(texte), Number(mtime)),
  retirerIdee: (id) => ipcRenderer.invoke('agents-retirer-idee', String(id)),
  valider: (agent, decision, remarque) => ipcRenderer.invoke('agents-valider', String(agent), decision === 'ok' ? 'ok' : 'corriger', String(remarque || '')),
  repondre: (agent, texte) => ipcRenderer.invoke('agents-repondre', String(agent), String(texte || '')),
  recadrer: (agent, texte) => ipcRenderer.invoke('agents-recadrer', String(agent), String(texte || '')),
  questionner: (agent, texte) => ipcRenderer.invoke('agents-questionner', String(agent), String(texte || '')),
  arreter: (agent) => ipcRenderer.invoke('agents-arreter', String(agent)),
  reprendre: (agent) => ipcRenderer.invoke('agents-reprendre', String(agent)),
  lancerMontage: () => ipcRenderer.invoke('agents-lancer'),
  modeleRaccord: (m) => ipcRenderer.invoke('agents-modele', String(m || '')),
  seuil: (p) => ipcRenderer.invoke('agents-seuil', Number(p)),
  ignorerSeuil: () => ipcRenderer.invoke('agents-ignorer-seuil'),
  ouvrir: (chemin) => ipcRenderer.invoke('agents-ouvrir', String(chemin)),
  choisirStudio: () => ipcRenderer.invoke('agents-choisir-studio'),
  onMaj: (cb) => { ipcRenderer.on('agents-maj', (_e, etat) => cb(etat)); }
});
