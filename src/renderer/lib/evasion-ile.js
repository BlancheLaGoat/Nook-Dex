// « Évasion de l'île déserte » (New Leaf, Welcome amiibo) : calculs de l'écran vues/evasion-ile.js.
// Une île terminée est une coche ordinaire du profil (elements["evasion-ile:<id>"].obtenu) : elle est enregistrée
// et synchronisée comme les autres coches, sans champ de profil en plus.

export const CATEGORIE = 'evasion-ile';
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 6;

// Les îles par difficulté, dans l'ordre de data/nl/evasion-ile.json (Débutant, Intermédiaire, Avancé), triées par numéro.
export function regrouper(donnees) {
  const iles = (donnees && donnees.iles) || [];
  return ((donnees && donnees.difficultes) || []).map(d => ({
    ...d,
    iles: iles.filter(i => i.difficulte === d.id).sort((a, b) => a.numero - b.numero),
  }));
}

export function estTerminee(profil, id) {
  const st = profil && profil.elements && profil.elements[`${CATEGORIE}:${id}`];
  return !!(st && st.obtenu);
}

export const compterTerminees = (profil, iles) => iles.filter(i => estTerminee(profil, i.id)).length;

export const borneZoom = z => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

// ---------------------------------------------------------------------------
// Ce que contient une île (tableaux transcrits dans data/nl/evasion-ile.json)
// ---------------------------------------------------------------------------
// Où trouver un objet : [{ numero, fixe, quantite }], dans l'ordre des groupes.
function sourcesDe(ile, id) {
  const r = [];
  for (const g of ile.groupes || []) {
    const o = g.objets.find(x => x.id === id);
    if (o) r.push({ numero: g.numero, fixe: !!g.fixe, quantite: o.quantite || 1 });
  }
  return r;
}

// « 1 (fixe) », « 2, 3 ×2 ».
export const texteSources = sources => sources
  .map(s => `${s.numero}${s.quantite > 1 ? ` ×${s.quantite}` : ''}${s.fixe ? ' (fixe)' : ''}`).join(', ');

// Résumé d'une île : critères de recherche, pièces du radeau et matériaux des outils (avec leurs groupes).
export function resumeIle(ile, objets) {
  const presents = new Set((ile.groupes || []).flatMap(g => g.objets.map(o => o.id)));
  const liste = type => Object.keys(objets).filter(id => objets[id].type === type && presents.has(id))
    .map(id => ({ id, nom: objets[id].nom, sources: sourcesDe(ile, id) }));
  return {
    transcrite: !!ile.groupes,
    pierre: presents.has('pierre'),
    cordeFixe: (ile.groupes || []).some(g => g.fixe && g.objets.some(o => o.id === 'corde')),
    serpent: [...presents].some(id => objets[id] && objets[id].creature === 'serpent'),
    dangereuses: [...presents].some(id => objets[id] && objets[id].creature === 'dangereuse'),
    presents,
    radeau: liste('radeau'),
    materiaux: liste('materiau'),
  };
}

// Recherche : toutes les conditions choisies doivent être vraies.
//  choix = { pierre, cordeFixe, sansSerpent, sansDangereuses, objet: id }
export function filtrerIles(iles, objets, choix = {}) {
  return iles.filter(ile => {
    const r = resumeIle(ile, objets);
    if (choix.pierre && !r.pierre) return false;
    if (choix.cordeFixe && !r.cordeFixe) return false;
    if (choix.sansSerpent && r.serpent) return false;
    if (choix.sansDangereuses && r.dangereuses) return false;
    if (choix.objet && !r.presents.has(choix.objet)) return false;
    return true;
  });
}
