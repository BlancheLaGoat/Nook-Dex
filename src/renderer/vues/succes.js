// Éléments communs de l'écran « Succès » : médailles dessinées par l'appli (aucune image du jeu),
// onglet du jeu et petite mention « non officiel ». Utilisé par vues/badges.js (New Leaf) et vues/miles.js (New Horizons).
import { h } from '../lib/dom.js';
import { couleursMedaille } from '../lib/medailles.js';

const SVG = 'http://www.w3.org/2000/svg';
const el = (tag, attrs) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};

// Médaille ronde avec ruban et pictogramme : rang 0 (vide), 1 bronze, 2 argent, 3 or.
export function medaille(rang, pictogramme, taille = 40, titre = '') {
  const c = couleursMedaille(rang);
  const svg = el('svg', { viewBox: '0 0 40 48', width: taille, height: Math.round(taille * 1.2), class: `medaille rang-${rang || 0}`, role: 'img', 'aria-label': titre || 'médaille' });
  svg.append(
    el('path', { d: 'M12 0 L20 14 L28 0 Z', fill: c.ruban, opacity: rang ? 1 : 0.6 }),
    el('circle', { cx: 20, cy: 28, r: 17, fill: c.fond, stroke: c.bord, 'stroke-width': 2.5 }),
    el('circle', { cx: 20, cy: 28, r: 13, fill: 'none', stroke: c.bord, 'stroke-width': 1, opacity: 0.5 }));
  // Sans pictogramme (petites médailles des paliers) : juste la médaille.
  if (pictogramme) {
    const t = el('text', { x: 20, y: 34.5, 'text-anchor': 'middle', 'font-size': 17, opacity: rang ? 1 : 0.5 });
    t.textContent = pictogramme;
    svg.append(t);
  }
  if (titre) { const ti = el('title', {}); ti.textContent = titre; svg.prepend(ti); }
  return svg;
}

// Petite mention discrète pour un nom français qui ne vient pas du jeu.
export const nonOfficiel = (explication = "Nom français non officiel : il vient d'un site de fans, à vérifier dans le jeu.") =>
  h('span', { class: 'non-officiel', title: explication }, 'non officiel');

// En-tête commun : « Succès » et l'onglet du jeu du profil (Badges d'Hélium pour New Leaf, Miles Nook pour New Horizons).
export function enteteSucces(onglet, sousTitre) {
  return h('div', { class: 'titre-page' },
    h('h1', {}, '🏆 Succès'),
    h('span', { class: 'onglet-succes actif', role: 'tab', 'aria-selected': 'true' }, onglet),
    sousTitre ? h('span', { class: 'sous-titre' }, sousTitre) : null);
}
