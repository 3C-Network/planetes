// Pont minimal entre la page et le processus principal : uniquement les mises à jour et le numéro de version.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('planetesApp', {
  version: () => ipcRenderer.invoke('app-version'),
  onUpdateReady: (cb) => { ipcRenderer.on('update-ready', (_e, version) => cb(String(version || ''))); },
  restartToUpdate: () => ipcRenderer.send('update-restart')
});
