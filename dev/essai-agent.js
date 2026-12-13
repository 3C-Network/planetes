// Essai d'un agent seul, sur une vraie production, avec exactement ses droits et sa consigne de l'appli
// (développement). Le dossier ne passe à personne ensuite : rien ne part vers l'agent suivant.
// Usage : npx electron dev/essai-agent.js <agent> <dossier du studio> <productions/…> [titre]
// Sortie : une ligne lisible par action (outils, texte, fin de tour), et le flux brut dans le dossier temporaire (planetes-essai-<agent>.jsonl).
'use strict';
const { app } = require('electron');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ARGS = process.argv.slice(process.argv.findIndex((a) => /essai-agent\.js$/.test(a)) + 1);
const [id, studio, dossier, titre] = ARGS;
const sup = require('../agents/supervisor');
if (!sup.ROLES[id]) { console.error('Agent inconnu : ' + id); process.exit(1); }
// ESSAI_MODELE=sonnet : essayer un autre modèle que celui du rôle. ESSAI_PRECISION : une phrase ajoutée au brief.
if (process.env.ESSAI_MODELE) sup.ROLES[id].modele = process.env.ESSAI_MODELE;
if (!fs.existsSync(path.join(studio, dossier))) { console.error('Dossier introuvable : ' + path.join(studio, dossier)); process.exit(1); }

function claudeExe() {
  const local = path.join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'claude.exe' : 'claude');
  if (fs.existsSync(local)) return local;
  return String(execFileSync(process.platform === 'win32' ? 'where.exe' : 'which', ['claude'])).split(/\r?\n/)[0].trim();
}
const court = (v, n) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > n ? s.slice(0, n) + '…' : s; };

app.whenReady().then(() => {
  const brut = fs.createWriteStream(path.join(os.tmpdir(), 'planetes-essai-' + id + '.jsonl'));
  const env = Object.assign({}, process.env, { BASH_DEFAULT_TIMEOUT_MS: '1800000', BASH_MAX_TIMEOUT_MS: '3600000' });
  delete env.ELECTRON_RUN_AS_NODE;
  const p = spawn(claudeExe(), sup.arguments_(id, null), { cwd: studio, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const debut = Date.now(), t = () => { const s = Math.round((Date.now() - debut) / 1000); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); };
  const brief = sup.ROLES[id].brief({ titre: titre || path.basename(dossier), sujet: titre || path.basename(dossier), dossier: dossier.replace(/\\/g, '/') }, 'Pierre');
  const precision = process.env.ESSAI_PRECISION ? '\n' + process.env.ESSAI_PRECISION : '';
  console.log('[' + t() + '] modèle : ' + (sup.ROLES[id].modele || 'par défaut'));
  console.log('[' + t() + '] brief : ' + brief.replace(/\n/g, ' / '));
  p.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: brief + precision } }) + '\n');
  let tampon = '';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', (d) => {
    brut.write(d);
    tampon += d;
    let i;
    while ((i = tampon.indexOf('\n')) >= 0) {
      const l = tampon.slice(0, i).trim(); tampon = tampon.slice(i + 1);
      if (!l) continue;
      let e; try { e = JSON.parse(l); } catch (err) { continue; }
      if (e.type === 'assistant' && e.message && Array.isArray(e.message.content)) {
        for (const c of e.message.content) {
          if (c.type === 'tool_use') console.log('[' + t() + '] ' + c.name.replace('mcp__planetes__', 'planetes.') + ' ' + court(c.input.command || c.input.query || c.input.url || c.input.file_path || c.input.message || c.input, 220));
          else if (c.type === 'text' && c.text.trim()) console.log('[' + t() + '] » ' + court(c.text.trim().replace(/\n+/g, ' '), 400));
        }
      } else if (e.type === 'user' && e.message && Array.isArray(e.message.content)) {
        for (const c of e.message.content) if (c.type === 'tool_result' && c.is_error) console.log('[' + t() + ']   ✖ ' + court(c.content, 300));
      } else if (e.type === 'result') {
        console.log('[' + t() + '] FIN : ' + e.subtype + (e.total_cost_usd ? ' · ' + e.total_cost_usd.toFixed(2) + ' $ (équivalent)' : '') + ' · ' + (e.num_turns || '?') + ' échanges');
        p.stdin.end();
      }
    }
  });
  p.stderr.on('data', (d) => process.stderr.write(d));
  p.on('exit', (code) => { console.log('[' + t() + '] claude terminé (' + code + ')'); brut.end(); app.quit(); });
});
