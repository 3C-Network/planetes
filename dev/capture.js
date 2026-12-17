// Captures d'écran pour le développement : lance la page de démo, joue un scénario, enregistre des PNG.
// Usage : npx electron dev/capture.js <scenario.json>
// scenario.json : { "page": "dev/demo.html", "etapes": [ { "js": "...", "attente": 1500, "png": "chemin.png" } ] }
// Avec "agents": true, la page reçoit le vrai superviseur, branché sur le faux claude (dev/faux-claude.js)
// et sur un studio jetable : on voit l'usine en mode réel sans abonnement.
'use strict';
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const scenario = JSON.parse(fs.readFileSync(process.argv[process.argv.length - 1], 'utf8'));
let superviseur = null;
if (scenario.agents) {
  const os = require('os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'planetes-capture-')), studio = path.join(tmp, 'studio');
  fs.mkdirSync(path.join(studio, '.claude', 'skills', 'script'), { recursive: true });
  fs.writeFileSync(path.join(studio, 'AGENTS.md'), '# capture');
  fs.writeFileSync(path.join(studio, '.claude', 'skills', 'script', 'SKILL.md'), '# capture');
  // "fichiers" : { "chemin/dans/le/studio": "contenu" }, par exemple des chartes ou une vidéo terminée.
  for (const [f, texte] of Object.entries(scenario.fichiers || {})) { fs.mkdirSync(path.dirname(path.join(studio, f)), { recursive: true }); fs.writeFileSync(path.join(studio, f), texte); }
  app.setPath('userData', tmp);
  // "etat" : ce que le superviseur retrouve au lancement en plus (par exemple un etalon, pour voir les parts de la limite).
  fs.writeFileSync(path.join(tmp, 'agents.json'), JSON.stringify(Object.assign({ reglages: { studioDir: studio, owner: 'Pierre' }, idees: scenario.idees || [] }, scenario.etat)));
  process.env.PLANETES_CLAUDE = path.join(__dirname, 'faux-claude.js');
  process.env.PLANETES_RENDU = path.join(__dirname, 'faux-rendu.js');
  process.env.FAUX_CLAUDE_PAS = String(scenario.pas || 1500);
  superviseur = require('../agents/supervisor');
  ipcMain.handle('app-version', () => '1.0.0');
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  if (superviseur) superviseur.demarrer();
  const win = new BrowserWindow({
    width: scenario.largeur || 1440, height: scenario.hauteur || 900, show: false, paintWhenInitiallyHidden: true,
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false, preload: superviseur ? path.join(__dirname, '..', 'preload.js') : undefined }
  });
  win.webContents.on('console-message', (e) => { if (e.level === 'warning' || e.level === 'error') console.log('[page ' + e.level + '] ' + e.message); });
  if (superviseur) superviseur.init(win);
  await win.loadFile(path.join(__dirname, '..', scenario.page || 'dev/demo.html'));
  await pause(800);
  for (const e of scenario.etapes) {
    if (e.js) {
      try { const r = await win.webContents.executeJavaScript(e.js); if (r !== undefined) console.log('[js] ' + JSON.stringify(r)); }
      catch (err) { console.log('[js erreur] ' + err.message); }
    }
    await pause(e.attente || 500);
    if (e.png) {
      // Une fenêtre cachée ne repeint pas d'elle-même : on force un rendu avant la capture.
      win.webContents.invalidate(); await pause(400);
      await win.webContents.capturePage(); win.webContents.invalidate(); await pause(400);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(e.png, img.toPNG());
      console.log('capture : ' + e.png);
    }
  }
  app.quit();
});
