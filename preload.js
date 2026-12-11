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
  proposer: (agent, sujet, owner) => ipcRenderer.invoke('agents-proposer', String(agent), String(sujet), String(owner || '')),
  valider: (agent, decision, remarque) => ipcRenderer.invoke('agents-valider', String(agent), decision === 'ok' ? 'ok' : 'corriger', String(remarque || '')),
  repondre: (agent, texte) => ipcRenderer.invoke('agents-repondre', String(agent), String(texte || '')),
  lancer: (agent) => ipcRenderer.invoke('agents-lancer', String(agent)),
  arreter: (agent) => ipcRenderer.invoke('agents-arreter', String(agent)),
  reprendre: (agent) => ipcRenderer.invoke('agents-reprendre', String(agent)),
  ouvrir: (chemin) => ipcRenderer.invoke('agents-ouvrir', String(chemin)),
  choisirStudio: () => ipcRenderer.invoke('agents-choisir-studio'),
  onMaj: (cb) => { ipcRenderer.on('agents-maj', (_e, etat) => cb(etat)); }
});
