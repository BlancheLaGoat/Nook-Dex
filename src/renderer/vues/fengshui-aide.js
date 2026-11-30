// Feng shui : page « Comment ça marche ? » (une section par jeu, celle du profil d'abord) et bulles du premier
// lancement du simulateur. Les textes sont dans lib/fengshui/tutoriel.js, les règles dans le moteur.
import { h, vider } from '../lib/dom.js';
import { grilleZones, REGLES, NOMS_COULEURS } from '../lib/fengshui/index.js';
import { SECTIONS, CREDITS, BULLES, bullesDejaVues, marquerBullesVues } from '../lib/fengshui/tutoriel.js';

const ORDRE = ['gc', 'ww', 'cf', 'nl', 'nh'];
const nomCouleur = c => NOMS_COULEURS[c] || c;
const stockage = () => { try { return window.localStorage; } catch { return null; } };
const lien = (url, texte) => h('a', { href: url, onclick: e => { e.preventDefault(); window.nook.ouvrirLien(url); } }, texte);
const etiquetteVerif = () => h('span', { class: 'fs-a-verifier', title: 'Les sources ne sont pas d’accord, ou une seule le dit.' }, 'à vérifier');

// Schéma des zones : les mêmes cases que le simulateur (mêmes couleurs, mêmes diagonales).
export function schemaZones({ largeur, profondeur, orange }) {
  const zones = grilleZones({ largeur, profondeur }, { orange: !!orange });
  const grille = h('div', { class: 'fs-grille fs-schema', style: { aspectRatio: `${largeur} / ${profondeur}`, gridTemplateColumns: `repeat(${largeur}, 1fr)`, gridTemplateRows: `repeat(${profondeur}, 1fr)` } },
    zones.flatMap(l => l.map(z => h('div', { class: `fs-case${z.length ? ` fs-z-${[...z].sort().join('-')}` : ''}` }))));
  const e = (cls, t) => h('div', { class: `fs-cardinal ${cls}` }, t);
  return h('div', { class: 'fs-plan fs-plan-schema' }, e('n', 'Nord'), h('div', { class: 'fs-plan-milieu' }, e('o', 'O'), grille, e('e', 'E')), e('s', 'Sud'));
}

function section(jeuId, ouverte) {
  const s = SECTIONS[jeuId];
  const regle = REGLES[jeuId];
  // Effets : ceux du tutoriel s'il les donne (Wild World : formules du jeu), sinon ceux du moteur, groupés par couleur.
  const effets = s.effets
    ? Object.entries(s.effets.reduce((g, e) => ({ ...g, [e.couleur]: [...(g[e.couleur] || []), e] }), {}))
    : Object.entries(regle.effets || {});
  return h('details', { class: 'fs-aide-jeu carte', open: ouverte },
    h('summary', {}, h('h2', {}, s.titre)),
    h('div', { class: 'fs-aide-corps' },
      h('div', { class: 'fs-aide-texte' },
        h('h3', {}, 'Le principe'),
        s.principe.map(t => h('p', {}, t)),
        h('h3', {}, 'Ce que chaque couleur apporte'),
        effets.length
          ? h('ul', { class: 'fs-effets' }, effets.map(([c, liste]) => h('li', {}, h('span', { class: `fs-pastille fs-${c}` }), ' ', h('strong', {}, `${nomCouleur(c)} : `),
            liste.map(e => e.texte).join(' '), liste.some(e => e.aVerifier) ? [' ', etiquetteVerif()] : null)))
          : h('p', {}, 'Rien sur la chance : le feng shui ne rapporte que des points HHA.'),
        h('h3', {}, 'Les pièges'),
        h('ul', { class: 'fs-aide-liste' }, s.pieges.map(p => h('li', {}, p.texte, p.aVerifier ? [' ', etiquetteVerif()] : null))),
        h('h3', {}, '3 astuces'),
        h('ol', { class: 'fs-aide-liste' }, s.astuces.map(t => h('li', {}, t))),
        h('details', { class: 'fs-regles' }, h('summary', {}, `Toutes les règles à vérifier pour ce jeu (${regle.aVerifier.length})`),
          h('ul', {}, regle.aVerifier.map(t => h('li', {}, t))))),
      h('figure', { class: 'fs-aide-schema' }, schemaZones(s.schema),
        h('figcaption', { class: 'aide' }, jeuId === 'nh'
          ? 'Exemple d’une pièce 8 × 6 : les bandes de 2 cases suivent la taille de chaque pièce.'
          : `Pièce ${s.schema.largeur} × ${s.schema.profondeur}${s.schema.orange ? ' (orange au nord : à vérifier)' : ''}. Les cases coupées en deux comptent pour les deux couleurs.`))));
}

export function afficherAideFengShui(conteneur, jeu, retour) {
  vider(conteneur);
  const ordre = [jeu.id, ...ORDRE.filter(j => j !== jeu.id)];
  conteneur.append(
    h('div', { class: 'fs-aide-entete' },
      h('button', { class: 'bouton petit', onclick: retour }, '← Retour au simulateur'),
      h('h1', {}, '📖 Le feng shui : comment ça marche ?')),
    h('p', { class: 'aide' }, 'Une section par jeu ; celle de ton profil est ouverte. Rien n’est inventé : ce qui n’est pas sûr est marqué ', etiquetteVerif(), '.'),
    ...ordre.map((j, i) => section(j, i === 0)),
    h('div', { class: 'fs-aide-credits carte' },
      h('h2', {}, 'Sources et crédits'),
      h('ul', {}, CREDITS.map(c => h('li', {}, lien(c.url, c.nom), ` : ${c.licence}.`))),
      h('p', { class: 'aide' }, 'Couleurs, tailles et pose des objets : tableurs de la communauté (Nookipedia et contributeurs).')));
  conteneur.scrollTop = 0;
  return () => {};
}

// Bulles : une carte en bas de l'écran, la partie concernée de l'écran entourée. « Passer » ou la dernière bulle
// les marquent comme vues ; le bouton « ? » du simulateur les relance.
export function lancerBulles(conteneur) {
  let i = 0;
  const carte = h('div', { class: 'fs-bulle', role: 'dialog', 'aria-live': 'polite' });
  const fermer = (vues = true) => {
    if (vues) marquerBullesVues(stockage());
    carte.remove();
    for (const e of conteneur.querySelectorAll('.fs-tuto-cible')) e.classList.remove('fs-tuto-cible');
    document.removeEventListener('keydown', clavier);
  };
  const clavier = e => { if (e.key === 'Escape') fermer(); };
  const passer = () => fermer();
  const montrer = () => {
    const b = BULLES[i];
    for (const e of conteneur.querySelectorAll('.fs-tuto-cible')) e.classList.remove('fs-tuto-cible');
    const cible = conteneur.querySelector(b.cible);
    if (cible) { cible.classList.add('fs-tuto-cible'); cible.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    vider(carte).append(
      h('div', { class: 'fs-bulle-haut' }, h('strong', {}, b.titre), h('span', { class: 'aide' }, `${i + 1} / ${BULLES.length}`)),
      h('p', {}, b.texte),
      h('div', { class: 'fs-bulle-boutons' },
        h('button', { class: 'bouton petit', onclick: passer }, 'Passer'),
        i > 0 ? h('button', { class: 'bouton petit', onclick: () => { i--; montrer(); } }, 'Précédent') : null,
        h('button', { class: 'bouton petit principal', onclick: () => { if (i === BULLES.length - 1) fermer(); else { i++; montrer(); } } },
          i === BULLES.length - 1 ? 'C’est parti !' : 'Suivant')));
  };
  document.body.append(carte);
  document.addEventListener('keydown', clavier);
  montrer();
  // En quittant l'écran au milieu des bulles, elles disparaissent sans être marquées comme vues.
  return () => fermer(false);
}

export const premiereVisite = () => !bullesDejaVues(stockage());
