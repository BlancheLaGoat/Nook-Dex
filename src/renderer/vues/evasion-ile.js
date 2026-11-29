// Écran « Évasion de l'île déserte » (New Leaf, Welcome amiibo) : les 30 îles par difficulté, la carte en grand
// avec zoom, la légende en français et la case « île terminée » (une coche du profil, voir lib/evasion-ile.js).
// Les cartes sont les images de Coldeggman, affichées telles quelles.
import { h, vider, ajouterA } from '../lib/dom.js';
import { etat, donneesCategorie, surChangement, basculer } from '../lib/etat.js';
import { CATEGORIE, regrouper, estTerminee, compterTerminees, borneZoom, resumeIle, texteSources, filtrerIles } from '../lib/evasion-ile.js';

// Recherche choisie, gardée le temps de la session.
const choix = { pierre: false, cordeFixe: false, sansSerpent: false, sansDangereuses: false, objet: '' };
const CASES = [
  ['pierre', '🪨 Avec de la pierre'],
  ['cordeFixe', '🧵 Corde fixe'],
  ['sansSerpent', '🐍 Sans serpent'],
  ['sansDangereuses', '🕷️ Sans créature dangereuse'],
];
const TYPES = [['radeau', 'Radeau'], ['materiau', 'Matériaux'], ['soin', 'Soin'], ['nourriture', 'Nourriture'], ['danger', 'Dangers']];

// Matériel d'une île : pièces du radeau et matériaux des outils, avec les numéros de groupe où les trouver.
function materiel(donnees, ile) {
  const r = resumeIle(ile, donnees.objets || {});
  if (!r.transcrite) return null;
  const ligne = (icone, titre, liste) => (liste.length
    ? h('div', { class: 'evasion-materiel-ligne' }, h('strong', {}, `${icone} ${titre} : `),
      liste.map((m, k) => [k ? ' · ' : '', m.nom, ' ', h('span', { class: 'aide' }, texteSources(m.sources))]))
    : null);
  return h('div', { class: 'evasion-materiel' },
    ligne('🛶', 'Radeau', r.radeau),
    ligne('🔨', 'Matériaux', r.materiaux),
    h('div', { class: 'evasion-pastilles' },
      r.pierre ? h('span', { class: 'evasion-pastille' }, '🪨 pierre') : null,
      r.cordeFixe ? h('span', { class: 'evasion-pastille' }, '🧵 corde fixe') : null,
      r.serpent ? h('span', { class: 'evasion-pastille jaune' }, '⚠ serpent') : null,
      r.dangereuses ? h('span', { class: 'evasion-pastille rouge' }, '⚠ créatures dangereuses') : null));
}

// Tableau des groupes, comme sur la carte : numéro coloré, objets possibles.
function tableauGroupes(donnees, ile) {
  if (!ile.groupes) return null;
  const nom = id => ((donnees.objets || {})[id] || {}).nom || id;
  return h('details', { class: 'evasion-groupes' },
    h('summary', {}, `Les ${ile.groupes.length} groupes de la carte`),
    h('ol', {}, ile.groupes.map(g => h('li', {},
      h('span', { class: `evasion-numero ${g.couleur}` }, g.marquePierre ? `${g.numero}ˢ` : String(g.numero)), ' ',
      g.objets.map(o => `${nom(o.id)}${o.quantite ? ` ×${o.quantite}` : ''}`).join(', '),
      g.fixe ? h('span', { class: 'aide' }, ' (fixe)') : null))));
}

const nomIle = (donnees, ile) => {
  const d = (donnees.difficultes || []).find(x => x.id === ile.difficulte);
  return `${d ? d.nom : ile.difficulte} ${ile.numero}`;
};

function legende(donnees) {
  return h('ul', { class: 'evasion-legende' }, (donnees.legende || []).map(l =>
    h('li', {}, h('span', { class: `evasion-symbole ${l.style || ''}` }, l.symbole), ' ', l.texte)));
}

const credit = donnees => h('p', { class: 'aide evasion-credit' }, `🗺️ ${donnees.credit}.`);

function caseTerminee(ile) {
  return h('label', { class: 'evasion-terminee', onclick: e => e.stopPropagation() },
    h('input', { type: 'checkbox', checked: estTerminee(etat.profil, ile.id), onchange: () => basculer(CATEGORIE, ile.id, 'obtenu') }),
    ' Île terminée');
}

// Carte en grand, par-dessus l'appli : molette, boutons, double-clic ou pincement pour zoomer ; glisser pour se déplacer.
function ouvrirCarte(donnees, iles, index) {
  const zone = document.getElementById('fenetres');
  let ile = iles[index];
  let zoom = 1;
  const img = h('img', { class: 'evasion-grande', alt: '', draggable: false });
  const cadre = h('div', { class: 'evasion-cadre' }, img);
  const titre = h('h2', {});
  const caseZone = h('span', {});
  const niveau = h('span', { class: 'evasion-niveau' });
  const infos = h('div', { class: 'evasion-infos' });

  // Taille de l'image quand elle tient entière dans le cadre (zoom 1).
  const tailleAjustee = () => {
    if (!img.naturalWidth) return null;
    const r = Math.min(cadre.clientWidth / img.naturalWidth, cadre.clientHeight / img.naturalHeight);
    return { l: img.naturalWidth * r, h: img.naturalHeight * r };
  };
  // Change le zoom en gardant sous le point (x, y) de l'écran le même endroit de la carte.
  const zoomer = (z, x, y) => {
    const t = tailleAjustee();
    if (!t) return;
    const avant = img.getBoundingClientRect();
    if (x == null) { const c = cadre.getBoundingClientRect(); x = c.left + c.width / 2; y = c.top + c.height / 2; }
    const fx = avant.width ? (x - avant.left) / avant.width : 0.5;
    const fy = avant.height ? (y - avant.top) / avant.height : 0.5;
    zoom = borneZoom(z);
    img.style.width = `${t.l * zoom}px`;
    img.style.height = `${t.h * zoom}px`;
    const apres = img.getBoundingClientRect();
    cadre.scrollLeft += apres.left + fx * apres.width - x;
    cadre.scrollTop += apres.top + fy * apres.height - y;
    niveau.textContent = `${Math.round(zoom * 100)} %`;
  };

  const montrer = i => {
    index = (i + iles.length) % iles.length;
    ile = iles[index];
    zoom = 1;
    img.style.width = img.style.height = '';
    img.alt = `Carte de l'île ${nomIle(donnees, ile)}`;
    img.src = ile.image;
    titre.textContent = `🏝️ ${nomIle(donnees, ile)}`;
    vider(caseZone).append(caseTerminee(ile));
    ajouterA(vider(infos), materiel(donnees, ile), tableauGroupes(donnees, ile));
  };
  img.addEventListener('load', () => zoomer(1));

  // Glisser (un doigt ou la souris) et pincer (deux doigts).
  const pointeurs = new Map();
  let pincement = null;
  cadre.addEventListener('pointerdown', e => {
    try { cadre.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché : le glisser marche quand même */ }
    pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()];
      pincement = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom };
    }
  });
  cadre.addEventListener('pointermove', e => {
    const avant = pointeurs.get(e.pointerId);
    if (!avant) return;
    pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointeurs.size === 2 && pincement) {
      const [a, b] = [...pointeurs.values()];
      zoomer(pincement.z * Math.hypot(a.x - b.x, a.y - b.y) / (pincement.d || 1), (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (pointeurs.size === 1) {
      cadre.scrollLeft -= e.clientX - avant.x;
      cadre.scrollTop -= e.clientY - avant.y;
    }
  });
  const lacher = e => { pointeurs.delete(e.pointerId); if (pointeurs.size < 2) pincement = null; };
  cadre.addEventListener('pointerup', lacher);
  cadre.addEventListener('pointercancel', lacher);
  cadre.addEventListener('wheel', e => { e.preventDefault(); zoomer(zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY); }, { passive: false });
  cadre.addEventListener('dblclick', e => zoomer(zoom > 1.5 ? 1 : 2.5, e.clientX, e.clientY));
  // Le cadre change de taille (fenêtre, détail des groupes ouvert) : la carte suit.
  const surTaille = new ResizeObserver(() => zoomer(zoom));
  surTaille.observe(cadre);

  const fermer = () => {
    fond.remove();
    document.removeEventListener('keydown', touche);
    surTaille.disconnect();
    arreter();
  };
  const touche = e => {
    if (e.key === 'Escape') fermer();
    else if (e.key === 'ArrowLeft') montrer(index - 1);
    else if (e.key === 'ArrowRight') montrer(index + 1);
    else if (e.key === '+' || e.key === '=') zoomer(zoom * 1.25);
    else if (e.key === '-') zoomer(zoom / 1.25);
  };
  // La case « terminée » reste juste si l'île est cochée ailleurs (liste, synchro).
  const arreter = surChangement(raison => { if (['coche', 'coches', 'synchro'].includes(raison)) vider(caseZone).append(caseTerminee(ile)); });

  const fond = h('div', { class: 'fond-fenetre evasion-visionneuse', role: 'dialog', 'aria-modal': 'true', 'aria-label': "Carte de l'île" },
    h('div', { class: 'evasion-barre' },
      titre,
      h('span', { class: 'evasion-outils' },
        h('button', { class: 'bouton petit', title: 'Île précédente (←)', onclick: () => montrer(index - 1) }, '◀'),
        h('button', { class: 'bouton petit', title: 'Île suivante (→)', onclick: () => montrer(index + 1) }, '▶'),
        h('button', { class: 'bouton petit', title: 'Dézoomer (−)', onclick: () => zoomer(zoom / 1.25) }, '−'),
        niveau,
        h('button', { class: 'bouton petit', title: 'Zoomer (+)', onclick: () => zoomer(zoom * 1.25) }, '+'),
        h('button', { class: 'bouton petit', title: 'Carte entière', onclick: () => zoomer(1) }, 'Ajuster'),
        caseZone,
        h('button', { class: 'bouton-icone', title: 'Fermer (Échap)', onclick: fermer }, '✕'))),
    cadre,
    h('div', { class: 'evasion-pied' }, infos, legende(donnees), credit(donnees)));
  zone.append(fond);
  document.addEventListener('keydown', touche);
  montrer(index);
}

export async function afficherEvasionIle(conteneur, jeu) {
  const donnees = (await donneesCategorie(jeu.id, 'evasion-ile')) || {};
  const groupes = regrouper(donnees);
  const toutes = groupes.flatMap(g => g.iles);

  const dessiner = () => {
    const defilement = conteneur.scrollTop;
    vider(conteneur);
    if (!toutes.length) { conteneur.append(h('p', { class: 'note' }, 'Les îles sont introuvables : réinstalle Nook Dex ou mets-le à jour.')); return; }
    ajouterA(conteneur,
      h('div', { class: 'titre-page' },
        h('h1', {}, "🏝️ Évasion de l'île déserte"),
        h('span', { class: 'sous-titre' }, `${compterTerminees(etat.profil, toutes)} sur ${toutes.length} îles terminées`)),
      h('p', { class: 'aide' }, "Le mini-jeu de la mise à jour Welcome amiibo. Clique sur une île pour voir sa carte en grand et zoomer (molette, double-clic ou deux doigts)."),
      h('div', { class: 'carte evasion-bloc-legende' }, h('h3', {}, '🔎 Légende'), legende(donnees)),
      credit(donnees));

    // Recherche : cases à cocher et objet présent sur l'île.
    const objets = donnees.objets || {};
    const visibles = filtrerIles(toutes, objets, choix);
    const actif = CASES.some(([k]) => choix[k]) || !!choix.objet;
    conteneur.append(h('div', { class: 'filtres statique evasion-filtres' },
      CASES.map(([k, texte]) => h('label', { class: 'evasion-case' },
        h('input', { type: 'checkbox', checked: choix[k], onchange: e => { choix[k] = e.target.checked; dessiner(); } }), ' ', texte)),
      h('select', { onchange: e => { choix.objet = e.target.value; dessiner(); }, 'aria-label': "Îles où l'on trouve…" },
        h('option', { value: '' }, "Îles où l'on trouve…"),
        TYPES.map(([type, titre]) => h('optgroup', { label: titre },
          Object.keys(objets).filter(id => objets[id].type === type)
            .map(id => h('option', { value: id, selected: choix.objet === id }, objets[id].nom))))),
      actif ? h('button', { class: 'bouton petit', onclick: () => { Object.assign(choix, { pierre: false, cordeFixe: false, sansSerpent: false, sansDangereuses: false, objet: '' }); dessiner(); } }, 'Tout afficher') : null,
      h('span', { class: 'aide' }, actif ? `${visibles.length} île${visibles.length > 1 ? 's' : ''} sur ${toutes.length}` : '')));

    const douteux = Object.values(objets).filter(o => o.aVerifier).map(o => `${o.nom} (${o.icone})`);
    if (douteux.length) conteneur.append(h('p', { class: 'note verifier' }, `⚠️ À vérifier : ces noms sont déduits des icônes des cartes — ${douteux.join(', ')}.`));
    if (!visibles.length) conteneur.append(h('p', { class: 'note' }, 'Aucune île ne correspond à cette recherche.'));
    for (const g of groupes) {
      const ilesVues = g.iles.filter(i => visibles.includes(i));
      if (!ilesVues.length) continue;
      conteneur.append(h('div', { class: 'section' },
        h('h2', {}, g.nom, h('span', { class: 'compte' }, `${compterTerminees(etat.profil, g.iles)}/${g.iles.length}`)),
        h('div', { class: 'grille-cartes evasion-grille' }, ilesVues.map(ile => {
          const fini = estTerminee(etat.profil, ile.id);
          return h('div', { class: `carte cliquable evasion-ile${fini ? ' terminee' : ''}`, onclick: () => ouvrirCarte(donnees, visibles, visibles.indexOf(ile)) },
            h('img', { class: 'evasion-miniature', src: ile.image, alt: `Carte de l'île ${nomIle(donnees, ile)}`, loading: 'lazy', decoding: 'async' }),
            h('h3', {}, fini ? '✅' : '🏝️', nomIle(donnees, ile)),
            materiel(donnees, ile),
            caseTerminee(ile));
        }))));
    }
    conteneur.scrollTop = defilement;
  };

  dessiner();
  return surChangement(raison => {
    if (['coche', 'coches', 'profil'].includes(raison)) dessiner();
  });
}
