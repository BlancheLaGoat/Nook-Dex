// Migrations des coches d'un profil quand une entrée du dex change de catégorie.
// Rien n'est jamais effacé : la synchro en ligne fusionne coche par coche, et un appareil pas encore à jour doit
// garder ce qu'il connaît. L'ancienne coche reste, marquée « reporte » pour que le report ne se fasse qu'une fois.
//
// Ce fichier ne fait que des calculs (pas d'affichage).

// [jeu, ancienne clé, nouvelle clé]
const REPORTS = [
  // Wild World : le Portrait (objet 0x3850) était rangé parmi les œuvres ; c'est un meuble (1.13.0).
  ['ww', 'art:portrait', 'meubles:portrait'],
];

// Modifie le profil sur place ; renvoie true s'il a changé (à enregistrer).
export function migrerProfil(profil) {
  if (!profil || !profil.elements) return false;
  let change = false;
  for (const [jeu, ancienne, nouvelle] of REPORTS) {
    const st = profil.elements[ancienne];
    if (profil.jeu !== jeu || !st || st.reporte) continue;
    if (!profil.elements[nouvelle] && st.obtenu) {
      profil.elements[nouvelle] = { obtenu: true, ...(st.le ? { le: st.le } : {}) };
    }
    profil.elements[ancienne] = { ...st, reporte: true };
    change = true;
  }
  return change;
}
