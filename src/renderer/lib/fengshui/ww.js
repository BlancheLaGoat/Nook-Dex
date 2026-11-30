// Feng shui de Wild World.
// Sources :
//  - Nookipedia, « Fêng shui », partie Wild World : jaune à l'ouest (chance argent), rouge à l'est (chance objets),
//    vert au sud ; « Furniture that are 2 to 4 squares wide will not count towards the fêng shui value if they do
//    not fit into the whole area for that color » ; « The Happy Room Academy awards a 100 point bonus for each item
//    placed correctly » ; jaune : +10 clochettes par point (récompenses des villageois, prix).
//  - Ancienne page Nookipedia « Feng Shui » : la chance ne vaut que pour la première pièce (« applicable only to
//    the first room of the house »).
//  - Wiki Animal Crossing FR : objet bicolore rouge/noir = 1 point, rouge/rouge = 2 (sans précision de jeu :
//    appliqué ici, à vérifier pour Wild World).
import { SOURCE_NOOKIPEDIA, SOURCE_WIKI_FR, calculerObjetBicolore, additionner } from './commun.js';

const COULEURS = ['yellow', 'red', 'green'];
const BICOLORE = 'Règle bicolore (1 point par couleur : rouge/noir = 1, rouge/rouge = 2) : wiki FR, sans précision du jeu — à vérifier pour Wild World.';

export const regle = {
  jeu: 'ww',
  couleurs: COULEURS,
  tailles: [4, 6, 8],
  bonusHha: 100,
  sources: [SOURCE_NOOKIPEDIA, SOURCE_WIKI_FR],
  aVerifier: [
    BICOLORE,
    'Effet du vert : le tableau de Nookipedia dit « chance objets », le texte dit « comme le rouge et le jaune ». On garde « chance objets ».',
    'Bonus HRA (100 pts par objet) : on ne sait pas si les autres pièces que la principale comptent.',
  ],
  effets: {
    yellow: [
      { texte: '+10 clochettes par point jaune sur les récompenses des villageois et quand ils t’achètent un objet ; ils te prennent moins quand tu joues de l’argent ou leur vends quelque chose.' },
    ],
    red: [
      { texte: 'Plus d’objets rares au magasin de Tom Nook.' },
      { texte: 'Plus de chances que les tableaux de Rounard soient authentiques.' },
      { texte: 'Objets plus rares donnés par les villageois.' },
    ],
    green: [
      { texte: 'Chance pour les objets (comme le rouge).', aVerifier: true },
    ],
  },
  calculer(piece, objets) {
    const resultats = objets.map(o => {
      const r = calculerObjetBicolore(piece, o, COULEURS);
      return { ...r, aVerifier: r.compte ? [BICOLORE] : [] };
    });
    const points = additionner(COULEURS, resultats);
    const bienPlaces = resultats.filter(r => r.compte).length;
    return {
      objets: resultats,
      points,
      hha: {
        points: bienPlaces * 100,
        detail: `${bienPlaces} objet${bienPlaces > 1 ? 's' : ''} bien placé${bienPlaces > 1 ? 's' : ''} × 100 pts`,
        aVerifier: piece.principale ? [] : ['Pièce secondaire : on ne sait pas si le bonus HRA du feng shui y compte.'],
      },
      chance: piece.principale ? { clochettesEnPlus: points.yellow * 10 } : null,
    };
  },
};
