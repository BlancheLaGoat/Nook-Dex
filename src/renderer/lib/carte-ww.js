// Carte de la ville de Wild World lue dans la sauvegarde (voir carteWW dans sauvegarde-ww.js) : où est chaque case, et
// la note de chaque acre comme le fait le jeu (relevé func_0204a1c0 / func_02049e40, note func_0204a630 de la
// décompilation, documentés par Leaflet), calculée avec les règles de l'outil arrosoir (lib/ville.js, regles.json).
// Ce fichier ne fait que des calculs (pas d'affichage).
import { scoreAcre, rangAcre, ciblesAcre, actionsAcre, rangVille } from './ville.js';

export const COTE = 64;   // la ville fait 4 × 4 acres de 16 × 16 cases

// Case (x, y) de la ville (0 à 63, x vers la droite, y vers le bas) → { acre (0 à 15), x, y dans l'acre, code, enterre }.
export function caseCarte(carte, X, Y) {
  const acre = (Y >> 4) * 4 + (X >> 4), x = X & 15, y = Y & 15, i = acre * 256 + y * 16 + x;
  return { acre, x, y, code: carte.objets[i], enterre: !!carte.enterres[i] };
}

const dans = (plages, v) => plages.some(([a, b]) => v >= a && v <= b);

// Objet laissé sur le sol (« junk ») : classes 1 à 4 du numéro, sauf les exceptions de note.objets_au_sol.
function auSol(note, v) {
  return note.objets_au_sol.classes.includes(v >> 12) && !dans(note.objets_au_sol.sauf, v);
}

// Pour chacune des 16 acres : { arbres, fleurs, mauvaises_herbes, objets_au_sol, dechets, rafflesia (0 ou 1) }.
// Même ordre de tests que le jeu ; seul l'objet au sol dépend du bit « enterré ».
export function compterAcres(carte, note) {
  return Array.from({ length: 16 }, (_, a) => {
    const c = { arbres: 0, fleurs: 0, mauvaises_herbes: 0, objets_au_sol: 0, dechets: 0, rafflesia: 0 };
    for (let k = 0; k < 256; k++) {
      const i = a * 256 + k, v = carte.objets[i];
      if (dans(note.arbres, v)) c.arbres++;
      else if (dans(note.mauvaises_herbes, v)) c.mauvaises_herbes++;
      else if (dans(note.rafflesia, v)) c.rafflesia = 1;
      else if (dans(note.fleurs, v)) c.fleurs++;
      else if (dans(note.dechets, v)) c.dechets++;
      else if (!carte.enterres[i] && auSol(note, v)) c.objets_au_sol++;
    }
    return c;
  });
}

// Bilan de la ville d'après la sauvegarde : pour chaque acre, le compte, la note, le rang, les cibles et ce qui manque
// (mêmes fonctions que l'outil arrosoir) ; puis le rang de la ville, le nombre d'acres au rang visé et les acres les plus
// faciles à y amener (comme bilanVille dans lib/ville.js).
export function bilanCarte(carte, note, regles) {
  const acres = compterAcres(carte, note).map(c => {
    const acre = { mauvaises_herbes: c.mauvaises_herbes, objets_au_sol: c.objets_au_sol, dechets: c.dechets, rafflesia: c.rafflesia };
    const compte = { arbres: c.arbres, fleurs: c.fleurs };
    const score = scoreAcre(compte, acre, regles);
    const cibles = ciblesAcre(compte, acre, score, regles);
    return { compte: c, score, rang: rangAcre(score.total, regles), cibles, ...actionsAcre(compte, acre, cibles, regles) };
  });
  const objectif = regles.ville_parfaite;
  const auRang4 = acres.filter(b => b.rang >= objectif.rang).length;
  const suggestion = acres.map((b, i) => ({ i, cout: b.rang >= objectif.rang ? 0 : b.cout }))
    .sort((x, y) => x.cout - y.cout || x.i - y.i).slice(0, objectif.acres_rang_4).map(x => x.i).sort((x, y) => x - y);
  return { acres, ville: rangVille(acres.map(b => b.rang), regles), auRang4, objectif, suggestion };
}
