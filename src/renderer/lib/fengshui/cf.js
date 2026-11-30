// Feng shui de Let's Go to the City (City Folk).
// Source : Nookipedia, « Fêng shui », partie City Folk :
//  « The value of fêng shui is calculated only based on a 'color count' system with each item providing two colors » :
//   A) aucune partie de l'objet hors des cases feng shui ;
//   B) au moins une couleur de l'objet correspond à une zone qu'il occupe ;
//   C) toutes les couleurs qui correspondent aux zones occupées comptent (coins partagés compris), 2 au maximum.
//  Exemples : commode dorée « Yellow Yellow » = 2 jaunes ; seule table 1×1 « Green Green » : la table nénuphar.
//  Les dessus de table comptent comme cases feng shui ; vêtements, chapeaux, accessoires, fleurs et meubles comptent ;
//  les doublons aussi. Maximums : vert 176, jaune et rouge 132. Jaune ≥ 73 : 8e sac du rocher à clochettes.
//  « As in Wild World, the Happy Room Academy awards a 100 point bonus for each item placed correctly. »
// Ancienne page Nookipedia « Feng Shui » : la chance ne vaut que pour la première pièce.
import { SOURCE_NOOKIPEDIA, verifierBase, zonesCase, nomCouleur, additionner } from './commun.js';

const COULEURS = ['yellow', 'red', 'green'];

function calculerObjet(piece, o) {
  const { cases, refus, utiles } = verifierBase(piece, o, COULEURS);
  if (refus) return { id: o.id, compte: false, points: {}, raison: refus, aVerifier: [] };
  const zonesParCase = cases.map(([x, y]) => zonesCase(piece, x, y));
  if (zonesParCase.some(z => !z.length)) {
    return { id: o.id, compte: false, points: {}, raison: 'Une partie de l’objet est hors des zones feng shui (règle A).', aVerifier: [] };
  }
  const occupees = new Set(zonesParCase.flat());
  const points = {};
  for (const c of utiles) if (occupees.has(c)) points[c] = (points[c] || 0) + 1;
  if (!Object.keys(points).length) {
    return { id: o.id, compte: false, points: {}, raison: 'Aucune couleur de l’objet ne correspond aux zones qu’il occupe (règle B).', aVerifier: [] };
  }
  const detail = Object.entries(points).map(([c, n]) => `${n} ${nomCouleur(c)}`).join(' + ');
  return { id: o.id, compte: true, points, raison: `Bien placé : ${detail}.`, aVerifier: [] };
}

export const regle = {
  jeu: 'cf',
  couleurs: COULEURS,
  tailles: [4, 6, 8],
  bonusHha: 100,
  maximums: { green: 176, yellow: 132, red: 132 },
  sources: [SOURCE_NOOKIPEDIA],
  aVerifier: [
    'Bonus HRA (100 pts par objet) : on ne sait pas si les autres pièces que la principale comptent.',
  ],
  effets: {
    yellow: [
      { texte: 'Plus de clochettes en récompense des villageois.' },
      { texte: 'Le rocher à clochettes donne plus longtemps (8e sac à partir de 73 jaunes).' },
      { texte: 'Plus de chances qu’un arbre à clochettes pousse.' },
      { texte: 'Plus de tableaux authentiques chez Rounard.' },
    ],
    red: [
      { texte: 'Plus d’objets Mario dans les ballons.' },
      { texte: 'Plus de tableaux authentiques et d’objets exclusifs chez Rounard.' },
    ],
    green: [
      { texte: 'Plus d’objets vedettes au magasin de Tom Nook.' },
      { texte: 'Plus de tableaux authentiques et d’objets exclusifs chez Rounard.' },
    ],
  },
  calculer(piece, objets) {
    const resultats = objets.map(o => calculerObjet(piece, o));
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
      chance: piece.principale ? { huitiemeSac: points.yellow >= 73 } : null,
    };
  },
};
