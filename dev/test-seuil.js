// Teste le seuil de limite des agents et les rendus finaux des vidéos terminées. Electron et les programmes sont simulés
// ici même : rien n'est lancé, ni Claude ni son faux. Usage : node dev/test-seuil.js
'use strict';
const Module = require('module'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), { EventEmitter } = require('events'), { PassThrough } = require('stream');
const P = path.join(__dirname, '..') + path.sep, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seuil-')), studio = path.join(tmp, 'studio'), D = 'productions/2026-12-13_test';
fs.mkdirSync(path.join(studio, '.claude/skills/script'), { recursive: true }); fs.mkdirSync(path.join(studio, D, 'rendus'), { recursive: true });
fs.writeFileSync(path.join(studio, 'AGENTS.md'), '#'); fs.writeFileSync(path.join(studio, '.claude/skills/script/SKILL.md'), '#');
for (const f of ['publication.md', 'rendus/T.en.mp4', 'rendus/T.en.apercu.mp4', 'rendus/T.fr.mp4', 'rendus/T.fr.nouveau.mp4', 'rendus/T.fr.provisoire.mp4']) fs.writeFileSync(path.join(studio, D, f), 'x');
fs.utimesSync(path.join(studio, D, 'rendus/T.fr.mp4'), 1, 1);
fs.writeFileSync(path.join(tmp, 'agents.json'), JSON.stringify({ reglages: { studioDir: studio, owner: 'T' }, agents: {} }));
let util = 0.5, fin = Math.round(Date.now() / 1000) + 7200; const recus = [], vivants = new Set();
const spawn = (exe, args) => { const p = new EventEmitter(); p.pid = Math.floor(Math.random() * 1e6) + 1; p.stdout = new PassThrough(); p.stderr = new PassThrough(); p.stdin = new PassThrough(); vivants.add(p);
  const out = (o) => p.stdout.write(JSON.stringify(o) + '\n'); p.mort = () => { if (vivants.delete(p)) p.emit('exit', 0); };
  const outil = (k, name, input) => out({ type: 'assistant', message: { id: p.pid + '-' + k, model: 'claude-sonnet-5-5', usage: { output_tokens: 10 }, content: [{ type: 'tool_use', id: p.pid + 'o' + k, name, input }] } });
  p.stdin.on('data', (d) => String(d).split('\n').filter(Boolean).forEach((l) => { recus.push({ texte: JSON.parse(l).message.content, reprise: args.includes('--resume') });
    out({ type: 'system', subtype: 'init', session_id: 'b', mcp_servers: [{ name: 'planetes', status: 'connected' }] });
    out({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: fin, rateLimitType: 'five_hour', unifiedWindows: { five_hour: { utilization: util, resetsAt: fin, status: 'allowed' } } } });
    let k = 0; const t = setInterval(() => { if (!vivants.has(p)) return clearInterval(t); outil(k++, 'Read', { file_path: 'x' }); }, 30); }));
  p.stdin.on('end', p.mort); return p; };
const execFile = (exe, args, o, cb) => { if (exe === 'taskkill') { for (const p of vivants) if (String(p.pid) === args[1]) setTimeout(p.mort, 40); return cb && cb(); } setTimeout(() => cb(null, /where|which/.test(exe) ? 'C:/claude.exe' : args.includes('auth') ? '{"loggedIn":true}' : '9.9.9', ''), 1); };
const h = {}, el = { app: { getPath: () => tmp, on() {} }, ipcMain: { handle: (k, f) => { h[k] = f; } }, dialog: {}, shell: {}, powerSaveBlocker: { start: () => 1, stop() {} }, powerMonitor: { isOnBatteryPower: () => false, on() {} } };
const c = Module._load; Module._load = function (r, ...a) { return r === 'electron' ? el : r === 'child_process' ? { spawn, execFile } : c.call(this, r, ...a); };
process.env.PLANETES_CLAUDE = P + 'dev/x.js';
const s = require(P + 'agents/supervisor.js'); s.init({ isDestroyed: () => false, webContents: { send() {} } }); s.demarrer();
const ipc = (k, ...a) => h[k](null, ...a), dodo = (t) => new Promise((r) => setTimeout(r, t)), etat = () => ipc('agents-etat'), pl = async () => (await etat()).agents.plume;
(async () => {
  await ipc('agents-verifier');
  assert.strictEqual((await etat()).reglages.seuil, 1, 'par défaut : toute la limite');
  for (const x of [5, 0, 105, 'a']) assert.ok(!(await ipc('agents-seuil', x)).ok, 'refusé : ' + x);
  const t = (await ipc('agents-terminees')).videos; 
  assert.deepStrictEqual(t[0].rendus, [{ langue: 'en', chemin: D + '/rendus/T.en.mp4' }, { langue: 'fr', chemin: D + '/rendus/T.fr.nouveau.mp4' }]);
  await ipc('agents-seuil', 60); await ipc('agents-production', true); await ipc('agents-idee', 'Sujet');
  await dodo(150); assert.strictEqual((await pl()).statut, 'travail', 'sous le seuil, il travaille'); assert.strictEqual((await pl()).modele, 'claude-sonnet-5-5');
  // Seuil abaissé sous l'usage : arrêt avant l'action suivante, session gardée, plus aucun programme.
  await ipc('agents-seuil', 45); await dodo(150); let a = await pl();
  assert.strictEqual(a.statut, 'dort'); assert.ok(a.seuil && a.sessionId === 'b' && a.repriseA === fin * 1000); assert.strictEqual(vivants.size, 0);
  const n = recus.length; await dodo(150); assert.strictEqual(recus.length, n, 'rien ne part');
  // « Continuer quand même » : même session, message de coupure.
  await ipc('agents-ignorer-seuil'); await dodo(150); a = await pl();
  assert.strictEqual(a.statut, 'travail'); assert.ok((await etat()).seuilIgnore); assert.ok(recus[n].reprise && /mis en pause : la part/.test(recus[n].texte)); assert.strictEqual(recus.length, n + 1);
  // Régler de nouveau le seuil annule l'exception ; le relever réveille.
  await ipc('agents-seuil', 50); await dodo(150); assert.strictEqual((await pl()).statut, 'dort');
  await ipc('agents-seuil', 80); await dodo(150); assert.strictEqual((await pl()).statut, 'travail'); assert.strictEqual(recus.length, n + 2);
  // Arrêt et redémarrage de la production au-delà du seuil : il se rendort sans rien envoyer.
  await ipc('agents-seuil', 50); await dodo(150); await ipc('agents-production', false); assert.strictEqual((await pl()).statut, 'pause');
  await ipc('agents-production', true); await dodo(100); a = await pl(); assert.strictEqual(a.statut, 'dort'); assert.strictEqual(recus.length, n + 2); assert.ok(/mis en pause/.test(a.aEnvoyer));
  await ipc('agents-arreter', 'plume');
  // Idée ajoutée au-delà du seuil : gardée avec son premier message.
  await ipc('agents-idee', 'Autre'); await dodo(80); a = await pl(); assert.strictEqual(a.statut, 'dort'); assert.ok(/Autre/.test(a.aEnvoyer)); assert.strictEqual(recus.length, n + 2);
  await ipc('agents-seuil', 100); await dodo(120); assert.ok(/Autre/.test(recus[n + 2].texte)); assert.strictEqual((await pl()).statut, 'travail');
  console.log('Seuil et rendus finaux : tous les tests passent.');
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* nettoyé plus tard */ }
  process.exit(0);
})().catch((e) => { console.error('ÉCHEC : ' + e.message); process.exit(1); });
