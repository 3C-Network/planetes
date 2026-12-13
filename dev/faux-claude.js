// Faux `claude` pour tester le superviseur sans abonnement (développement uniquement).
// Activé par la variable PLANETES_CLAUDE=<chemin de ce fichier>. Il répond à `--version`, à `auth status`
// et, en mode `-p --input-format stream-json`, joue un tour court par message reçu : quelques actions,
// puis une demande de validation (Plume, Raccord après la relecture) ou une livraison (Écho, Bobine, Raccord, Loupe, Buzz).
'use strict';
const args = process.argv.slice(2);
if (args[0] === '--version') { console.log('9.9.9 (faux claude)'); process.exit(0); }
if (args[0] === 'auth') { console.log(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', subscriptionType: 'test' })); process.exit(0); }

const consigne = args[args.indexOf('--append-system-prompt') + 1] || '';
const role = (consigne.match(/Tu es ([^,\s]+)/) || [])[1] || '?';
const reprise = args.indexOf('--resume') >= 0 ? args[args.indexOf('--resume') + 1] : null;
const session = reprise || 'faux-' + role + '-' + Date.now().toString(36);
const PAS = Number(process.env.FAUX_CLAUDE_PAS || 150);
const out = (e) => process.stdout.write(JSON.stringify(e) + '\n');
const outil = (name, input) => out({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

out({ type: 'system', subtype: 'init', session_id: session, mcp_servers: [{ name: 'planetes', status: 'connected' }] });

const DOSSIER = 'productions/2026-12-13_test';
async function tour(texte) {
  const valide = /ACCORDÉE/.test(texte), corrections = /REFUSÉE/.test(texte), suite = /Reprends/.test(texte);
  outil('mcp__planetes__journal', { message: role + ' lit sa consigne' });
  await attendre(PAS);
  if (role === 'Plume') {
    if (valide) { outil('Edit', { file_path: DOSSIER + '/script.md' }); outil('mcp__planetes__livrer', { fichiers: [DOSSIER + '/script.md', DOSSIER + '/sources.md'] }); }
    else {
      outil('WebSearch', { query: 'sujet de test' }); await attendre(PAS);
      outil('Write', { file_path: DOSSIER + '/script.md' }); await attendre(PAS);
      outil('mcp__planetes__demander_validation', { etape: 1, dossier: DOSSIER, titre: 'Vidéo de test', resume: corrections ? 'Corrigé.' : 'Premier jet.' });
    }
  } else if (role === 'Raccord') {
    if (valide) { outil('Bash', { command: 'npm --prefix studio run rendu -- ' + DOSSIER + ' fr --composition=Test --echelle=1' }); await attendre(PAS); outil('mcp__planetes__livrer', { fichiers: ['final.fr.mp4'] }); }
    else if (/Loupe a relu/.test(texte)) {
      outil('Read', { file_path: DOSSIER + '/rendus/relecture.en.md' }); await attendre(PAS);
      outil('Bash', { command: 'npm --prefix studio run rendu -- ' + DOSSIER + ' fr --composition=Test --echelle=0.5' }); await attendre(PAS);
      outil('mcp__planetes__demander_validation', { etape: 2, dossier: DOSSIER, titre: 'Vidéo de test', resume: 'Aperçu corrigé après relecture.' });
    } else {
      outil('Bash', { command: 'npm --prefix studio run verifier' }); await attendre(PAS);
      outil('Bash', { command: 'npm --prefix studio run rendu -- ' + DOSSIER + ' fr --composition=Test --echelle=0.5' }); await attendre(PAS);
      outil('mcp__planetes__livrer', { dossier: DOSSIER, fichiers: ['rendus/Test.fr.mp4'], note: 'Test' });
    }
  } else if (role === 'Bobine') {
    outil('Bash', { command: 'npm --prefix studio run chercher -- "ghast official trailer"' }); await attendre(PAS);
    outil('Bash', { command: 'npm --prefix studio run telecharger -- ' + DOSSIER + ' abcdefghijk --debut=00:10 --fin=00:20' }); await attendre(PAS);
    outil('Bash', { command: 'npm --prefix studio run planche -- ' + DOSSIER + '/sources_video/abcdefghijk_0010-0020.mp4 --pas=2' }); await attendre(PAS);
    outil('Write', { file_path: DOSSIER + '/medias.md' }); await attendre(PAS);
    outil('mcp__planetes__livrer', { dossier: DOSSIER, fichiers: ['medias.md', 'medias/clips/s1_test.mp4'], note: '70 % de la durée en médias réels.' });
  } else if (role === 'Loupe') {
    outil('Bash', { command: 'npm --prefix studio run controle -- ' + DOSSIER + ' en --composition=Test --par-scene=3' }); await attendre(PAS);
    outil('Bash', { command: 'npm --prefix studio run planche -- ' + DOSSIER + '/rendus/controle --filtre=Test.en' }); await attendre(PAS);
    outil('Write', { file_path: DOSSIER + '/rendus/relecture.en.md' }); await attendre(PAS);
    outil('mcp__planetes__livrer', { dossier: DOSSIER, fichiers: ['rendus/relecture.en.md'], note: 'À corriger : 2 points.' });
  } else {
    if (role === 'Écho') { outil('Bash', { command: 'npm --prefix studio run voix -- ' + DOSSIER + ' en' }); await attendre(PAS); outil('Bash', { command: 'npm --prefix studio run aligner -- ' + DOSSIER + ' fr' }); }
    else outil('Write', { file_path: DOSSIER + '/publication.md' });
    await attendre(PAS);
    outil('mcp__planetes__livrer', { fichiers: ['fait.txt'] });
  }
  await attendre(PAS);
  out({ type: 'result', subtype: 'success', is_error: false, session_id: session, result: role + (suite ? ' a repris.' : ' a fini son tour.') });
}

let tampon = '', file = Promise.resolve();
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  tampon += d;
  let i;
  while ((i = tampon.indexOf('\n')) >= 0) {
    const l = tampon.slice(0, i); tampon = tampon.slice(i + 1);
    if (!l.trim()) continue;
    const m = JSON.parse(l);
    file = file.then(() => tour(String(m.message && m.message.content || '')));
  }
});
process.stdin.on('end', () => { file.then(() => process.exit(0)); });
