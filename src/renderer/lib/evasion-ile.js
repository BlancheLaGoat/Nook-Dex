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
