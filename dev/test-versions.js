// Teste « Retravailler cette vidéo » : ancienne version rangée, retouche du montage, nouveau script, abandon, retour.
// Electron et les programmes sont simulés ici même : ni Claude ni le studio ne sont lancés. Usage : node dev/test-versions.js
// Tout est joué deux fois : vidéo inscrite dans Root.tsx, puis (« nouveau ») rangée dans son propre dossier.
// Enfin (« sans-voix »), une idée d'une chaîne sans voix, du script au kit : ni Écho ni Bobine.
'use strict';
const Module = require('module'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), { EventEmitter } = require('events'), { PassThrough } = require('stream');
const P = path.join(__dirname, '..') + path.sep, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'versions-')), studio = path.join(tmp, 'studio'), D = 'productions/2026-12-13_test', abs = path.join(studio, D), src = path.join(studio, 'studio/src');
const { spawnSync } = require('child_process'), sans = process.argv[2] === 'sans-voix', nouveau = sans || process.argv[2] === 'nouveau', C = nouveau ? 'compositions/2026-12-13_test/MaVideo.tsx' : 'compositions/MaVideo.tsx';
const code = (n) => (nouveau ? "import {Decor} from '../../scenes/Decor';\nexport const composition = (\n\t<Composition id=\"MaVideo\" component={MaVideo} />);" : "import {Decor} from '../scenes/Decor';") + ' // code ' + n;
const ecrire = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); }, lire = (f) => fs.readFileSync(f, 'utf8'), ici = (f) => fs.existsSync(path.join(abs, f));
ecrire(path.join(studio, 'AGENTS.md'), '#'); ecrire(path.join(studio, 'studio/package.json'), JSON.stringify({ scripts: nouveau ? { rythme: 'x' } : {} })); ecrire(path.join(studio, '.claude/skills/script/SKILL.md'), '#'); ecrire(path.join(studio, 'chaines/crash-test/charte.md'), '# C\n\n## Voix\n\n- Chaîne **sans voix** : l’écrire par la ligne `> Production : **sans voix**.`\n> Production : **sans voix**.\n');
ecrire(path.join(studio, 'chaines/muette/charte.md'), '# Charte de la chaîne « Muette »\r\n\r\n> Production : **sans voix**.\r\n\r\n## Thème\r\n');
ecrire(path.join(src, 'Root.tsx'), nouveau ? "const videos = require.context('./compositions', true, /x/);" : "import {autre, MaVideo} from './compositions/MaVideo';\n<Composition id=\"MaVideo\" component={MaVideo} />");
ecrire(path.join(src, C), code('v1')); if (nouveau) ecrire(path.join(src, 'compositions/2026-12-13_test/reglages.json'), '{}'); ecrire(path.join(src, 'scenes/Decor.tsx'), "import React from 'react';"); ecrire(path.join(src, 'scenes/Autre.tsx'), '');
for (const [f, t] of Object.entries({ 'script.md': 'script v1', 'sources.md': 's', 'publication.md': 'kit v1', 'medias.md': 'm', 'narration.en.json': '{}', 'narration.fr.json': '{}', 'motscles.json': '{}', 'audio/voix.en.wav': 'voix v1', 'medias/images/a.png': 'x',
  'rendus/MaVideo.en.mp4': 'en v1', 'rendus/MaVideo.fr.mp4': 'fr v1', 'rendus/MaVideo.en.apercu.mp4': 'a', 'rendus/controle/x.png': 'x', 'cout.json': JSON.stringify({ titre: 'Ma vidéo', chaine: 'crash-test', total: { neufs: 5, limite: 0.1 }, agents: { plume: { neufs: 5, limite: 0.1, modele: 'claude-sonnet-5-5' } } }) })) ecrire(path.join(abs, f), t);
ecrire(path.join(tmp, 'agents.json'), JSON.stringify({ reglages: { studioDir: studio, owner: 'T' }, agents: {} }));

// Faux claude : chaque agent fait sa part dès son premier message, sauf s'il est dans `muets`.
let consigne = ''; const recus = [], vivants = new Set(), muets = new Set(); let rendus = 0;
const spawn = (exe, args) => {
  const p = new EventEmitter(); p.pid = 1 + Math.floor(Math.random() * 1e6); p.exitCode = null; p.stdout = new PassThrough(); p.stderr = new PassThrough(); p.stdin = new PassThrough();
  if (/run rendu/.test(exe)) { // le rendu final de l'appli
    const [, d, l, c] = exe.match(/-- (\S+) (\w\w) --composition=(\w+)/), f = path.join(studio, d, 'rendus', c + '.' + l + '.provisoire.mp4');
    setTimeout(() => { rendus++; ecrire(f, l + ' v2'); p.stdout.write('✔ ' + f + ' (1 s)\n'); setTimeout(() => { p.exitCode = 0; p.emit('close', 0); }, 10); }, 20);
    return p;
  }
  vivants.add(p); p.mort = () => { if (vivants.delete(p)) p.emit('exit', 0); };
  const out = (o) => p.stdout.write(JSON.stringify(o) + '\n');
  p.stdin.on('data', (b) => String(b).split('\n').filter(Boolean).forEach((l) => {
    const t = JSON.parse(l).message.content, qui = (args.join(' ').match(/Tu es ([^ ,]+),/) || [])[1]; recus.push({ qui, t }); if (qui === 'Raccord') consigne = args.join(' ');
    out({ type: 'system', subtype: 'init', session_id: 's' + p.pid, mcp_servers: [{ name: 'planetes', status: 'connected' }] });
    if (muets.has(qui)) return;
    const outil = (n, input) => out({ type: 'assistant', message: { id: 'm' + recus.length + n, model: 'claude-sonnet-5-5', usage: { output_tokens: 10 }, content: [{ type: 'tool_use', id: 'o' + recus.length + n, name: 'mcp__planetes__' + n, input }] } });
    const accord = /ACCORDÉE/.test(t);
    if (qui === 'Plume' && !accord) { ecrire(path.join(abs, 'script.md'), sans ? '# Titre\n\n- **Chaîne :** muette\n' : 'script v2'); outil('demander_validation', { etape: 1, dossier: D, titre: 'Ma vidéo' }); }
    else if (qui === 'Raccord' && /une seule fois/.test(t)) { for (const x of ['en', 'fr']) ecrire(path.join(abs, 'rendus/MaVideo.' + x + '.apercu.mp4'), 'a2'); outil('demander_validation', { etape: 2, dossier: D, titre: 'Ma vidéo' }); }
    else { if (qui === 'Écho') ecrire(path.join(abs, 'audio/voix.en.wav'), 'voix v2'); if (qui === 'Buzz') ecrire(path.join(abs, 'publication.md'), 'kit v2'); outil('livrer', { fichiers: [], note: 'n' }); }
    out({ type: 'result', subtype: 'success', is_error: false, session_id: 's' + p.pid });
  }));
  p.stdin.on('end', p.mort); return p;
};
const execFile = (exe, args, o, cb) => { if (exe === 'taskkill') { for (const p of vivants) if (String(p.pid) === args[1]) setTimeout(p.mort, 10); return cb && cb(); } setTimeout(() => cb(null, /where|which/.test(exe) ? 'C:/claude.exe' : args.includes('auth') ? '{"loggedIn":true}' : '9.9.9', ''), 1); };
const h = {}, el = { app: { getPath: () => tmp, on() {} }, ipcMain: { handle: (k, f) => { h[k] = f; } }, dialog: {}, shell: {}, powerSaveBlocker: { start: () => 1, stop() {} }, powerMonitor: { isOnBatteryPower: () => false, on() {} } };
const charge = Module._load; Module._load = function (r, ...a) { return r === 'electron' ? el : r === 'child_process' ? { spawn, execFile } : charge.call(this, r, ...a); };
process.env.PLANETES_CLAUDE = P + 'dev/x.js'; delete process.env.PLANETES_RENDU;
const s = require(P + 'agents/supervisor.js'); s.init({ isDestroyed: () => false, webContents: { send() {} } }); s.demarrer();
const ipc = (k, ...a) => h[k](null, ...a), dodo = (t) => new Promise((r) => setTimeout(r, t)), etat = () => ipc('agents-etat'), video = async () => (await ipc('agents-terminees')).videos[0];
const attendre = async (f, quoi) => { for (let i = 0; i < 150; i++) { if (await f()) return; await dodo(20); } const e = await etat(); throw new Error('jamais : ' + quoi + ' ' + Object.entries(e.agents).map(([k, a]) => k + ' ' + a.statut + ' ' + (a.erreur || a.blocage)).join(', ')); };
const statut = async (id) => (await etat()).agents[id].statut, dernier = (qui) => recus.filter((r) => r.qui === qui).pop().t;

(async () => {
  await ipc('agents-verifier'); await ipc('agents-production', true);
  if (sans) {
    // Idée sans chaîne choisie : Plume la note dans script.md, Planètes l'y lit.
    fs.rmSync(abs, { recursive: true }); muets.add('Loupe');
    assert.ok((await ipc('agents-idee', 'Une idée', 'T', '')).ok);
    await attendre(async () => (await statut('plume')) === 'attente', 'validation 1');
    await ipc('agents-valider', 'plume', 'ok', '');
    await attendre(async () => (await statut('loupe')) === 'travail', 'relecture');
    const b = dernier('Raccord'); assert.ok(/chaîne est sans voix/.test(b) && /voix=\{false\}/.test(b) && !/Bobine de|medias\.md\./.test(b), b);
    let e = await etat(); assert.deepStrictEqual(e.jonctions, {}); assert.ok(e.agents.loupe.tache.sansVoix && /chaîne sans voix/.test(dernier('Loupe')));
    assert.strictEqual(e.agents.raccord.tache.cumul.neufs, e.agents.plume.tache.mesure.neufs, 'le compte de Plume suit');
    await ipc('agents-production', false); muets.clear(); await ipc('agents-production', true); // arrêt au milieu : la suite ne change pas
    await attendre(async () => (await statut('raccord')) === 'attente', 'validation 2'); ecrire(path.join(src, C), code('v1'));
    await ipc('agents-valider', 'raccord', 'ok', '');
    await attendre(async () => ici('publication.md') && (await statut('buzz')) === 'libre', 'kit');
    assert.deepStrictEqual([...new Set(recus.map((x) => x.qui))], ['Plume', 'Raccord', 'Loupe', 'Buzz'], 'ni Écho ni Bobine');
    assert.deepStrictEqual((await video()).rendus.length, 2);
    // Retouche, puis idée confiée avec sa chaîne : Plume est prévenue.
    const r = await ipc('agents-retravailler', D, 'montage', 'Plus vif'); assert.ok(r.ok, r.erreur);
    await attendre(async () => (await statut('raccord')) === 'attente', 'retouche'); assert.ok(/Le script ne change pas/.test(dernier('Raccord')) && !/horodatages/.test(dernier('Raccord')));
    muets.add('Plume'); assert.ok((await ipc('agents-idee', 'Autre', 'T', 'muette')).ok);
    await attendre(async () => (await statut('plume')) === 'travail' && /Autre/.test(dernier('Plume')), 'Plume'); assert.ok(/chaîne sans voix/.test(dernier('Plume')));
    console.log('Versions (chaîne sans voix) : tous les tests passent.');
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (x) { /* nettoyé plus tard */ }
    process.exit(0);
  }
  let v = await video(); assert.deepStrictEqual([v.version, v.anciennes, v.enCours], [1, [], false]);
  assert.deepStrictEqual(v.cout, { total: { neufs: 5, actions: 0, ms: 0, limite: 0.1 }, agents: [{ nom: 'Plume', modele: 'claude-sonnet-5-5', neufs: 5, actions: 0, ms: 0, limite: 0.1 }] });
  // Refus : sans remarque, hors des productions, une ancienne version.
  for (const x of [[D, 'montage', ' '], ['productions/../x', 'montage', 'r'], ['productions/absent', 'script', 'r'], [D, 'autre', 'r']]) assert.ok(!(await ipc('agents-retravailler', ...x)).ok);

  // 1. Retoucher le montage : Raccord seul, puis validation 2, rendu final, kit.
  let r = await ipc('agents-retravailler', D, 'montage', 'Accroche trop lente'); assert.ok(r.ok, r.erreur);
  assert.deepStrictEqual([r.videos[0].version, r.videos[0].enCours, r.videos[0].rendus.length, r.videos[0].anciennes[0].rendus.length], [2, true, 0, 2]);
  assert.ok(!(await ipc('agents-retravailler', D, 'script', 'r')).ok, 'déjà en chantier'); assert.ok(!(await ipc('agents-revenir', D)).ok);
  assert.ok(!(await ipc('agents-retravailler', D + '/versions/v1', 'script', 'r')).ok, 'pas une ancienne version');
  assert.ok(ici('versions/v1/rendus/MaVideo.en.mp4') && !ici('versions/v1/rendus/controle') && ici('audio/voix.en.wav') && ici('medias/images/a.png') && !ici('versions/v1/medias'));
  assert.ok(ici('versions/v1/montage/' + C) && (!nouveau || ici('versions/v1/montage/compositions/2026-12-13_test/reglages.json')) && ici('versions/v1/montage/scenes/Decor.tsx') && !ici('versions/v1/montage/scenes/Autre.tsx'));
  await attendre(async () => (await statut('raccord')) === 'attente', 'validation 2');
  assert.ok(/version 2/.test(dernier('Raccord')) && /Accroche trop lente/.test(dernier('Raccord')) && /composition MaVideo/.test(dernier('Raccord')) && /Chaîne de cette vidéo : crash-test/.test(dernier('Raccord')));
  assert.ok(dernier('Raccord').includes('Son code est dans studio/src/' + C + '.'));
  assert.ok(nouveau ? /dans son propre dossier/.test(consigne) && /rythme --/.test(consigne) : /Déclare la composition dans studio\/src\/Root/.test(consigne) && !/rythme --/.test(consigne));
  fs.writeFileSync(path.join(src, C), code('v2'));
  await ipc('agents-valider', 'raccord', 'ok', '');
  await attendre(async () => lire(path.join(abs, 'publication.md')) === 'kit v2' && (await statut('buzz')) === 'libre', 'kit v2');
  assert.ok(/version 2/.test(dernier('Buzz'))); assert.deepStrictEqual([...new Set(recus.map((x) => x.qui))], ['Raccord', 'Buzz']);
  v = await video(); assert.deepStrictEqual([v.enCours, v.rendus.length, v.titre], [false, 2, 'Ma vidéo']);
  assert.strictEqual(lire(path.join(abs, 'rendus/MaVideo.en.mp4')), 'en v2'); assert.strictEqual(lire(path.join(abs, 'versions/v1/rendus/MaVideo.en.mp4')), 'en v1'); assert.strictEqual(lire(path.join(abs, 'versions/v1/publication.md')), 'kit v1');
  assert.strictEqual(lire(path.join(abs, 'montage', C)), code('v2'));
  assert.deepStrictEqual([v.cout.agents.map((x) => x.nom), v.anciennes[0].cout.agents.map((x) => x.nom)], [['Raccord', 'Buzz'], ['Plume']], 'un coût par version');
  const c1 = JSON.parse(lire(path.join(abs, 'versions/v1/cout.json'))), c2 = JSON.parse(lire(path.join(abs, 'cout.json'))); assert.ok(c1.agents.plume && !c2.agents.plume && c2.agents.raccord && c2.version === 2);
  r = await ipc('agents-publiee', D, { plateforme: 'TikTok', langue: 'FR', lien: 'https://exemple.fr/v', date: '2026-12-17' }); assert.strictEqual(r.videos[0].publiee[0].version, 2);

  // 2. Repartir du script, puis abandonner et revenir : rien ne manque, code compris.
  muets.add('Raccord');
  r = await ipc('agents-retravailler', D, 'script', 'Autre angle'); assert.ok(r.ok, r.erreur);
  r = await ipc('agents-publiee', D, { plateforme: 'TikTok', langue: 'EN', lien: 'https://exemple.fr/w', date: '2026-12-17' }); assert.strictEqual(r.videos[0].publiee[1].version, 2, 'la version 3 n’existe pas encore');
  assert.ok(!ici('audio') && ici('versions/v2/audio/voix.en.wav') && ici('versions/v2/narration.fr.json') && ici('script.md') && ici('medias.md'));
  await attendre(async () => (await statut('plume')) === 'attente', 'validation 1');
  assert.ok(/Autre angle/.test(dernier('Plume')) && /Version : 3/.test(dernier('Plume')));
  await ipc('agents-valider', 'plume', 'ok', '');
  await attendre(async () => (await statut('raccord')) === 'travail', 'montage');
  assert.ok(/refais les narrations/.test(dernier('Écho')) && recus.some((x) => x.qui === 'Bobine' && /ne cherche que ce qui manque/.test(x.t)) && /Adapte-la au nouveau script/.test(dernier('Raccord')));
  fs.writeFileSync(path.join(src, C), code('v3 en cours'));
  await ipc('agents-arreter', 'raccord');
  v = await video(); assert.deepStrictEqual([v.enCours, v.version, v.rendus.length], [false, 3, 0]);
  r = await ipc('agents-revenir', D); assert.ok(r.ok, r.erreur); v = r.videos[0];
  assert.deepStrictEqual([v.version, v.rendus.length, v.anciennes.length], [2, 2, 1]);
  assert.deepStrictEqual([lire(path.join(abs, 'script.md')), lire(path.join(abs, 'audio/voix.en.wav')), lire(path.join(abs, 'publication.md'))], ['script v1', 'voix v1', 'kit v2']);
  assert.strictEqual(lire(path.join(src, C)), code('v2'));
  assert.deepStrictEqual([lire(path.join(abs, 'versions/brouillon-v3/script.md')), lire(path.join(abs, 'versions/brouillon-v3/montage', C)), lire(path.join(abs, 'versions/brouillon-v3/audio/voix.en.wav'))], ['script v2', code('v3 en cours'), 'voix v2']);

  // 3. Retirée de la file avant d'avoir commencé : l'ancienne reprend sa place.
  await ipc('agents-production', false);
  r = await ipc('agents-retravailler', D, 'script', 'Encore'); assert.ok(r.ok && r.videos[0].enCours);
  const i = (await etat()).idees; assert.ok(i.length === 1 && /^Version 3 de « Ma vidéo »$/.test(i[0].sujet));
  assert.ok((await ipc('agents-retirer-idee', i[0].id)).ok); v = await video(); assert.deepStrictEqual([v.version, v.rendus.length, v.enCours], [2, 2, false]);

  // 4. Un fichier refuse de bouger : rien n'est déplacé à moitié.
  const vrai = fs.renameSync; fs.renameSync = (a, b) => { if (/audio$/.test(a)) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return vrai(a, b); };
  r = await ipc('agents-retravailler', D, 'script', 'Encore'); fs.renameSync = vrai;
  assert.ok(!r.ok && /fermez le lecteur/.test(r.erreur)); v = await video(); assert.deepStrictEqual([v.version, v.rendus.length, ici('versions/v2'), v.titre], [2, 2, false, 'Ma vidéo']);
  // Studio mis à jour, code déplacé dans le dossier de la vidéo : la copie gardée suit.
  if (!nouveau) {
    const V = require(P + 'agents/versions.js'), N = 'compositions/2026-12-13_test/MaVideo.tsx';
    assert.ok(V.montageAJour(studio, abs, 'MaVideo'));
    ecrire(path.join(src, N), 'export const composition = <Composition id="MaVideo" />;'); fs.rmSync(path.join(src, C)); fs.writeFileSync(path.join(src, 'Root.tsx'), 'require.context(1)');
    assert.ok(!V.montageAJour(studio, abs, 'MaVideo') && V.parDossier(studio) && V.fichierDe(studio, 'MaVideo') === 'studio/src/' + N);
  }
  // 5. Sans le code, pas de retouche ; le script reste possible.
  fs.rmSync(path.join(abs, 'montage'), { recursive: true }); fs.writeFileSync(path.join(src, 'Root.tsx'), ''); fs.rmSync(path.join(src, 'compositions'), { recursive: true });
  r = await ipc('agents-retravailler', D, 'montage', 'x'); assert.ok(!r.ok && /introuvable sur ce PC/.test(r.erreur) && !ici('versions/v2'));
  assert.ok((await ipc('agents-retravailler', D, 'script', 'x')).ok);
  console.log('Versions (' + (nouveau ? 'un dossier par vidéo' : 'Root.tsx') + ') : tous les tests passent.');
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* nettoyé plus tard */ }
  process.exit(spawnSync(process.execPath, [__filename, nouveau ? 'sans-voix' : 'nouveau'], { stdio: 'inherit' }).status);
})().catch((e) => { console.error('ÉCHEC : ' + e.stack); process.exit(1); });
