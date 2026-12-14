// Serveur MCP « planetes » : les outils que les agents appellent pour parler à l'appli.
//
// Lancé par Claude Code (option --mcp-config) avec le programme de l'appli en mode Node
// (ELECTRON_RUN_AS_NODE=1) : rien à installer sur le PC.
// Protocole : JSON-RPC 2.0, un message par ligne sur stdin/stdout.
//
// Le serveur ne fait qu'accuser réception : le superviseur de l'appli lit chaque appel
// d'outil (nom et paramètres) dans le flux JSON de la session et met le bureau à jour.

'use strict';

const OUTILS = [
  {
    name: 'journal',
    description:
      "Écrit une ligne dans le journal de ton bureau, visible par l'équipe dans l'appli Planètes. " +
      "Appelle-le à chaque étape marquante (début de recherche, fichier écrit, difficulté). " +
      'Une phrase courte, en français, sans détail technique.',
    inputSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'Une phrase courte (120 caractères au plus).' }
      },
      required: ['message']
    }
  },
  {
    name: 'demander_validation',
    description:
      "Demande une validation humaine (validation 1 : script ; validation 2 : aperçu vidéo). " +
      "Après cet appel, termine ton tour par un résumé de deux ou trois phrases et n'agis plus : " +
      "la réponse de l'humain arrivera dans un prochain message.",
    inputSchema: {
      type: 'object',
      properties: {
        etape: { type: 'integer', enum: [1, 2], description: '1 = script, 2 = aperçu vidéo.' },
        dossier: { type: 'string', description: 'Dossier de la production, par exemple productions/2026-12-11_mon-sujet.' },
        titre: { type: 'string', description: 'Titre de la vidéo, en français.' },
        resume: {
          type: 'string',
          description: "Ce que l'humain doit regarder : accroche, structure, points incertains, médias à fournir."
        }
      },
      required: ['etape', 'dossier', 'titre', 'resume']
    }
  },
  {
    name: 'poser_question',
    description:
      "Pose à l'humain une à trois questions à choix quand un vrai doute changerait nettement le résultat (style, durée, vidéo seule ou série, angle) " +
      "et que rien ne le tranche : ni son message, ni la charte, ni le dossier. Regroupe tes questions en un seul appel, une fois par tâche au plus. " +
      'Après cet appel, termine ton tour : sa réponse arrivera dans un prochain message.',
    inputSchema: {
      type: 'object',
      properties: {
        questions: {
          type: 'array', minItems: 1, maxItems: 3,
          items: {
            type: 'object',
            properties: {
              question: { type: 'string', description: 'La question, en une phrase simple, en français.' },
              pourquoi: { type: 'string', description: 'Ce que ce choix change, en une phrase courte.' },
              choix: {
                type: 'array', minItems: 2, maxItems: 4, items: { type: 'string' },
                description: "Réponses proposées, courtes et distinctes, ta préférée en premier. L'humain peut aussi répondre librement : pas de choix « Autre »."
              }
            },
            required: ['question', 'choix']
          }
        }
      },
      required: ['questions']
    }
  },
  {
    name: 'signaler_blocage',
    description:
      "Signale à l'humain que tu ne peux pas avancer seul (média indispensable absent, commande refusée, " +
      'quota épuisé, script incohérent). Après cet appel, termine ton tour : sa réponse arrivera dans un prochain message.',
    inputSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: "Le problème et ce qu'il te faut, en une ou deux phrases, en français." }
      },
      required: ['message']
    }
  },
  {
    name: 'livrer',
    description:
      "Signale que ta part du travail est terminée et rangée dans le dossier de la production. " +
      "L'appli transmet alors le dossier à l'agent suivant de la chaîne.",
    inputSchema: {
      type: 'object',
      properties: {
        dossier: { type: 'string' },
        fichiers: { type: 'array', items: { type: 'string' } },
        note: { type: 'string' }
      },
      required: ['dossier', 'fichiers']
    }
  }
];

const REPONSES = {
  journal: 'Noté dans le journal.',
  demander_validation:
    "Demande transmise à l'humain. Termine maintenant ton tour par un court résumé et ne modifie plus rien : " +
    'sa réponse arrivera dans un prochain message.',
  poser_question: "Question transmise à l'humain. Termine maintenant ton tour : sa réponse arrivera dans un prochain message.",
  signaler_blocage: "Blocage transmis à l'humain. Termine maintenant ton tour : sa réponse arrivera dans un prochain message.",
  livrer: 'Livraison enregistrée.'
};

function envoyer(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function traiter(req) {
  const { id, method, params } = req;
  if (id === undefined || id === null) return; // notification : pas de réponse
  switch (method) {
    case 'initialize':
      return envoyer({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: (params && params.protocolVersion) || '2025-06-18',
          capabilities: { tools: {} },
          serverInfo: { name: 'planetes', version: '1.0.0' }
        }
      });
    case 'ping':
      return envoyer({ jsonrpc: '2.0', id, result: {} });
    case 'tools/list':
      return envoyer({ jsonrpc: '2.0', id, result: { tools: OUTILS } });
    case 'tools/call': {
      const nom = params && params.name;
      if (!REPONSES[nom]) {
        return envoyer({ jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: 'Outil inconnu.' }] } });
      }
      return envoyer({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: REPONSES[nom] }] } });
    }
    default:
      return envoyer({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Méthode inconnue : ' + method } });
  }
}

let tampon = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (morceau) => {
  tampon += morceau;
  let i;
  while ((i = tampon.indexOf('\n')) >= 0) {
    const ligne = tampon.slice(0, i).trim();
    tampon = tampon.slice(i + 1);
    if (!ligne) continue;
    try {
      traiter(JSON.parse(ligne));
    } catch (e) {
      /* ligne illisible : ignorée */
    }
  }
});
process.stdin.on('end', () => process.exit(0));
