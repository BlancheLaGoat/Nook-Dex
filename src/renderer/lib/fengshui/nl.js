// Feng shui de New Leaf.
// Sources :
//  - Nookipedia, « Fêng shui », partie New Leaf : jaune à l'ouest, rouge à l'est, vert au sud ; « The Happy Home
//    Academy awards a 300 point bonus for each item placed correctly in the fêng shui layout » ; effets listés
//    par couleur (tableau : vert = chance argent et objets).
//  - Wiki Animal Crossing FR : pièce principale ; objet bicolore rouge/noir = 1 point, rouge/rouge = 2 ; effets
//    (jaune : prix des villageois, arbres à clochettes, œuvres chez Rounard ; rouge : objets Nintendo, œuvres
//    authentiques des villageois, papiers peints et tapis de Sarah ; vert : meubles rares chez Tom Nook).
//  - Pièce principale de 4×4, 6×6 ou 8×8 : mêmes grilles que Nookipedia (schémas 4×4, 6×6, 8×8).
//  - Objets de plusieurs cases : Nookipedia ne le précise pas pour New Leaf ; on applique la règle de Wild World
//    (l'objet doit tenir entièrement dans la zone), à vérifier.
import { SOURCE_NOOKIPEDIA, SOURCE_WIKI_FR, calculerObjetBicolore, additionner } from './commun.js';

const COULEURS = ['yellow', 'red', 'green'];
const BICOLORE = 'Règle bicolore (1 point par couleur : rouge/noir = 1, rouge/rouge = 2) : wiki FR, sans précision du jeu — à vérifier pour New Leaf.';
const ENTIER = 'Objet de plusieurs cases : il doit tenir entièrement dans la zone (règle de Wild World, non précisée pour New Leaf) — à vérifier.';

export const regle = {
  jeu: 'nl',
  couleurs: COULEURS,
  tailles: [4, 6, 8],
  bonusHha: 300,
  sources: [SOURCE_NOOKIPEDIA, SOURCE_WIKI_FR],
  aVerifier: [
    BICOLORE,
    ENTIER,
    'Effet du vert : Nookipedia (tableau) dit « chance argent et objets », mais les effets listés (Nookipedia et wiki FR) ne parlent que d’objets. On garde « objets ».',
    'Bonus HHA (300 pts par objet) : on ne sait pas si les autres pièces que la principale comptent.',
  ],
  effets: {
    yellow: [
      { texte: 'Les objets que les villageois te vendent coûtent moins cher.' },
      { texte: 'Plus de chances qu’un arbre à clochettes pousse.' },
      { texte: 'Les œuvres coûtent moins cher chez Rounard.' },
    ],
    red: [
      { texte: 'Plus de chances d’avoir un objet Nintendo (biscuits chance).' },
      { texte: 'Plus de chances que les œuvres données par les villageois soient authentiques.' },
      { texte: 'Plus de chances de recevoir les papiers peints et tapis exclusifs de Sarah.' },
    ],
    green: [
      { texte: 'Plus de chances d’avoir des meubles rares (objets vedettes) chez Tom Nook.', aVerifier: true },
      { texte: 'Plus de chances d’avoir des œuvres authentiques chez Rounard et chez les villageois, et les papiers peints et tapis de Sarah (Nookipedia).', aVerifier: true },
    ],
  },
  calculer(piece, objets) {
    const resultats = objets.map(o => {
      const r = calculerObjetBicolore(piece, o, COULEURS);
      const multi = r.compte && o.taille && o.taille !== '1x1';
      return { ...r, aVerifier: r.compte ? [BICOLORE, ...(multi ? [ENTIER] : [])] : [] };
    });
    const bienPlaces = resultats.filter(r => r.compte).length;
    return {
      objets: resultats,
      points: additionner(COULEURS, resultats),
      hha: {
        points: bienPlaces * 300,
        detail: `${bienPlaces} objet${bienPlaces > 1 ? 's' : ''} bien placé${bienPlaces > 1 ? 's' : ''} × 300 pts`,
        aVerifier: piece.principale ? [] : ['Pièce secondaire : on ne sait pas si le bonus HHA du feng shui y compte.'],
      },
      // New Leaf : les sources ne donnent aucun chiffre de chance, seulement les effets.
      chance: piece.principale ? {} : null,
    };
  },
};
