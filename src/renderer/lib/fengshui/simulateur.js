// Simulateur de feng shui : logique de l'écran vues/fengshui.js (sans affichage).
// - catalogue : les objets du jeu reliés à leur fiche feng shui (data/<jeu>/fengshui.json) ;
// - pose : collisions, objets posés sur une table, objets muraux (New Horizons) ;
// - versMoteur : la pièce telle que le moteur (lib/fengshui/index.js) la calcule ;
// - remplirAuto : cherche une disposition qui maximise le feng shui avec les objets déjà dans la pièce ;
// - pièces enregistrées : une coche du profil par pièce (elements["fengshui:<id>"]), enregistrée et synchronisée
//   comme les autres coches, sans champ de profil en plus (un appareil resté sur une ancienne version les garde).
// Testé par tests/fengshui-simulateur.test.js.
import { REGLES, calculer } from './index.js';
import { casesObjet, dansLaPiece, zonesCase } from './commun.js';

export const CATEGORIE = 'fengshui';
export const ROTATIONS = [0, 90, 180, 270];
export const NH_MIN = 4;
export const NH_MAX = 12;

// ---------------------------------------------------------------- Catalogue

// fengshui : contenu de data/<jeu>/fengshui.json ; listes : { categorie: [objets du jeu] }.
export function construireCatalogue(fengshui, listes) {
  const fiches = (fengshui && fengshui.objets) || {};
  const res = [];
  for (const [categorie, liste] of Object.entries(listes || {})) {
    for (const o of liste || []) {
      const cle = `${categorie}:${o.id}`;
      const f = fiches[cle];
      if (!f) continue;
      res.push({ cle, categorie, id: o.id, nom: (o.nom && (o.nom.fr || o.nom.en)) || o.id, nomEn: (o.nom && o.nom.en) || '', image: o.image || null, ...f });
    }
  }
  return res.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

// Paires de couleurs possibles d'une fiche (une seule sans variantes).
export const pairesDe = f => (f.cs && f.cs.length ? f.cs : [f.c || []]);
export const estUtile = (jeu, f) => pairesDe(f).some(p => p.some(c => REGLES[jeu].couleurs.includes(c)));

// ---------------------------------------------------------------- Pièce

export const taillesPiece = jeu => REGLES[jeu].tailles;
const borner = (n, min, max) => Math.min(max, Math.max(min, Math.round(Number(n) || min)));
export const bornerPieceNh = p => ({ largeur: borner(p.largeur, NH_MIN, NH_MAX), profondeur: borner(p.profondeur, NH_MIN, NH_MAX) });

// ---------------------------------------------------------------- Pose

export const casesDe = (o, fiches) => casesObjet({ ...o, taille: (fiches[o.cle] || {}).t || '1x1' });
const seChevauchent = (a, b) => a.some(([x, y]) => b.some(([u, v]) => u === x && v === y));
const couvre = (grand, petit) => petit.every(([x, y]) => grand.some(([u, v]) => u === x && v === y));

export function murLePlusProche(piece, x, y) {
  const d = [['ouest', x], ['est', piece.largeur - 1 - x], ['sud', piece.profondeur - 1 - y], ['nord', y]];
  return d.reduce((m, c) => (c[1] < m[1] ? c : m))[0];
}

// Si l'objet peut aller sur une table et qu'une table est dessous, il y est posé (champ « sur ») ; sinon il est au sol.
export function poserSur(objets, fiches, cand) {
  const { sur, ...sol } = cand;
  const f = fiches[cand.cle] || {};
  if (!f.surTable) return sol;
  const cases = casesDe(cand, fiches);
  const table = objets.find(o => o.uid !== cand.uid && !o.sur && (fiches[o.cle] || {}).table && couvre(casesDe(o, fiches), cases));
  return table ? { ...sol, sur: table.uid } : sol;
}

export function peutPoser(piece, objets, fiches, cand) {
  const f = fiches[cand.cle] || {};
  const cases = casesDe(cand, fiches);
  if (!dansLaPiece(piece, cases)) return { ok: false, raison: "L'objet ne tient pas dans la pièce à cet endroit." };
  const contreUnMur = ([x, y]) => x === 0 || y === 0 || x === piece.largeur - 1 || y === piece.profondeur - 1;
  if (f.mural && !cases.every(contreUnMur)) return { ok: false, raison: 'Un objet mural doit être contre un mur.' };
  const autres = objets.filter(o => o.uid !== cand.uid);
  // Couches : objets muraux entre eux ; objets d'une même table entre eux ; objets au sol entre eux.
  const memeCouche = o => {
    const g = fiches[o.cle] || {};
    if (f.mural || g.mural) return !!f.mural && !!g.mural;
    if (cand.sur || o.sur) return cand.sur === o.sur;
    return true;
  };
  if (cand.sur) {
    const table = autres.find(o => o.uid === cand.sur);
    if (!table || !couvre(casesDe(table, fiches), cases)) return { ok: false, raison: "L'objet dépasse de la table." };
  }
  if (autres.some(o => memeCouche(o) && seChevauchent(cases, casesDe(o, fiches)))) return { ok: false, raison: 'Il y a déjà un objet ici.' };
  return { ok: true };
}

// Déplace un objet (et ce qui est posé dessus, si c'est une table).
export function deplacer(objets, uid, x, y) {
  const o = objets.find(p => p.uid === uid);
  if (!o) return objets;
  const dx = x - o.x, dy = y - o.y;
  return objets.map(p => (p.uid === uid ? { ...p, x, y } : p.sur === uid ? { ...p, x: p.x + dx, y: p.y + dy } : p));
}

// Première place libre (pour « Poser » depuis la liste), ou null.
export function premierePlaceLibre(piece, objets, fiches, o) {
  for (let y = 0; y < piece.profondeur; y++) {
    for (let x = 0; x < piece.largeur; x++) {
      const cand = { ...o, x, y };
      if (peutPoser(piece, objets, fiches, cand).ok) return cand;
    }
  }
  return null;
}

// ---------------------------------------------------------------- Vers le moteur

export function versMoteur(piece, objets, fiches) {
  return objets.map(o => {
    const f = fiches[o.cle] || {};
    const m = { id: o.uid, x: o.x, y: o.y, rotation: o.rotation || 0, taille: f.t || '1x1', couleurs: o.couleurs || f.c || pairesDe(f)[0] || [] };
    if (f.face) m.face = true;
    if (f.table) m.table = true;
    if (o.sur) m.surTable = o.sur;
    if (f.mural) { m.mural = true; m.mur = murLePlusProche(piece, o.x, o.y); }
    if (f.plafond) m.plafond = true;
    return m;
  });
}

// ---------------------------------------------------------------- Remplissage automatique

const somme = o => Object.values(o || {}).reduce((s, n) => s + (Number(n) || 0), 0);
export function scoreDe(jeu, res) {
  if (jeu === 'nh') return (res.hha.points || 0) * 1000 + somme(res.points);
  if (jeu === 'gc' && res.chance) return res.chance.argent + res.chance.objets;
  return somme(res.points);
}

// Glouton : les objets utiles d'abord (les plus grands en premier), chacun à la place et dans le sens qui font
// monter le score le plus ; à égalité, on évite d'occuper les zones (pour les objets suivants).
export function remplirAuto(jeu, piece, objets, fiches) {
  const p = { principale: true, ...piece };
  const taille = o => casesDe({ ...o, x: 0, y: 0 }, fiches).length;
  const ordre = [...objets].sort((a, b) => Number(estUtile(jeu, fiches[b.cle] || {})) - Number(estUtile(jeu, fiches[a.cle] || {})) || taille(b) - taille(a));
  const places = [];
  for (const o of ordre) {
    let meilleur = null;
    const { sur, ...base } = o;
    for (const rotation of ROTATIONS) {
      for (let y = 0; y < p.profondeur; y++) {
        for (let x = 0; x < p.largeur; x++) {
          const cand = { ...base, x, y, rotation };
          if (!peutPoser(p, places, fiches, cand).ok) continue;
          const res = calculer(jeu, p, versMoteur(p, [...places, cand], fiches));
          const enZone = casesDe(cand, fiches).filter(([u, v]) => zonesCase(p, u, v, { orange: jeu === 'gc' }).length).length;
          const s = scoreDe(jeu, res) - enZone * 0.001 - (rotation === (o.rotation || 0) ? 0 : 0.0001);
          if (!meilleur || s > meilleur.s) meilleur = { s, cand };
        }
      }
    }
    places.push(meilleur ? meilleur.cand : o);
  }
  // Même ordre que l'entrée (la liste affichée ne saute pas).
  return objets.map(o => places.find(q => q.uid === o.uid));
}

// ---------------------------------------------------------------- Pièces enregistrées

const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const nouvelUid = nouvelId;

export function nouvellePiece(jeu, nom = 'Ma pièce') {
  return { id: nouvelId(), nom, jeu, piece: { largeur: 6, profondeur: 6, principale: true }, objets: [] };
}

export const elementDePiece = (p, le) => ({ obtenu: true, le, nom: p.nom, jeu: p.jeu, piece: p.piece, objets: p.objets });

const entier = n => Number.isInteger(n) && n >= 1 && n <= 30;
function pieceValide(e) {
  return e && typeof e === 'object' && e.piece && typeof e.piece === 'object' && entier(e.piece.largeur) && entier(e.piece.profondeur)
    && Array.isArray(e.objets) && e.objets.every(o => o && typeof o.cle === 'string' && typeof o.uid === 'string' && Number.isInteger(o.x) && Number.isInteger(o.y));
}

export function listerPieces(profil) {
  const res = [];
  for (const [k, e] of Object.entries((profil && profil.elements) || {})) {
    if (!k.startsWith(`${CATEGORIE}:`) || !pieceValide(e)) continue;
    res.push({ id: k.slice(CATEGORIE.length + 1), nom: typeof e.nom === 'string' ? e.nom : 'Ma pièce', jeu: e.jeu,
      piece: { largeur: e.piece.largeur, profondeur: e.piece.profondeur, principale: e.piece.principale !== false }, objets: e.objets });
  }
  return res.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}
