// Planètes : processus principal Electron.
// Prototype visuel : aucune session Claude Code n'est lancée, les agents sont simulés.
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

app.setAppUserModelId('Planetes');

function createWindow() {
  const win = new BrowserWindow({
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
      sandbox: true
    }
  });
  Menu.setApplicationMenu(null);
  // Recopie les avertissements et erreurs de la page dans le terminal (diagnostic).
  win.webContents.on('console-message', (e) => {
    if (e.level === 'warning' || e.level === 'error') console.log('[page ' + e.level + '] ' + e.message);
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
