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

// ---------------------------------------------------------------- Chance lue par le jeu (src/game/m_private.c)
// mPr_GetMoneyPower / mPr_GetGoodsPower : la prédiction de Katrina (destiny) s'ajoute au feng shui, puis les bornes
// d'include/m_private.h : argent ≥ −80 (mPr_MONEY_POWER_MIN, pas de maximum) ; objets entre −30 et 50
// (mPr_GOODS_POWER_MIN / _MAX). Les autres prédictions (populaire, impopulaire…) ne touchent pas la chance.
export const DESTINS = [
  ['aucune', 'Aucune'],
  ['argent', 'Chance argent (+100 argent)'],
  ['objets', 'Chance objets (+30 objets)'],
  ['malchance', 'Malchance (−50 argent, −30 objets)'],
];
export function chanceLueGc({ argent, objets }, destin = 'aucune') {
  const a = argent + (destin === 'argent' ? 100 : destin === 'malchance' ? -50 : 0);
  const o = objets + (destin === 'objets' ? 30 : destin === 'malchance' ? -30 : 0);
  return { argent: Math.max(-80, a), objets: Math.min(50, Math.max(-30, o)) };
}

// Taux des récompenses des villageois (ac_quest_talk_init.c, aQMgr_actor_get_rate), en float comme le jeu.
const TAUX = [[0.3, 0], [0.7, -40], [2.7, -440], [1.3, -20], [1.0, 100], [0.6, 300], [0.0012, 660]];
function tauxRecompense(argent) {
  if (argent <= 0) return 0;
  const [echelle, base] = TAUX[Math.min(TAUX.length - 1, Math.floor(argent / 100))];
  return Math.min(700, Math.trunc(Math.fround(Math.fround(base) + Math.fround(Math.fround(echelle) * argent))));
}
const pct = n => Math.max(0, Math.min(100, n));
const nombre = n => String(Math.round(n * 100) / 100).replace('.', ',');

// Effets de la chance lue par le jeu (A = argent, O = objets), avec le fichier source de chaque formule.
export function effetsGameCube({ argent: A, objets: O }, destin = 'aucune') {
  const nook = O >= 0 ? { rare: O + 5, peuCourant: 35 } : { rare: 5, peuCourant: O + 35 };
  nook.courant = 100 - nook.rare - nook.peuCourant;
  const exclusif = Math.min(70, Math.max(50, 50 + O));
  const [r, u, c] = O >= 0 ? [O + 5, 35, 60 - O] : [5, O + 35, 60 - O];
  const liste = r >= u && r >= c ? 'rares' : u >= r && u >= c ? 'peu courants' : 'courants';
  const argentChance = destin === 'argent';
  const p30000 = argentChance ? 100 : pct(2 * (A / 40));
  const p10000 = argentChance ? 0 : pct(10 * (A / 40));
  const swing = Math.min(100, A - (argentChance ? 100 : 0));
  const images = Math.trunc(Math.fround(386 + Math.fround(swing * Math.fround(0.59999999))));
  const taux = tauxRecompense(A);
  return [
    { id: 'nook', couleur: 'red', valeurs: nook, source: 'm_shop.c',
      texte: `Tom Nook : objets rares ${nook.rare} %, peu courants ${nook.peuCourant} %, courants ${nook.courant} % (objets ≥ 0 : rares = objets + 5 ; sinon peu courants = objets + 35).` },
    { id: 'rounard', couleur: 'red', valeurs: { exclusif, liste }, source: 'ac_event_manager.c',
      texte: `Rounard sous sa tente : chaque objet est un objet de Rounard à ${exclusif} % (50 + objets, entre 50 et 70), sinon un objet de la liste « ${liste} » de Tom Nook.` },
    { id: 'ballons', couleur: 'red', valeurs: { bonus: O / 50 * 2.5 }, source: 'm_fuusen.c',
      texte: `Ballons : à chaque passage raté, la chance qu’un ballon apparaisse monte de 2,5 % + ${nombre(O / 50 * 2.5)} % (objets / 50 × 2,5) + le rang de la ville + un peu de hasard.` },
    { id: 'pointsBrillants', couleur: 'yellow', valeurs: { p30000, p10000, p1000: pct(100 - p30000 - p10000) }, source: 'm_name_table.c',
      texte: argentChance ? 'Points brillants : toujours 30 000 clochettes (prédiction « chance argent »).'
        : `Points brillants : 30 000 clochettes à ${nombre(p30000)} % (2 × argent / 40), 10 000 à ${nombre(p10000)} % (10 × argent / 40), sinon 1 000.` },
    { id: 'arbreArgent', couleur: 'yellow', valeurs: { chance: argentChance ? 100 : pct(50 + A * 0.5) }, source: 'bg_item_common.c_inc',
      texte: argentChance ? 'Arbre à argent : un sac de clochettes enterré dans un point brillant devient toujours un arbre à argent.'
        : `Arbre à argent : un sac de clochettes enterré dans un point brillant devient un arbre à argent à ${nombre(pct(50 + A * 0.5))} % (50 + argent / 2), sinon un arbre normal.` },
    { id: 'rocher', couleur: 'yellow', valeurs: { images }, source: 'bg_item_common.c_inc',
      texte: `Rocher à clochettes : ${images} images pour le taper (386 + 0,6 × argent, argent compté jusqu’à 100${argentChance ? ' ; avec « chance argent », le jeu enlève 100 : bug du jeu' : ''}).` },
    { id: 'recompenses', couleur: 'yellow', valeurs: { taux }, source: 'ac_quest_talk_init.c',
      texte: `Récompenses des villageois (quêtes) : × ${nombre((100 + taux) / 100)} (taux ${taux} d’après l’argent, 700 au plus), à 10 % près au hasard.` },
  ];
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
  // Tout est vérifié dans le code du jeu (feng shui, bornes, prédictions de Katrina, effets).
  aVerifier: [],
  // Les effets dépendent de la chance de toute la maison lue par le jeu : ils sont donnés par maison() (effetsGameCube).
  effets: {},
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
  // options.destin : prédiction de Katrina (DESTINS) ; « lue » = la chance que le jeu utilise vraiment (m_private.c).
  maison(pieces, { destin = 'aucune' } = {}) {
    let argent = 0, objetsBrut = 0;
    for (const p of pieces) { const r = brutDePiece(p.piece, p.objets); argent += r.argent; objetsBrut += r.objetsBrut; }
    const objets = finaliserObjets(objetsBrut);
    const lue = chanceLueGc({ argent, objets }, destin);
    return { pieces: pieces.length, argent, objetsBrut, objets, destin, lue, effets: effetsGameCube(lue, destin) };
  },
};
