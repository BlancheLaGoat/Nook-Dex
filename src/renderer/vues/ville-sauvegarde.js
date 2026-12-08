// Outil arrosoir (vues/ville.js) : « Remplir depuis ma sauvegarde » (Wild World). Compte arbres, fleurs, mauvaises
// herbes et objets de chaque acre de la vraie ville, calcule la note avec les règles de l'outil et montre ce qui manque.
// Session seulement : rien n'est écrit dans le profil (profil.ville) ni envoyé à la synchro ; la sauvegarde n'est
// jamais modifiée. La lecture est partagée avec l'écran « Carte de la ville » (sessionCarte).
import { h, vider, notifier } from '../lib/dom.js';
import { donneesCategorie } from '../lib/etat.js';
import { carteWW } from '../lib/sauvegarde-ww.js';
import { bilanCarte } from '../lib/carte-ww.js';
import { sessionCarte } from './carte-ww.js';

const COULEURS_RANGS = ['#d32f2f', '#f57c00', '#fbc02d', '#7cb342', '#2e7d32'];
const LIGNES = ['A', 'B', 'C', 'D'];
const nomAcre = i => `${LIGNES[Math.floor(i / 4)]}${(i % 4) + 1}`;
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
const rang = r => h('span', { class: 'badge-rang', style: { background: COULEURS_RANGS[r] } }, String(r));

// Bloc à placer en haut de l'outil arrosoir. regles : data/arrosoir/regles.json ; versCarte : ouvre la carte de la ville.
export async function blocSauvegarde(regles, versCarte) {
  const bloc = h('section', { class: 'carte vs-bloc' });
  const donnees = await donneesCategorie('ww', 'carte');
  if (!donnees) return bloc;

  const ouvrir = async () => {
    try {
      const fichier = await window.nook.lireSauvegarde('Ouvrir ma sauvegarde Wild World (.sav ou .dsv)', 'ww');
      if (!fichier) return;
      sessionCarte.carte = carteWW(fichier.octets);
    } catch (e) { notifier(`Lecture impossible : ${e.message}`, 'erreur'); return; }
    notifier('Ville lue dans la sauvegarde.');
    dessiner();
  };

  // « Ce qui manque » : ce qu'il faut ajouter, ou l'autre façon (enlever ce qui pénalise, puis quelques fleurs).
  const manque = b => {
    if (b.rang >= regles.ville_parfaite.rang) return '✅';
    const autre = b.enlever.length
      ? `ou ${b.enlever.join(', ')}${b.fleursSiOnEnleve ? ` et +${pluriel(b.fleursSiOnEnleve, 'fleur', 'fleurs')}` : ''}`
      : '';
    return [b.actions.join(', '), b.actions.length && autre ? h('br') : null, autre].filter(Boolean);
  };

  function dessiner() {
    vider(bloc);
    const c = sessionCarte.carte;
    if (!c) {
      bloc.append(
        h('h2', {}, '📥 Remplir depuis ma sauvegarde'),
        h('p', {}, 'Ouvre ta sauvegarde (.sav ou .dsv) : Nook Dex compte les arbres, les fleurs, les mauvaises herbes et les objets de chacune de tes 16 acres, calcule leur note comme le jeu et te dit ce qui manque pour la ville parfaite.'),
        h('p', {}, h('button', { class: 'bouton principal', onclick: ouvrir }, 'Remplir depuis ma sauvegarde')),
        h('p', { class: 'aide' }, 'Lecture seule : ta sauvegarde n’est jamais modifiée. Le bilan n’est gardé que le temps de la session : il ne remplace pas ta carte ci-dessous et rien n’est enregistré dans ton profil.'));
      return;
    }
    const b = bilanCarte(c, donnees.note, regles);
    const typeAcre = i => {
      const a = donnees.acres[c.acres[(Math.floor(i / 4) + 1) * 6 + (i % 4) + 1]];
      return a ? a.fr : '—';
    };
    const etoile = i => (b.suggestion.includes(i) && b.acres[i].rang < b.objectif.rang ? ' ★' : '');
    bloc.append(
      h('h2', {}, '📥 Ma ville d’après la sauvegarde '),
      h('p', {}, h('span', { class: 'badge-rang', style: { background: COULEURS_RANGS[b.ville.rang] } }, `Ville au rang ${b.ville.rang}`), ' ',
        `${b.auRang4} / ${b.objectif.acres_rang_4} acres au rang ${b.objectif.rang}`, ' · ', b.ville.raison,
        b.ville.rang >= b.objectif.rang ? ' 🎉' : ''),
      h('div', { class: 'vs-defile' }, h('table', { class: 'ville-recap vs-tableau' },
        h('thead', {}, h('tr', {}, ['Acre', 'Type', 'Arbres', 'Fleurs', 'Mauvaises herbes', 'Objets au sol', 'Déchets', 'Rafflesia', 'Note', 'Rang', 'Ce qui manque']
          .map(t => h('th', {}, t)))),
        h('tbody', {}, b.acres.map((x, i) => h('tr', {},
          h('td', {}, nomAcre(i), etoile(i)),
          h('td', { class: 'vs-type' }, typeAcre(i)),
          h('td', {}, String(x.compte.arbres)), h('td', {}, String(x.compte.fleurs)),
          h('td', {}, String(x.compte.mauvaises_herbes)), h('td', {}, String(x.compte.objets_au_sol)),
          h('td', {}, String(x.compte.dechets)), h('td', {}, x.compte.rafflesia ? 'oui' : '—'),
          h('td', {}, String(x.score.total)), h('td', {}, rang(x.rang)),
          h('td', {}, manque(x))))))),
      h('p', { class: 'aide' },
        `★ = parmi les ${b.objectif.acres_rang_4} acres les plus faciles à passer au rang ${b.objectif.rang}. `,
        'Comptés comme le jeu : les pousses ne sont pas des arbres ; les fleurs fanées et la rafflesia ne sont pas des fleurs ; un objet enterré n’est pas un objet au sol. ',
        'Bilan gardé le temps de la session seulement : il ne remplace pas ta carte ci-dessous.'),
      h('p', {},
        versCarte ? h('button', { class: 'bouton', onclick: versCarte }, '🗺️ Voir sur la carte de la ville') : null, ' ',
        h('button', { class: 'bouton', onclick: ouvrir }, 'Ouvrir une autre sauvegarde')));
  }

  dessiner();
  return bloc;
}
