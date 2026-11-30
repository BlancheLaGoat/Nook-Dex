// Feng shui : ce qui est commun à tous les jeux (zones de la pièce, cases occupées par un objet, textes).
// Ce fichier ne fait que des calculs (pas d'affichage) : il est testé par tests/fengshui.test.js.
//
// Repère : x = colonne (0 = mur ouest), y = rangée (0 = mur nord, en haut du schéma ; le sud est en bas).
// Un objet : { id, x, y, rotation (0, 90, 180, 270), taille « LxP » (largeur × profondeur, en cases),
//   couleurs [c1, c2], et selon le jeu : table, surTable (id de la table dessous), mural + mur, plafond, face }.
// rotation 0 : l'objet regarde vers le sud ; 90 : vers l'ouest ; 180 : vers le nord ; 270 : vers l'est.
// Un objet posé sur une table a la position de sa case sur la table : il compte comme cette case.
//
// Zones (Nookipedia, « Fêng shui », schémas Feng_Shui_4x4/6x6/8x8.png, lus case par case) : les 2 colonnes
// ouest sont jaunes, les 2 colonnes est rouges, les 2 rangées sud vertes ; les coins du sud sont partagés
// (moitié jaune ou rouge, moitié verte). GameCube : orange sur les 2 rangées nord (déduit du texte, à vérifier).

export const SOURCE_NOOKIPEDIA = { nom: 'Nookipedia, « Fêng shui » (CC BY-SA)', url: 'https://nookipedia.com/wiki/F%C3%AAng_shui' };
export const SOURCE_WIKI_FR = { nom: 'Wiki Animal Crossing FR (Fandom), « Feng Shui » (CC BY-SA)', url: 'https://animalcrossing.fandom.com/fr/wiki/Feng_Shui' };

export const NOMS_COULEURS = { yellow: 'jaune', red: 'rouge', green: 'vert', orange: 'orange', special: 'porte-bonheur' };
export const MUR_DE_COULEUR = { yellow: 'ouest', red: 'est', green: 'sud', orange: 'nord' };
export const BANDE = 2; // largeur des zones, en cases

// « 2x1 » → { l: 2, p: 1 } (une demi-case occupe quand même la case entière).
export function dimensions(taille) {
  const [l, p] = String(taille || '1x1').split('x').map(n => Math.max(1, Math.ceil(Number(n) || 1)));
  return { l, p };
}

// Largeur et profondeur posées, selon la rotation.
export function empreinte(o) {
  const { l, p } = dimensions(o.taille);
  return o.rotation === 90 || o.rotation === 270 ? { l: p, p: l } : { l, p };
}

// Cases [x, y] occupées par l'objet.
export function casesObjet(o) {
  const { l, p } = empreinte(o);
  const res = [];
  for (let dy = 0; dy < p; dy++) for (let dx = 0; dx < l; dx++) res.push([o.x + dx, o.y + dy]);
  return res;
}

export const dansLaPiece = (piece, cases) => cases.every(([x, y]) => x >= 0 && y >= 0 && x < piece.largeur && y < piece.profondeur);

// Couleurs des zones d'une case.
// bande : largeur des zones (2, ou 1 pour un objet 1×1 dans la petite pièce de la GameCube).
export function zonesCase(piece, x, y, { orange = false, bande = BANDE } = {}) {
  const z = [];
  if (x < bande) z.push('yellow');
  if (x >= piece.largeur - bande) z.push('red');
  if (y >= piece.profondeur - bande) z.push('green');
  if (orange && y < bande) z.push('orange');
  return z;
}

// Grille [y][x] des zones de la pièce (pour l'affichage et les tests).
export function grilleZones(piece, options = {}) {
  return Array.from({ length: piece.profondeur }, (_, y) =>
    Array.from({ length: piece.largeur }, (_, x) => zonesCase(piece, x, y, options)));
}

// L'objet est-il entièrement dans la zone de cette couleur ?
export const entierementDans = (piece, cases, couleur, options) => cases.every(([x, y]) => zonesCase(piece, x, y, options).includes(couleur));

// Mur que l'objet regarde, s'il est collé contre lui (sinon null).
export function murRegarde(piece, o) {
  const { l, p } = empreinte(o);
  const r = ((o.rotation || 0) % 360 + 360) % 360;
  if (r === 180 && o.y === 0) return 'nord';
  if (r === 0 && o.y + p === piece.profondeur) return 'sud';
  if (r === 90 && o.x === 0) return 'ouest';
  if (r === 270 && o.x + l === piece.largeur) return 'est';
  return null;
}

export const nomCouleur = c => NOMS_COULEURS[c] || c;
export const pointsVides = couleurs => Object.fromEntries(couleurs.map(c => [c, 0]));

// Début commun du calcul d'un objet : hors de la pièce ou sans couleur feng shui → ne compte pas.
export function verifierBase(piece, o, couleursJeu, texteCouleurs = 'jaune, rouge ou vert') {
  const cases = casesObjet(o);
  if (!dansLaPiece(piece, cases)) return { cases, refus: "L'objet dépasse de la pièce." };
  const utiles = (o.couleurs || []).filter(c => couleursJeu.includes(c));
  if (!utiles.length) return { cases, refus: `Aucune couleur feng shui (${texteCouleurs}) sur cet objet.` };
  return { cases, utiles };
}

// Règle « bicolore » + « entièrement dans la zone » (Wild World, New Leaf ; voir ww.js et nl.js) :
// chaque couleur de l'objet qui correspond à une zone où il tient entièrement rapporte 1 point
// (rouge/rouge = 2, rouge/noir = 1).
export function calculerObjetBicolore(piece, o, couleursJeu) {
  const { cases, refus, utiles } = verifierBase(piece, o, couleursJeu);
  if (refus) return { id: o.id, compte: false, points: {}, raison: refus };
  const points = {};
  for (const c of utiles) if (entierementDans(piece, cases, c)) points[c] = (points[c] || 0) + 1;
  if (!Object.keys(points).length) {
    const zones = [...new Set(utiles)].map(c => `${nomCouleur(c)} (${MUR_DE_COULEUR[c]})`).join(' ou ');
    return { id: o.id, compte: false, points: {}, raison: `L'objet n'est pas entièrement dans la zone ${zones}.` };
  }
  const detail = Object.entries(points).map(([c, n]) => `${n} point${n > 1 ? 's' : ''} ${nomCouleur(c)}${n > 1 ? 's' : ''}`).join(' et ');
  return { id: o.id, compte: true, points, raison: `Bien placé : ${detail}.` };
}

export function additionner(couleurs, resultats) {
  const points = pointsVides(couleurs);
  for (const r of resultats) for (const [c, n] of Object.entries(r.points || {})) points[c] = (points[c] || 0) + n;
  return points;
}
