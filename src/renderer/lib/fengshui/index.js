// Moteur du simulateur de feng shui : point d'entrée.
// calculer(jeu, piece, objets) → points par couleur, chaque objet avec la raison pour laquelle il compte ou non,
// bonus HHA, chance (null si le jeu ou la pièce n'en donne pas), effets des couleurs utilisées, et ce qui est
// « à vérifier » (voir docs/fengshui-a-verifier.md). Une règle par jeu, chacune avec ses sources en commentaire.
// Ce module ne fait que des calculs (pas d'affichage) : il est testé par tests/fengshui.test.js.
import { regle as gc, rotationJeu, chanceLueGc, effetsGameCube, DESTINS } from './gc.js';
import { regle as ww, effetsWildWorld } from './ww.js';
import { regle as cf } from './cf.js';
import { regle as nl } from './nl.js';
import { regle as nh } from './nh.js';

export { grilleZones, casesObjet, zonesCase, empreinte, murRegarde, NOMS_COULEURS, MUR_DE_COULEUR } from './commun.js';

export const REGLES = { gc, ww, cf, nl, nh };
export { rotationJeu, effetsWildWorld, chanceLueGc, effetsGameCube, DESTINS };

// Toute la maison (GameCube, Wild World : toutes les pièces comptent pour la chance) ; null pour les autres jeux.
// pieces : [{ piece, objets }] (objets au format du moteur).
// options : { destin } pour la GameCube (prédiction de Katrina).
export function calculerMaison(jeu, pieces, options = {}) {
  const regle = REGLES[jeu];
  return regle && regle.maison ? regle.maison(pieces, options) : null;
}

// piece : { largeur, profondeur, principale } (principale : la première pièce de la maison).
export function calculer(jeu, piece, objets) {
  const regle = REGLES[jeu];
  if (!regle) throw new Error(`Jeu inconnu : ${jeu}`);
  const p = { principale: false, ...piece };
  const res = regle.calculer(p, objets || []);
  // Effets : seulement pour les couleurs qui rapportent quelque chose, et seulement si la pièce donne de la chance.
  const effets = res.chance === null ? [] : Object.entries(regle.effets || {})
    .filter(([c]) => (res.points[c] || 0) > 0)
    .flatMap(([couleur, liste]) => liste.map(e => ({ couleur, texte: e.texte, aVerifier: !!e.aVerifier })));
  return { jeu, piece: p, ...res, effets, aVerifier: regle.aVerifier, sources: regle.sources };
}
