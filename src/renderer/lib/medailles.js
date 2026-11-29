// Médailles dessinées par l'appli (écran Succès) : bronze, argent, or, ou vide. Aucune image du jeu.
// Les couleurs sont ici (testées) ; le dessin SVG est fait par vues/succes.js.
const COULEURS = [
  { fond: '#d9d4c3', bord: '#b3ad99', ruban: '#c9c3b0' },   // pas encore obtenue
  { fond: '#c98a4b', bord: '#8f5a2b', ruban: '#3f7fc4' },   // bronze
  { fond: '#d4d8de', bord: '#8c939c', ruban: '#c44a4a' },   // argent
  { fond: '#f2c94c', bord: '#b8891c', ruban: '#3f9a5a' },   // or
];
export const couleursMedaille = rang => COULEURS[rang] || COULEURS[0];
