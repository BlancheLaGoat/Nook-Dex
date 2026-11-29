// Écran « Succès » de New Horizons, onglet « Miles Nook » : les 99 succès (sans les tâches Miles Nook+), leurs paliers
// à cocher, un compteur facultatif, le total des Miles gagnés et les titres de passeport débloqués.
// Les calculs sont dans lib/miles.js ; la progression est gardée comme une coche par succès (synchronisée).
import { h, vider, ajouterA } from '../lib/dom.js';
import { etat, donneesCategorie, surChangement, planifierSauvegarde, signaler } from '../lib/etat.js';
import { etatSucces, cocherPalierMiles, compteurMiles, bilanMiles, cleSucces } from '../lib/miles.js';
import { medaille, nonOfficiel, enteteSucces } from './succes.js';

// Réglages de la page, gardés le temps de la session.
const choix = { recherche: '', etat: 'tous', categorie: '' };
const ETATS = [['tous', 'Tous les succès'], ['a-faire', 'Pas encore terminés'], ['en-cours', 'Commencés'], ['termines', 'Terminés']];
const nombre = n => n.toLocaleString('fr-FR');
const sansAccents = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Enregistre la coche d'un succès (ou l'efface), puis redessine.
function enregistrer(def, nouveau) {
  const k = cleSucces(def);
  const avant = etat.profil.elements[k];
  if (nouveau === avant) return;
  if (nouveau) etat.profil.elements[k] = nouveau; else delete etat.profil.elements[k];
  planifierSauvegarde();
  setTimeout(() => signaler('miles'), 0);
}

function ligneSucces(def, e) {
  const nom = def.nomFr || def.nomEn;
  const rang = e.termine ? 3 : e.palier ? 1 : 0;
  return h('div', { class: `succes-ligne${e.termine ? ' termine' : ''}` },
    medaille(rang, def.pictogramme, 40, e.termine ? 'terminé' : `${e.palier} palier${e.palier > 1 ? 's' : ''} sur ${def.paliers.length}`),
    h('div', { class: 'succes-texte' },
      h('div', { class: 'succes-nom' }, h('strong', {}, nom), ' ',
        def.nomFrNonOfficiel ? nonOfficiel("Nom français déduit (correspondance pas encore vérifiée dans le jeu).") : null,
        !def.nomFr ? h('span', { class: 'non-officiel', title: "Pas encore de nom français connu (succès de la mise à jour 3.0)." }, 'nom anglais') : null,
        def.nomFr ? h('span', { class: 'aide' }, ` · ${def.nomEn}`) : null),
      h('div', { class: 'aide', title: def.condition ? `En anglais : ${def.condition}` : '' }, def.conditionFr || def.condition),
      h('div', { class: 'succes-paliers' }, def.paliers.map((p, k) => h('button', {
        class: `badge-palier${e.palier > k ? ' atteint' : ''}`, 'data-cle': `${def.id}-p${k + 1}`,
        'aria-pressed': e.palier > k ? 'true' : 'false',
        title: `Palier ${k + 1}${p.objectif ? ` : ${nombre(p.objectif)}` : ''} · ${nombre(p.miles)} Miles${p.titres.length ? ` · titres : ${p.titres.join(', ')}` : ''}${e.palier === k + 1 ? ' — recliquer pour décocher' : ''}`,
        onclick: () => enregistrer(def, cocherPalierMiles(etat.profil.elements[cleSucces(def)], def, k + 1)),
      }, medaille(e.palier > k ? 3 : 0, null, 14), h('span', {}, p.objectif > 1 ? nombre(p.objectif) : `palier ${k + 1}`), h('span', { class: 'aide' }, ` · ${nombre(p.miles)} Miles`)))),
      e.prochain && e.prochain.objectif > 1 ? h('div', { class: 'succes-compteur' },
        h('label', {}, 'Compteur ',
          h('input', {
            type: 'number', min: '0', step: '1', inputmode: 'numeric', placeholder: 'facultatif', 'data-cle': `${def.id}-valeur`,
            value: e.valeur == null ? '' : String(e.valeur),
            onchange: ev => enregistrer(def, compteurMiles(etat.profil.elements[cleSucces(def)], ev.target.value)),
          })),
        e.valeur != null ? [
          h('span', {}, ` ${nombre(e.valeur)} / ${nombre(e.prochain.objectif)}`),
          h('div', { class: 'barre' }, h('div', { style: { width: `${Math.round(e.avance * 100)}%` } })),
          e.manque === 0 ? h('span', { class: 'aide' }, ' objectif atteint : coche le palier') : null] : null) : null,
      e.prochain && e.prochain.titres.length ? h('div', { class: 'aide' }, `Prochain palier : ${nombre(e.prochain.miles)} Miles, titres « ${e.prochain.titres.join(' » / « ')} »`) : null));
}

export async function afficherMiles(conteneur, jeu) {
  const donnees = (await donneesCategorie(jeu.id, 'miles-nook')) || {};
  const defs = donnees.succes || [];
  const categories = donnees.categories || {};

  const dessiner = () => {
    const defilement = conteneur.scrollTop;
    const actif = document.activeElement && conteneur.contains(document.activeElement) ? document.activeElement.dataset.cle : null;
    dessinerPage();
    conteneur.scrollTop = defilement;
    const champ = actif && conteneur.querySelector(`[data-cle="${actif}"]`);
    if (champ) { champ.focus(); if (champ.type === 'search') champ.setSelectionRange(champ.value.length, champ.value.length); }
  };

  const dessinerPage = () => {
    vider(conteneur);
    if (!defs.length) { conteneur.append(h('p', { class: 'note' }, 'Les succès Miles Nook sont introuvables : réinstalle Nook Dex ou mets-le à jour.')); return; }
    const bilan = bilanMiles(defs, etat.profil);
    const etats = defs.map(d => etatSucces(d, etat.profil.elements[cleSucces(d)]));
    const q = sansAccents(choix.recherche.trim());
    const visibles = etats.filter(e => {
      if (choix.categorie && e.def.categorie !== choix.categorie) return false;
      if (choix.etat === 'a-faire' && e.termine) return false;
      if (choix.etat === 'en-cours' && !(e.palier > 0 && !e.termine)) return false;
      if (choix.etat === 'termines' && !e.termine) return false;
      return !q || sansAccents(`${e.def.nomFr || ''} ${e.def.nomEn} ${e.def.conditionFr || ''} ${e.def.condition}`).includes(q);
    });

    ajouterA(conteneur,
      enteteSucces('🎫 Miles Nook', `${bilan.termines} sur ${defs.length} terminés`),
      h('div', { class: 'bandeau' },
        h('div', { class: 'bloc' }, h('div', { class: 'grand-chiffre' }, nombre(bilan.miles)), h('div', {}, 'Miles gagnés avec les paliers cochés')),
        h('div', { class: 'bloc' }, h('div', { class: 'grand-chiffre' }, `${bilan.paliers}`), h('div', {}, `paliers sur ${defs.reduce((s, d) => s + d.paliers.length, 0)}`)),
        h('div', { class: 'bloc' }, h('div', { class: 'grand-chiffre' }, `${bilan.titres.length}`), h('div', {}, 'mots de titre de passeport'))),
      bilan.titres.length ? h('details', { class: 'carte succes-titres' },
        h('summary', {}, `🛂 Titres de passeport débloqués (${bilan.titres.length})`),
        h('p', { class: 'aide' }, 'En anglais pour l\'instant : leurs noms français ne sont pas encore connus.'),
        h('div', { class: 'liste-mini', lang: 'en' }, bilan.titres.map(t => h('span', { class: 'evasion-pastille' }, t)))) : null,
      h('p', { class: 'aide' }, "Coche les paliers que tu as atteints (comme dans l'appli Miles Nook de ton NookPhone) ; recliquer le dernier palier le décoche. Le compteur est facultatif. Les tâches Miles Nook+ du jour ne sont pas listées."),
      h('div', { class: 'filtres statique' },
        h('input', { class: 'champ-recherche', type: 'search', placeholder: 'Rechercher un succès…', value: choix.recherche, 'data-cle': 'recherche', oninput: ev => { choix.recherche = ev.target.value; dessiner(); } }),
        h('select', { onchange: ev => { choix.etat = ev.target.value; dessiner(); } }, ETATS.map(([v, t]) => h('option', { value: v, selected: v === choix.etat }, t))),
        h('select', { onchange: ev => { choix.categorie = ev.target.value; dessiner(); } },
          h('option', { value: '' }, 'Toutes les catégories'),
          Object.entries(categories).map(([k, c]) => h('option', { value: k, selected: k === choix.categorie }, `${c.pictogramme} ${c.nom}`))),
        h('span', { class: 'aide' }, `${visibles.length} succès`)));

    if (!visibles.length) { conteneur.append(h('p', { class: 'note' }, 'Aucun succès ne correspond.')); }
    for (const [k, c] of Object.entries(categories)) {
      const ici = visibles.filter(e => e.def.categorie === k);
      if (!ici.length) continue;
      const tous = etats.filter(e => e.def.categorie === k);
      conteneur.append(h('div', { class: 'section' },
        h('h2', {}, `${c.pictogramme} ${c.nom}`, h('span', { class: 'compte' }, `${tous.filter(e => e.termine).length}/${tous.length}`)),
        h('div', { class: 'succes-liste' }, ici.map(e => ligneSucces(e.def, e)))));
    }
    conteneur.append(h('p', { class: 'aide' }, "Conditions traduites en français par Nook Dex (survole une condition pour voir l'anglais). Sources : ", (donnees.sources || []).map((s, i) => [i ? ' · ' : '', `${s.nom} (${s.licence})`]), '.'));
  };

  dessiner();
  return surChangement(raison => {
    if (['miles', 'profil', 'synchro'].includes(raison)) dessiner();
  });
}
