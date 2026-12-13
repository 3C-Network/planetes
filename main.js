// Planètes : processus principal Electron.
// Connexion et présence : Supabase (src/net.js). Agents réels : agents/supervisor.js (Plume, Écho, Raccord, Buzz).
const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const superviseur = require('./agents/supervisor');

app.setAppUserModelId('com.3cnetwork.planetes');

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0d0b1e',
    title: 'Planètes',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  Menu.setApplicationMenu(null);
  // Recopie les avertissements et erreurs de la page dans le terminal (diagnostic).
  win.webContents.on('console-message', (e) => {
    if (e.level === 'warning' || e.level === 'error') console.log('[page ' + e.level + '] ' + e.message);
  });
  // Aucune notification Windows : tout se suit dans l'appli.
  win.webContents.session.setPermissionRequestHandler((_wc, permission, rappel) => rappel(permission !== 'notifications'));
  win.webContents.session.setPermissionCheckHandler((_wc, permission) => permission !== 'notifications');
  superviseur.init(win);
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

// ---------- Mises à jour automatiques ----------
// Seulement dans l'appli installée : au lancement puis toutes les heures, elle regarde la dernière
// version publiée sur GitHub (3C-Network/planetes), la télécharge en arrière-plan, puis propose
// « Redémarrer ». Sans clic, la mise à jour s'installe à la prochaine fermeture de l'appli.
function setupUpdates() {
  if (!app.isPackaged) return;
  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => {
    if (win && !win.isDestroyed()) win.webContents.send('update-ready', info.version);
  });
  autoUpdater.on('error', (err) => console.log('[mise à jour] ' + (err && err.message ? err.message : err)));
  const check = () => autoUpdater.checkForUpdates().catch((err) => console.log('[mise à jour] ' + err.message));
  check();
  setInterval(check, 60 * 60 * 1000);
  ipcMain.on('update-restart', () => autoUpdater.quitAndInstall());
}
ipcMain.handle('app-version', () => app.getVersion());

app.whenReady().then(() => {
  superviseur.demarrer();
  createWindow();
  setupUpdates();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
