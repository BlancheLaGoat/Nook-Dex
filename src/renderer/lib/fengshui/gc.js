// Feng shui de la GameCube (Animal Crossing).
// Source : Nookipedia, « Fêng shui », partie Animal Crossing :
//  - jaune ouest (argent, 4), rouge est (objets, 4), vert sud (argent et objets, 2), orange nord (argent et objets, 2),
//    spécial n'importe où (argent et objets, 4). « Orange occupies the upper section in the same manner as the green
//    fêng shui on the bottom » : zone orange déduite (2 rangées nord), à vérifier.
//  - « earns luck for each space that it occupies, but only if it lies entirely inside that color's zone ; otherwise,
//    the entire piece of furniture earns zero luck » → points par case occupée (lecture la plus probable, à vérifier).
//  - Objet tourné vers le mur : −2,5 chance objets et −10 chance argent. Chance objets arrondie au-dessus.
//  - Minimums : argent −80, objets −30. Chance objets plafonnée à 20 (« only 5 red or special fêng shui items are
//    required to max out item luck ») ; argent sans plafond (192 objets au plus).
//  - Katrina : la page dit qu'elle enlève 50 et 30 points, puis qu'elle en ajoute 100 et 30 : non calculé, à vérifier.
//  - Pas de bonus HRA du feng shui indiqué pour ce jeu.
// Ancienne page Nookipedia « Feng Shui » : la chance ne vaut que pour la première pièce.
// Les couleurs viennent de la colonne « Feng Shui (AC) » du tableur (une seule couleur feng shui par objet).
import { SOURCE_NOOKIPEDIA, verifierBase, entierementDans, murRegarde, nomCouleur, MUR_DE_COULEUR, additionner } from './commun.js';

const COULEURS = ['yellow', 'red', 'green', 'orange', 'special'];
const VALEUR = { yellow: 4, red: 4, green: 2, orange: 2, special: 4 };
const ARGENT = ['yellow', 'green', 'orange', 'special'];
const OBJETS = ['red', 'green', 'orange', 'special'];
const PAR_CASE = 'Points comptés par case occupée (lecture de Nookipedia) — à vérifier : peut-être par objet.';
const ORANGE = 'Zone orange (2 rangées au nord) déduite du texte de Nookipedia, sans schéma — à vérifier.';

function calculerObjet(piece, o) {
  const res = { id: o.id, compte: false, points: {}, aVerifier: [] };
  const mur = o.face ? murRegarde(piece, o) : null;
  if (mur) res.penalite = { argent: -10, objets: -2.5, mur };
  const { cases, refus, utiles } = verifierBase(piece, o, COULEURS, 'jaune, rouge, vert, orange ou spécial');
  const texteMur = mur ? ` Tourné vers le mur ${mur} : −2,5 chance objets et −10 chance argent.` : '';
  if (refus) return { ...res, raison: refus + texteMur };
  const c = utiles[0];
  if (c !== 'special' && !entierementDans(piece, cases, c, { orange: true })) {
    return { ...res, raison: `L'objet n'est pas entièrement dans la zone ${nomCouleur(c)} (${MUR_DE_COULEUR[c]}) : il ne rapporte rien.${texteMur}`,
      aVerifier: c === 'orange' ? [ORANGE] : [] };
  }
  const n = VALEUR[c] * cases.length;
  return { ...res, compte: true, points: { [c]: n },
    raison: `Bien placé : ${n} point${n > 1 ? 's' : ''} ${nomCouleur(c)} (${VALEUR[c]} × ${cases.length} case${cases.length > 1 ? 's' : ''}).${texteMur}`,
    aVerifier: [PAR_CASE, ...(c === 'orange' ? [ORANGE] : [])] };
}

export const regle = {
  jeu: 'gc',
  couleurs: COULEURS,
  tailles: [4, 6, 8],
  orange: true,
  sources: [SOURCE_NOOKIPEDIA],
  aVerifier: [
    ORANGE,
    PAR_CASE,
    'Katrina : Nookipedia dit qu’elle enlève 50 (argent) et 30 (objets), puis qu’elle ajoute 100 et 30. Non calculé.',
    'Objet « tourné vers le mur » : compté seulement s’il est collé au mur qu’il regarde — à vérifier.',
  ],
  effets: {
    yellow: [
      { texte: 'Le rocher à clochettes donne plus longtemps, plus de clochettes dans les points brillants, plus de chances qu’un arbre à clochettes pousse.' },
    ],
    red: [
      { texte: 'Plus de chances d’objets rares en ville, d’objets exclusifs chez Rounard, et plus de ballons.' },
    ],
    green: [{ texte: 'Comme le jaune et le rouge.' }],
    orange: [{ texte: 'Comme le jaune et le rouge.', aVerifier: true }],
    special: [{ texte: 'Comme le jaune et le rouge, où qu’il soit posé.' }],
  },
  calculer(piece, objets) {
    const resultats = objets.map(o => calculerObjet(piece, o));
    const points = additionner(COULEURS, resultats);
    const penalites = resultats.filter(r => r.penalite).length;
    const argent = Math.max(-80, ARGENT.reduce((s, c) => s + points[c], 0) - 10 * penalites);
    const brut = OBJETS.reduce((s, c) => s + points[c], 0) - 2.5 * penalites;
    const objetsChance = Math.min(20, Math.max(-30, Math.ceil(brut)));
    return {
      objets: resultats,
      points,
      hha: { points: null, detail: 'Nookipedia n’indique pas de bonus HRA pour le feng shui sur GameCube.', aVerifier: [] },
      chance: piece.principale ? { argent, objets: objetsChance } : null,
    };
  },
};
