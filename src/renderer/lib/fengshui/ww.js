// Feng shui de Wild World, d'après le code du jeu : décompilation acww-decomp (banatic, CC0, version coréenne),
// clean/main/room_score.c et .h, fox_shop.c, item_group_order.c, villager_talk_approach.c, villager_talk_part.c,
// villager_talk_object.c, tile_requests.c.
//
// RoomScore_CountFengShui / RoomScore_CountInside / count_inside (par pièce, bornes = RoomScore_Bounds) :
//  - jaune = 2 colonnes ouest (toute la hauteur), vert = 2 rangées sud (toute la largeur), rouge = 2 colonnes est ;
//    un coin est dans les deux zones ;
//  - un MEUBLE entièrement dans la zone (toutes les cases de son pied) compte +1 si sa couleur A correspond et +1 si
//    sa couleur B correspond (rouge/noir = 1, rouge/rouge = 2) ; les deux couches (objets sur les tables) comptent ;
//  - chaque couleur d'une pièce est comptée à 255 au plus.
// RoomScore_FengShuiBonus : bonus HHA = 100 × (jaune + rouge + vert) de la pièce.
// RoomScore_WallPenalty : −100 HHA par meuble qui a le drapeau de face (FlagBit4), posé sur un bord et tourné vers lui
//   (bord gauche + côté 3, droit + 1, haut + 2, bas + 0), et −1 par objet qui n'est pas un meuble posé au sol.
//   Pas de malus de chance.
// RoomScore_CountHouseFengShui : les 5 pièces de la maison additionnées pour la chance ; chaque total est un octet
//   (QUIRK : il repart à 0 après 255).
// Effets : voir effetsWildWorld. Couleurs des objets : tableur (la table FurnitureAlways.color_a / color_b est lue dans
// les fichiers de données de la cartouche, absents de la décompilation).
import { calculerObjetBicolore, casesObjet, dansLaPiece } from './commun.js';
import { rotationJeu } from './gc.js';

const COULEURS = ['yellow', 'red', 'green'];
const SOURCE_DECOMP = { nom: 'Décompilation acww-decomp (banatic, CC0), room_score.c', url: 'https://github.com/banatic/acww-decomp' };
const SOURCE_NOOKIPEDIA = { nom: 'Nookipedia, « Fêng shui » (CC BY-SA)', url: 'https://nookipedia.com/wiki/F%C3%AAng_shui' };
// Catégories de Nook Dex qui ne sont pas des meubles dans le jeu (ItemCode_IsFurniture faux).
const PAS_MEUBLES = ['outils', 'vetements', 'kk', 'papeterie'];
const MAX_PIECE = 255;
export const MAX_PIECES_WW = 5;
const MUR_PAR_COTE = ['sud', 'est', 'nord', 'ouest']; // côté du jeu (0 bas, 1 droit, 2 haut, 3 gauche)

const NON_MEUBLE_A_VERIFIER = 'Objets « qui ne sont pas des meubles » (−1 HHA au sol) : outils, vêtements, disques et papeterie d’après Nook Dex ; la liste exacte du jeu (ItemCode_IsKind1) est à vérifier.';
const PIED_A_VERIFIER = 'Meuble de plusieurs cases contre un mur : le jeu teste sa case d’ancrage, dont la place n’est pas connue (table de la cartouche) ; le simulateur teste une case quelconque sur le bord.';

// Le bord que l'objet touche et regarde (côté du jeu = notre rotation), sinon null.
function bordRegarde(piece, o, cases) {
  const cote = rotationJeu(o.rotation);
  const mur = MUR_PAR_COTE[cote];
  const touche = { ouest: cases.some(([x]) => x === 0), est: cases.some(([x]) => x === piece.largeur - 1),
    nord: cases.some(([, y]) => y === 0), sud: cases.some(([, y]) => y === piece.profondeur - 1) };
  return touche[mur] ? mur : null;
}

function calculerObjet(piece, o) {
  const cases = casesObjet(o);
  if (PAS_MEUBLES.includes(o.categorie)) {
    if (!dansLaPiece(piece, cases)) return { id: o.id, compte: false, points: {}, raison: "L'objet dépasse de la pièce.", aVerifier: [] };
    return { id: o.id, compte: false, points: {}, hha: -1, raison: 'Ce n’est pas un meuble : il ne compte pas, et un objet posé au sol enlève 1 point HHA.', aVerifier: [NON_MEUBLE_A_VERIFIER] };
  }
  const r = { ...calculerObjetBicolore(piece, o, COULEURS), aVerifier: [], hha: 0 };
  if (o.face && dansLaPiece(piece, cases)) {
    const mur = bordRegarde(piece, o, cases);
    if (mur) {
      r.hha -= 100;
      r.penalite = { mur };
      r.raison = `${r.raison} Tourné vers le mur ${mur} : −100 points HHA.`;
      if (cases.length > 1) r.aVerifier.push(PIED_A_VERIFIER);
    }
  }
  return r;
}

// Totaux d'une pièce (chaque couleur à 255 au plus) et ses points HHA.
function compterPiece(piece, objets) {
  const resultats = objets.map(o => calculerObjet(piece, o));
  const points = Object.fromEntries(COULEURS.map(c => [c, Math.min(MAX_PIECE, resultats.reduce((s, r) => s + (r.points[c] || 0), 0))]));
  const malus = resultats.reduce((s, r) => s + (r.hha || 0), 0);
  return { resultats, points, hha: 100 * (points.yellow + points.red + points.green) + malus, malus };
}

// Effets d'après les totaux de la maison (octets), avec la source de chaque formule.
export function effetsWildWorld({ yellow: J, red: R, green: V }) {
  const t = Math.floor((R + V) / 10) & 0xff;
  return [
    { id: 'prixVillageois', couleur: 'yellow', valeur: -3 * J, texte: `Objets que les villageois te vendent : ${J ? `−${3 * J}` : 0} clochettes (si le prix est plus élevé).`, source: 'villager_talk_approach.c' },
    { id: 'rachatVillageois', couleur: 'yellow', valeur: 3 * J, texte: `Ce que les villageois t’offrent pour tes objets : +${3 * J} clochettes.`, source: 'villager_talk_approach.c' },
    { id: 'recompenses', couleur: 'yellow', valeur: 4 * J, texte: `Récompenses en clochettes des villageois : +${4 * J} clochettes (500 + 4 × jaune, arrondi à la dizaine).`, source: 'villager_talk_part.c, villager_talk_object.c' },
    { id: 'rocher', couleur: 'yellow', valeur: Math.floor(J * 960 / 4096), texte: `Rocher à clochettes : +${Math.floor(J * 960 / 4096)} images pour le taper (150 de base, 1/60 de seconde chacune).`, source: 'tile_requests.c' },
    { id: 'arbreArgent', couleur: 'yellow', valeur: Math.floor(J / 25), texte: `Arbre à argent : +${Math.floor(J / 25)} % de chances qu’un sac de clochettes enterré avec la pelle dorée devienne un arbre à argent (une fois par jour ; clochettes / 1000 + jaune / 25, 100 % au plus).`, source: 'tile_requests.c' },
    { id: 'nookRare', couleur: 'red', valeur: 10 + t, texte: `Tom Nook : le groupe d’objets le plus rare est tiré à ${10 + t} % (10 % de base), le plus courant à ${60 - t} % ((rouge + vert) / 10).`, source: 'item_group_order.c' },
    { id: 'nookCourant', couleur: 'green', valeur: 60 - t, texte: null, source: 'item_group_order.c' },
    { id: 'rounardPremier', couleur: 'yellow', valeur: 50 + Math.floor((J + R + V) / 10), texte: `Rounard, 1er objet : ${Math.min(100, 50 + Math.floor((J + R + V) / 10))} % de chances d’être rare (50 % + (jaune + rouge + vert) / 10).`, source: 'fox_shop.c' },
    { id: 'rounardSuivants', couleur: 'red', valeur: 50 + Math.floor((R + V) / 10), texte: `Rounard, objets suivants : ${Math.min(100, 50 + Math.floor((R + V) / 10))} % de chances chacun d’être rare (50 % + (rouge + vert) / 10).`, source: 'fox_shop.c' },
  ];
}

export const regle = {
  jeu: 'ww',
  couleurs: COULEURS,
  tailles: [4, 6, 8],
  toutesLesPieces: true,
  maxPieces: MAX_PIECES_WW,
  sources: [SOURCE_DECOMP, SOURCE_NOOKIPEDIA],
  aVerifier: [NON_MEUBLE_A_VERIFIER, PIED_A_VERIFIER],
  // Les effets dépendent des totaux de toute la maison : ils sont donnés par maison() (effetsWildWorld).
  effets: {},
  calculer(piece, objets) {
    const { resultats, points, hha, malus } = compterPiece(piece, objets);
    return {
      objets: resultats,
      points,
      hha: { points: hha, detail: `100 × ${points.yellow + points.red + points.green} couleurs comptées${malus ? ` ${malus < 0 ? '−' : '+'} ${Math.abs(malus)} de malus` : ''}`, aVerifier: [] },
      chance: { maison: true },
    };
  },
  // Toute la maison : les 5 pièces additionnées, chaque total sur un octet (repart à 0 après 255).
  maison(pieces) {
    const sommes = { yellow: 0, red: 0, green: 0 };
    for (const p of pieces) { const { points } = compterPiece(p.piece, p.objets); for (const c of COULEURS) sommes[c] += points[c]; }
    const totaux = Object.fromEntries(COULEURS.map(c => [c, sommes[c] & 0xff]));
    return { pieces: pieces.length, sommes, totaux, debordement: COULEURS.filter(c => sommes[c] > 255), effets: effetsWildWorld(totaux) };
  },
};
