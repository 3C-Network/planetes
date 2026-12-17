// Faux `claude` pour tester le superviseur sans abonnement (développement uniquement).
// Activé par la variable PLANETES_CLAUDE=<chemin de ce fichier>. Il répond à `--version`, à `auth status`
// et, en mode `-p --input-format stream-json`, joue un tour court par message reçu : quelques actions,
// puis une demande de validation (Plume, Raccord après la relecture) ou une livraison (Écho, Bobine, Raccord, Loupe, Buzz).
'use strict';
const args = process.argv.slice(2);
if (args[0] === '--version') { console.log('9.9.9 (faux claude)'); process.exit(0); }
if (args[0] === 'auth') { console.log(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', subscriptionType: 'test' })); process.exit(0); }

const consigne = args[args.indexOf('--append-system-prompt') + 1] || '';
const fs = require('fs');
const role = (consigne.match(/Tu es ([^,\s]+)/) || [])[1] || '?';
const reprise = args.indexOf('--resume') >= 0 ? args[args.indexOf('--resume') + 1] : null;
const session = reprise || 'faux-' + role + '-' + Date.now().toString(36);
const PAS = Number(process.env.FAUX_CLAUDE_PAS || 150);
const out = (e) => process.stdout.write(JSON.stringify(e) + '\n');
// Le modèle demandé (--model sonnet → claude-sonnet-faux) ; sans choix, celui « du compte » : Opus.
const MODELE = args.indexOf('--model') >= 0 ? 'claude-' + args[args.indexOf('--model') + 1] + '-faux' : 'claude-opus-faux';
// Fichier MONTE ({ n, fin }) dans le studio : chaque session monte la limite d'un point, dans la même fenêtre,
// et ses réponses relisent un gros contexte. Les relevés suffisent alors à estimer la part de la limite.
let monte = null;
if (fs.existsSync('MONTE')) { monte = JSON.parse(fs.readFileSync('MONTE', 'utf8')); monte.n += 1; fs.writeFileSync('MONTE', JSON.stringify(monte)); }
// Comme le vrai : chaque réponse annonce ses tokens au début (compte partiel) et à la fin (compte exact),
// et chaque action reçoit son résultat plus tard.
let num = 0, enAttente = [];
const TOKENS = { input_tokens: 2, cache_creation_input_tokens: 898, cache_read_input_tokens: monte ? 1000000 : 5000 };
function outil(name, input, refus) {
  num += 1;
  const rep = 'msg-' + process.pid + '-' + num, id = 'outil-' + process.pid + '-' + num;
  out({ type: 'stream_event', event: { type: 'message_start', message: { id: rep, model: MODELE, usage: Object.assign({ output_tokens: 3 }, TOKENS) } } });
  out({ type: 'assistant', message: { id: rep, model: MODELE, usage: Object.assign({ output_tokens: 3 }, TOKENS), content: [{ type: 'tool_use', id, name, input }] } });
  if (refus) out({ type: 'system', subtype: 'permission_denied', tool_name: name, tool_use_id: id, decision_reason: refus, message: refus });
  out({ type: 'stream_event', event: { type: 'message_delta', usage: Object.assign({ output_tokens: 100 }, TOKENS) } });
  enAttente.push({ id, refus });
}
function resultats() {
  for (const { id, refus } of enAttente) out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: refus || 'ok', is_error: !!refus }] } });
  enAttente = [];
}
const attendre = (ms) => new Promise((r) => setTimeout(() => { resultats(); r(); }, ms));

// Session introuvable : Claude Code s'arrête aussitôt, sans rien écrire.
if (reprise && fs.existsSync('SESSION_PERDUE')) { fs.unlinkSync('SESSION_PERDUE'); console.error('No conversation found with session ID: ' + reprise); process.exit(1); }
out({ type: 'system', subtype: 'init', session_id: session, mcp_servers: [{ name: 'planetes', status: 'connected' }] });
const REPRISE = monte ? monte.fin : Math.round(Date.now() / 1000) + 7200;
const UTILISE = (fs.existsSync('LIMITE') ? 0.72 : 0.26) + (monte ? monte.n / 100 : 0);
out({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: REPRISE, rateLimitType: 'five_hour', unifiedWindows: { five_hour: { utilization: UTILISE, resetsAt: REPRISE, status: 'allowed' }, seven_day: { utilization: 0.11, resetsAt: REPRISE + 300000, status: 'allowed' } } } });

const DOSSIER = 'productions/2026-12-13_test';
// Copie d'une session (question de l'humain) : une réponse, rien d'autre.
const copie = args.indexOf('--fork-session') >= 0;
async function repondre(texte) {
  await attendre(PAS);
  const ko = /SANS REPONSE/.test(texte);
  out({ type: 'result', subtype: ko ? 'error_during_execution' : 'success', is_error: ko, session_id: 'copie', result: ko ? '' : 'Réponse de la copie de ' + reprise,
    usage: { input_tokens: 2, cache_creation_input_tokens: 198, cache_read_input_tokens: 7000, output_tokens: 100 } });
}
async function tour(texte) {
  if (copie) return repondre(texte);
  const valide = /ACCORDÉE/.test(texte), corrections = /REFUSÉE/.test(texte), suite = /Reprends/.test(texte);
  outil('mcp__planetes__journal', { message: role + ' lit sa consigne' });
  await attendre(PAS);
  if (role === 'Plume') {
    if (valide) { outil('Edit', { file_path: DOSSIER + '/script.md' }); outil('mcp__planetes__livrer', { fichiers: [DOSSIER + '/script.md', DOSSIER + '/sources.md'] }); }
    else if (/DOUTE/.test(texte)) {
      outil('mcp__planetes__poser_question', { questions: [{ question: 'Quelle durée ?', pourquoi: 'Le format change le script.', choix: ['30 à 45 s', '61 s et plus'] }, { question: 'Une seule vidéo ou une série ?', choix: ['Une seule', 'Une série'] }] });
    } else if (/budget/.test(texte)) { // reprise après un arrêt pour budget : elle finit au plus court
      outil('Write', { file_path: DOSSIER + '/script.md' }); await attendre(PAS);
      outil('mcp__planetes__demander_validation', { etape: 1, dossier: DOSSIER, titre: 'Vidéo de test', resume: 'Fini au plus court.' });
    } else {
      outil('WebSearch', { query: 'sujet de test' }); await attendre(/LENT/.test(texte) ? 60000 : PAS);
      outil('Write', { file_path: DOSSIER + '/script.md' }); await attendre(PAS);
      outil('mcp__planetes__demander_validation', { etape: 1, dossier: DOSSIER, titre: 'Vidéo de test', resume: corrections ? 'Corrigé.' : 'Premier jet.' });
    }
  } else if (role === 'Raccord') {
    const apercus = async () => {
      for (const l of ['en', 'fr']) { outil('Bash', { command: 'npm --prefix studio run rendu -- ' + DOSSIER + ' ' + l + ' --composition=Test --echelle=0.5' }); await attendre(PAS); }
      fs.mkdirSync(DOSSIER + '/rendus', { recursive: true });
      for (const l of ['en', 'fr']) fs.writeFileSync(DOSSIER + '/rendus/Test.' + l + '.apercu.mp4', 'aperçu');
    };
    if (valide) { outil('Bash', { command: 'npm --prefix studio run rendu -- ' + DOSSIER + ' fr --composition=Test --echelle=1' }); await attendre(PAS); outil('mcp__planetes__livrer', { fichiers: ['final.fr.mp4'] }); }
    else if (corrections) { await apercus(); outil('mcp__planetes__demander_validation', { etape: 2, dossier: DOSSIER, titre: 'Vidéo de test', resume: 'Aperçu refait.' }); }
    else if (/Loupe a relu/.test(texte)) {
      outil('Read', { file_path: DOSSIER + '/rendus/relecture.en.md' }); await attendre(PAS);
      await apercus();
      outil('mcp__planetes__demander_validation', { etape: 2, dossier: DOSSIER, titre: 'Vidéo de test', resume: 'Aperçu corrigé après relecture.' });
    } else {
      outil('Bash', { command: 'npm --prefix studio run verifier' }); await attendre(PAS);
      outil('Bash', { command: 'npm --prefix studio run controle -- ' + DOSSIER + ' fr --composition=Test --images=60 --planche' }); await attendre(PAS);
      outil('mcp__planetes__livrer', { dossier: DOSSIER, fichiers: ['studio/src/compositions/Test.tsx'], note: 'Composition Test' });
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
    if (role === 'Écho') { outil('Bash', { command: 'curl https://exemple.test/voix.mp3' }, 'This command requires approval'); await attendre(PAS); outil('Bash', { command: 'npm --prefix studio run voix -- ' + DOSSIER + ' en' }); await attendre(PAS); outil('Bash', { command: 'npm --prefix studio run aligner -- ' + DOSSIER + ' fr' }); }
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
