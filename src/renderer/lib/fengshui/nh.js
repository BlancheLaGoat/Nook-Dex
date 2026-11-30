// Feng shui de New Horizons.
// Sources :
//  - Nookipedia, « Fêng shui », partie New Horizons : « awards a 500 point bonus for each wall with at least one
//    matching color item placed within two tiles of the wall » ; « Unlike in previous games, fêng shui has no effect
//    on the player's luck ». Jaune = ouest, rouge = est, vert = sud.
//  - Wiki Animal Crossing FR : « Depuis Animal Crossing: New Horizons, les objets muraux sont aussi pris en compte. »
//  - Toutes les pièces comptent, 1 500 pts au maximum par pièce : source secondaire (gamerjournalist.com), à vérifier.
//  - Pas de grille fixe : les bandes de 2 cases sont calculées selon la taille de chaque pièce.
//  - « À 2 cases ou moins du mur » : on compte un objet dont au moins une case est dans la bande — à vérifier.
import { SOURCE_NOOKIPEDIA, SOURCE_WIKI_FR, BANDE, casesObjet, dansLaPiece, nomCouleur } from './commun.js';

const COULEURS = ['yellow', 'red', 'green'];
const MURS = [['ouest', 'yellow'], ['est', 'red'], ['sud', 'green']];
const SOURCE_SECONDAIRE = { nom: 'gamerjournalist.com (source secondaire)', url: 'https://gamerjournalist.com' };
const BANDE_A_VERIFIER = '« À 2 cases ou moins du mur » : l’objet compte si au moins une de ses cases est dans la bande — à vérifier.';

const presDuMur = (piece, cases, mur) => cases.some(([x, y]) =>
  (mur === 'ouest' && x < BANDE) || (mur === 'est' && x >= piece.largeur - BANDE) || (mur === 'sud' && y >= piece.profondeur - BANDE));

function calculerObjet(piece, o) {
  const base = { id: o.id, compte: false, points: {}, murs: [], aVerifier: [] };
  if (o.plafond) return { ...base, raison: 'Objet de plafond : il n’est près d’aucun mur.' };
  const cases = casesObjet(o);
  if (!o.mural && !dansLaPiece(piece, cases)) return { ...base, raison: "L'objet dépasse de la pièce." };
  const murs = MURS.filter(([mur, c]) => (o.couleurs || []).includes(c) && (o.mural ? o.mur === mur : presDuMur(piece, cases, mur)));
  if (!murs.length) {
    const utiles = (o.couleurs || []).filter(c => COULEURS.includes(c));
    if (!utiles.length) return { ...base, raison: 'Aucune couleur feng shui (jaune, rouge ou vert) sur cet objet.' };
    const attendus = [...new Set(utiles)].map(c => `${nomCouleur(c)} → mur ${MURS.find(m => m[1] === c)[0]}`).join(', ');
    return { ...base, raison: o.mural ? `Objet mural sur le mauvais mur (${attendus}).` : `Trop loin du mur (plus de 2 cases) : ${attendus}.` };
  }
  const points = Object.fromEntries(murs.map(([, c]) => [c, 1]));
  return { ...base, compte: true, points, murs: murs.map(m => m[0]),
    raison: `Valide le mur ${murs.map(m => m[0]).join(' et le mur ')}.`, aVerifier: o.mural ? [] : [BANDE_A_VERIFIER] };
}

export const regle = {
  jeu: 'nh',
  couleurs: COULEURS,
  tailles: null,
  bonusParMur: 500,
  maximumParPiece: 1500,
  sources: [SOURCE_NOOKIPEDIA, SOURCE_WIKI_FR, SOURCE_SECONDAIRE],
  aVerifier: [
    'Toutes les pièces comptent, 500 pts par mur validé et 1 500 pts au maximum par pièce : source secondaire (gamerjournalist.com).',
    BANDE_A_VERIFIER,
  ],
  effets: {},
  calculer(piece, objets) {
    const resultats = objets.map(o => calculerObjet(piece, o));
    const valides = MURS.filter(([mur]) => resultats.some(r => r.murs.includes(mur)));
    // Ici, « points » = nombre d'objets qui valident chaque mur (le jeu ne compte que le mur validé ou non).
    const points = Object.fromEntries(COULEURS.map(c => [c, resultats.filter(r => r.points[c]).length]));
    return {
      objets: resultats,
      points,
      murs: Object.fromEntries(MURS.map(([mur]) => [mur, valides.some(v => v[0] === mur)])),
      hha: {
        points: Math.min(1500, valides.length * 500),
        detail: `${valides.length} mur${valides.length > 1 ? 's' : ''} validé${valides.length > 1 ? 's' : ''} × 500 pts (1 500 au maximum par pièce)`,
        aVerifier: ['500 pts par mur et 1 500 au maximum par pièce : source secondaire (gamerjournalist.com).'],
      },
      chance: null, // pas d'effet sur la chance dans New Horizons (Nookipedia)
    };
  },
};
