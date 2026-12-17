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
  idee: (sujet, owner) => ipcRenderer.invoke('agents-idee', String(sujet || ''), String(owner || '')),
  retirerIdee: (id) => ipcRenderer.invoke('agents-retirer-idee', String(id)),
  valider: (agent, decision, remarque) => ipcRenderer.invoke('agents-valider', String(agent), decision === 'ok' ? 'ok' : 'corriger', String(remarque || '')),
  repondre: (agent, texte) => ipcRenderer.invoke('agents-repondre', String(agent), String(texte || '')),
  recadrer: (agent, texte) => ipcRenderer.invoke('agents-recadrer', String(agent), String(texte || '')),
  questionner: (agent, texte) => ipcRenderer.invoke('agents-questionner', String(agent), String(texte || '')),
  arreter: (agent) => ipcRenderer.invoke('agents-arreter', String(agent)),
  reprendre: (agent) => ipcRenderer.invoke('agents-reprendre', String(agent)),
  lancerMontage: () => ipcRenderer.invoke('agents-lancer'),
  modeleRaccord: (m) => ipcRenderer.invoke('agents-modele', String(m || '')),
  ouvrir: (chemin) => ipcRenderer.invoke('agents-ouvrir', String(chemin)),
  choisirStudio: () => ipcRenderer.invoke('agents-choisir-studio'),
  onMaj: (cb) => { ipcRenderer.on('agents-maj', (_e, etat) => cb(etat)); }
});
