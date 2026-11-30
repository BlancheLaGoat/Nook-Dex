// Feng shui de la GameCube (Animal Crossing), d'après le code du jeu : décompilation ac-decomp (ACreTeam, CC0),
// src/game/m_huusui_room_ovl.c, include/m_huusui_room.h, src/game/m_huusui_room_ovl_data.inc (commit 986dce2).
//
// mHsRm_EvaluateHuusuiPoint_Single, une fois par meuble (ses autres cases sont réservées, pas des meubles) :
//  - « unités » : 1×1 = 1, 1×2 = 2, 2×2 = 4 (mHsRm_unit_value) ;
//  - zones, en coordonnées du jeu (ut, murs compris : ut_max = côté intérieur + 2) : nord si ut_z ≤ start, sinon sud si
//    ut_z ≥ ut_max − start − 1 ; ouest si ut_x ≤ start, sinon est si ut_x ≥ ut_max − start − 1 ;
//    start = 1 dans la petite pièce (ut_max 6) pour un objet d'une unité, sinon 2. (Le commentaire du .h dit l'inverse :
//    le code fait foi.) Un côté compte si TOUTES les unités du meuble y sont ; un coin compte pour les deux murs.
//  - barème (money_power_tbl / goods_power_tbl) : jaune ouest argent 4 ; rouge est objets 8 ; orange nord 2 / 4 ;
//    vert sud 2 / 4 ; porte-bonheur (LUCKY) 4 / 8 où qu'il soit. La chance objets est comptée en double.
//  - malus : objet qui a une face (has_face), entièrement dans une zone (même sans couleur), collé au mur (1re rangée
//    ou colonne ; au moins 2 unités contre le mur pour un objet de plusieurs unités) et tourné vers ce mur
//    (FTR_GET_ROTATION : 0 sud, 1 est, 2 nord, 3 ouest) : argent − 10, objets − 5.
// mHsRm_HuusuiRoomOvl : pièce principale + étage + sous-sol additionnés ; chance objets plafonnée à 40, puis divisée
// par 2 (troncature, + 1 s'il reste une fraction positive) → 20 au plus. Argent sans plafond. Aucun minimum.
// Les deux couches comptent (objets posés sur une table, avec leur propre case).
// Pas de bonus HRA du feng shui connu pour ce jeu.
import { casesObjet, dansLaPiece, nomCouleur } from './commun.js';

const COULEURS = ['yellow', 'red', 'green', 'orange', 'special'];
const SOURCE_DECOMP = { nom: 'Décompilation ac-decomp (ACreTeam, CC0), m_huusui_room_ovl.c', url: 'https://github.com/ACreTeam/ac-decomp' };
const SOURCE_NOOKIPEDIA = { nom: 'Nookipedia, « Fêng shui » (CC BY-SA)', url: 'https://nookipedia.com/wiki/F%C3%AAng_shui' };

// Directions du jeu (mHsRm_DIRECTION_*) et barème [mur, points] (argent, objets en double).
const DIRECTIONS = ['sud', 'est', 'nord', 'ouest'];
const ARGENT = { yellow: ['ouest', 4], orange: ['nord', 2], green: ['sud', 2] };
const OBJETS = { red: ['est', 8], orange: ['nord', 4], green: ['sud', 4] };
const PORTE_BONHEUR = { argent: 4, objets: 8 };
const MALUS = { argent: 10, objets: 5 };
export const PLAFOND_OBJETS = 40;

// Notre rotation (0 sud, 90 ouest, 180 nord, 270 est) → celle du jeu (0 sud, 1 est, 2 nord, 3 ouest).
export const rotationJeu = r => ({ 0: 0, 90: 3, 180: 2, 270: 1 })[((r || 0) % 360 + 360) % 360];

// Bande des zones : 1 case dans la petite pièce (4 × 4) pour un objet d'une seule case, 2 sinon.
export const bandeGc = (piece, unites) => (piece.largeur === 4 && unites === 1 ? 1 : 2);

// Côtés où sont toutes les unités du meuble, et murs contre lesquels il est collé (comme le jeu).
function placer(piece, cases) {
  const n = cases.length;
  const start = bandeGc(piece, n);
  const maxX = piece.largeur + 2, maxZ = piece.profondeur + 2;
  const cote = { sud: 0, est: 0, nord: 0, ouest: 0 };
  const mur = { sud: 0, est: 0, nord: 0, ouest: 0 };
  for (const [x, y] of cases) {
    const ux = x + 1, uz = y + 1;
    if (uz <= start) { cote.nord++; if (uz <= 1) mur.nord++; } else if (uz >= maxZ - start - 1) { cote.sud++; if (uz >= maxZ - 2) mur.sud++; }
    if (ux <= start) { cote.ouest++; if (ux <= 1) mur.ouest++; } else if (ux >= maxX - start - 1) { cote.est++; if (ux >= maxX - 2) mur.est++; }
  }
  return {
    cotes: DIRECTIONS.filter(d => cote[d] === n),
    murs: DIRECTIONS.filter(d => (n >= 2 ? mur[d] >= 2 : mur[d] >= 1)),
  };
}

// Points d'un objet : { argent, objets (en double, comme le jeu) }.
function calculerObjet(piece, o) {
  const res = { id: o.id, compte: false, points: {}, argent: 0, objetsBrut: 0, aVerifier: [] };
  const cases = casesObjet(o);
  if (!dansLaPiece(piece, cases)) return { ...res, raison: "L'objet dépasse de la pièce." };
  const c = (o.couleurs || []).find(x => COULEURS.includes(x)) || null;
  const { cotes, murs } = placer(piece, cases);
  const textes = [];
  if (c === 'special') {
    res.argent += PORTE_BONHEUR.argent; res.objetsBrut += PORTE_BONHEUR.objets;
    textes.push('Porte-bonheur : +4 argent et +4 objets, où qu’il soit.');
  }
  if (cotes.length) {
    if (c && c !== 'special') {
      for (const d of cotes) {
        if (ARGENT[c] && ARGENT[c][0] === d) res.argent += ARGENT[c][1];
        if (OBJETS[c] && OBJETS[c][0] === d) res.objetsBrut += OBJETS[c][1];
      }
      if (res.argent || res.objetsBrut) textes.push(`Bien placé : +${res.argent} argent et +${res.objetsBrut / 2} objets.`);
    }
    const rot = rotationJeu(o.rotation);
    const vers = o.face ? murs.filter(d => DIRECTIONS.indexOf(d) === rot) : [];
    for (const d of vers) {
      res.argent -= MALUS.argent; res.objetsBrut -= MALUS.objets;
      textes.push(`Tourné vers le mur ${d} : −10 argent et −2,5 objets.`);
      res.penalite = { mur: d };
    }
  }
  if (c && c !== 'special' && !(res.argent > 0 || res.objetsBrut > 0)) {
    const zone = (ARGENT[c] || OBJETS[c])[0];
    textes.unshift(`L'objet n'est pas entièrement dans la zone ${nomCouleur(c)} (${zone}) : il ne rapporte rien.`);
  }
  if (!c && !res.penalite) textes.push('Aucune couleur feng shui (jaune, rouge, vert, orange ou porte-bonheur) sur cet objet.');
  res.compte = res.argent > 0 || res.objetsBrut > 0;
  if (res.compte && c) res.points = { [c]: 1 };
  return { ...res, raison: textes.join(' ') };
}

// Chance objets finale : plafond 40, puis ÷ 2 avec troncature et + 1 s'il reste une fraction positive.
export function finaliserObjets(brut) {
  const plafonne = Math.min(PLAFOND_OBJETS, brut);
  const reel = plafonne * 0.5;
  const entier = Math.trunc(reel);
  return reel - entier > 0 ? entier + 1 : entier;
}

function brutDePiece(piece, objets) {
  const resultats = objets.map(o => calculerObjet(piece, o));
  return {
    resultats,
    argent: resultats.reduce((s, r) => s + r.argent, 0),
    objetsBrut: resultats.reduce((s, r) => s + r.objetsBrut, 0),
  };
}

export const regle = {
  jeu: 'gc',
  couleurs: COULEURS,
  tailles: [4, 6, 8],
  orange: true,
  toutesLesPieces: true,
  maxPieces: 3,
  sources: [SOURCE_DECOMP, SOURCE_NOOKIPEDIA],
  aVerifier: [
    'Katrina : Nookipedia dit qu’elle enlève 50 (argent) et 30 (objets), puis qu’elle ajoute 100 et 30. Ce n’est pas dans le calcul du feng shui du jeu : non calculé.',
  ],
  effets: {
    yellow: [{ texte: 'Le rocher à clochettes donne plus longtemps, plus de clochettes dans les points brillants, plus de chances qu’un arbre à clochettes pousse (Nookipedia).' }],
    red: [{ texte: 'Plus de chances d’objets rares en ville, d’objets exclusifs chez Rounard, et plus de ballons (Nookipedia).' }],
    green: [{ texte: 'Chance argent et chance objets (comme le jaune et le rouge).' }],
    orange: [{ texte: 'Chance argent et chance objets (comme le jaune et le rouge).' }],
    special: [{ texte: 'Porte-bonheur : chance argent et chance objets, où qu’il soit posé.' }],
  },
  bande: piece => (piece.largeur === 4 ? 1 : 2),
  calculer(piece, objets) {
    const { resultats, argent, objetsBrut } = brutDePiece(piece, objets);
    const points = Object.fromEntries(COULEURS.map(c => [c, resultats.filter(r => r.points[c]).length]));
    return {
      objets: resultats,
      points,
      hha: { points: null, detail: 'Le jeu ne donne pas de bonus HRA pour le feng shui.', aVerifier: [] },
      chance: { argent, objetsBrut, objets: finaliserObjets(objetsBrut) },
    };
  },
  // Toute la maison : pièce principale, étage et sous-sol additionnés avant le plafond et la division.
  maison(pieces) {
    let argent = 0, objetsBrut = 0;
    for (const p of pieces) { const r = brutDePiece(p.piece, p.objets); argent += r.argent; objetsBrut += r.objetsBrut; }
    return { pieces: pieces.length, argent, objetsBrut, objets: finaliserObjets(objetsBrut) };
  },
};
