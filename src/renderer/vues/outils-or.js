// Écran « Outils dorés » (tous les jeux) : comment obtenir chaque outil doré, avec une case « Obtenu »
// (une coche du profil, voir lib/outils-or.js).
import { h, vider } from '../lib/dom.js';
import { etat, surChangement, basculer } from '../lib/etat.js';
import { CATEGORIE, outilsDuJeu, estObtenu, compterObtenus } from '../lib/outils-or.js';

function carte(outil) {
  if (outil.absent) {
    return h('div', { class: 'carte outil-or absent' },
      h('h3', {}, h('span', {}, outil.icone), outil.nom),
      h('p', { class: 'aide' }, outil.absent));
  }
  const obtenu = estObtenu(etat.profil, outil.id);
  return h('div', { class: `carte outil-or${obtenu ? ' obtenu' : ''}` },
    h('h3', {}, h('span', {}, outil.icone), outil.nom),
    h('p', { class: 'outil-or-comment' }, outil.comment),
    outil.etapes ? h('ol', { class: 'outil-or-etapes' }, outil.etapes.map(e => h('li', {}, e))) : null,
    outil.plus ? h('p', { class: 'aide' }, '✨ ', outil.plus) : null,
    outil.verifier ? h('p', { class: 'note verifier' }, '⚠ À vérifier : ', outil.verifier) : null,
    h('label', { class: 'outil-or-case' },
      h('input', { type: 'checkbox', checked: obtenu, onchange: () => basculer(CATEGORIE, outil.id, 'obtenu') }),
      ' Obtenu'));
}

export function afficherOutilsOr(conteneur, jeu) {
  const dessiner = () => {
    const defilement = conteneur.scrollTop;
    vider(conteneur);
    const { obtenus, total } = compterObtenus(etat.profil, jeu.id);
    conteneur.append(
      h('h1', {}, '✨ Outils dorés'),
      h('p', { class: 'aide' }, `Comment obtenir chaque outil doré dans ${jeu.court}. ${obtenus} sur ${total} obtenus.`),
      h('div', { class: 'grille-cartes outils-or' }, outilsDuJeu(jeu.id).map(carte)),
      h('p', { class: 'aide' }, 'Source : Nookipedia.'));
    conteneur.scrollTop = defilement;
  };
  dessiner();
  return surChangement(raison => {
    if (['coche', 'coches', 'profil', 'synchro'].includes(raison)) dessiner();
  });
}
