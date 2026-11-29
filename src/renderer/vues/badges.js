// Écran « Succès » de New Leaf, onglet « Badges d'Hélium » : les 24 badges, leur niveau et ce qu'il manque pour le
// palier suivant. Rien n'est lu en direct : la lecture vient de l'import de la sauvegarde, des médailles cochées ou
// d'une saisie à la main (joueurs sur console) ; elle est gardée dans profil.badges et synchronisée.
// Les calculs sont dans lib/badges.js ; les médailles sont dessinées par vues/succes.js (aucune image du jeu).
import { h, vider, ajouterA } from '../lib/dom.js';
import { etat, donneesCategorie, surChangement, planifierSauvegarde, signaler } from '../lib/etat.js';
import { etatBadges, texteProgression, normaliserBadges, saisirBadge, cocherPalier, especesCochees, nombreCourt, NOMS_NIVEAUX } from '../lib/badges.js';
import { fenetreImportSauvegarde } from './sauvegarde.js';
import { medaille, nonOfficiel, enteteSucces } from './succes.js';

// Réglages de la page, gardés le temps de la session.
const choixPage = { filtre: 'tous', saisie: false };

// D'où vient la lecture, en quelques mots (en-tête de l'écran et « Que faire maintenant ? »).
export function origineBadges(lecture, dateFr) {
  if (!lecture) return null;
  const quand = lecture.lu_le ? ` le ${dateFr(lecture.lu_le)}` : '';
  if (lecture.manuel && !lecture.nom) return `Saisis à la main${quand}`;
  const qui = lecture.nom || `le joueur ${lecture.joueur}`;
  return lecture.manuel ? `Lus pour ${qui}, retouchés à la main${quand}` : `Lus${quand} pour ${qui}`;
}

// Change un badge à la main, l'enregistre (et la synchro suit), puis redessine les écrans.
// Saisie refusée (ex. « 1.5 ») : rien n'est enregistré, le redessin remet l'ancienne valeur dans le champ.
function saisir(cas, modifs) {
  const avant = etat.profil.badges;
  const apres = 'rang' in modifs ? cocherPalier(avant, cas, modifs.rang) : saisirBadge(avant, cas, modifs);
  if (apres !== avant) { etat.profil.badges = apres; planifierSauvegarde(); }
  // Après que le focus est passé au champ suivant (touche Tab) : le redessin le remet au même endroit.
  setTimeout(() => signaler('badges'), 0);
}

const dateFr = iso => {
  const [a, m, j] = String(iso || '').split('-').map(Number);
  return a ? new Date(a, m - 1, j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
};

// allerVers(categorie) : ouvre une catégorie du dex (lien depuis les badges d'encyclopédie).
export async function afficherBadges(conteneur, jeu, allerVers = null) {
  const donnees = (await donneesCategorie(jeu.id, 'badges')) || {};
  const defs = donnees.badges || [];
  const nomsOfficiels = !!(donnees.nomsFr && donnees.nomsFr.officiels);

  // Redessine en gardant la position dans la page et le champ de saisie actif.
  const dessiner = () => {
    const defilement = conteneur.scrollTop;
    const actif = document.activeElement && conteneur.contains(document.activeElement) ? document.activeElement.dataset.cle : null;
    dessinerPage();
    conteneur.scrollTop = defilement;
    const champ = actif && conteneur.querySelector(`[data-cle="${actif}"]`);
    if (champ) champ.focus();
  };

  const dessinerPage = () => {
    vider(conteneur);
    if (!defs.length) { conteneur.append(h('p', { class: 'note' }, 'Les données des badges sont introuvables : réinstalle Nook Dex ou mets-le à jour.')); return; }
    const lecture = normaliserBadges(etat.profil.badges);
    // Encyclopédies : sans compteur lu dans la sauvegarde, on prend les espèces cochées dans le dex du profil.
    const dex = Object.fromEntries(defs.filter(d => d.dex).map(d => [d.case, especesCochees(etat.profil, d.dex)]));
    const lectureCalcul = lecture && { ...lecture, valeurs: lecture.valeurs.map((v, k) => (v == null && k in dex ? dex[k] : v)) };
    const etats = etatBadges(defs, lectureCalcul)
      .map(e => (lecture && e.def.dex && lecture.valeurs[e.def.case] == null ? { ...e, depuisDex: true } : e));
    const enOr = etats.filter(e => e.niveau === 3).length;
    ajouterA(conteneur,
      enteteSucces("🎖️ Badges d'Hélium", lecture
        ? `${origineBadges(lecture, dateFr)} · ${enOr} sur ${defs.length} en or`
        : 'Pas encore lus ni cochés'),
      h('div', { class: 'filtres statique' },
        h('select', { onchange: e => { choixPage.filtre = e.target.value; dessiner(); } },
          [['tous', 'Tous les badges'], ['pas-or', 'Pas encore en or']].map(([v, t]) => h('option', { value: v, selected: v === choixPage.filtre }, t))),
        h('button', { class: 'bouton', onclick: () => fenetreImportSauvegarde(jeu) }, '💾 Lire ma sauvegarde…'),
        h('button', { class: `bouton${choixPage.saisie ? ' principal' : ''}`, onclick: () => { choixPage.saisie = !choixPage.saisie; dessiner(); } },
          choixPage.saisie ? '✔ Terminer la saisie' : '✏️ Entrer mes compteurs')),
      h('p', { class: 'aide' }, choixPage.saisie
        ? "Entre ton compteur si tu le connais (laisse vide sinon : Nook Dex n'invente rien). Le niveau se coche directement sur les médailles. Tout est enregistré tout de suite."
        : lecture
          ? "Coche les médailles que tu as (recliquer une médaille la décoche), relis ta sauvegarde (garden_plus.dat) ou entre tes compteurs à la main. Nook Dex ne modifie jamais ta sauvegarde."
          : "Lis ta sauvegarde (garden_plus.dat) : Nook Dex y trouve le niveau de chaque badge et, pour la plupart, où tu en es. Tu joues sur console sans pouvoir copier ta sauvegarde ? Coche simplement les médailles de ta carte de résident."),
      h('p', { class: 'note verifier' }, "⚠️ À vérifier : le niveau des 24 badges est vérifié sur de vraies sauvegardes, mais la progression ne l'est que pour 9 badges (marqués ✔). Les noms français des badges ne sont pas officiels (marqués « non officiel ») : ils viennent du wiki Animal Crossing FR, et d'un blog pour les quelques paliers absents du wiki."),
    );

    // Pendant la saisie, toutes les cartes restent : choisir « or » ne fait pas disparaître le menu sous la souris.
    const visibles = etats.filter(e => choixPage.saisie || choixPage.filtre !== 'pas-or' || e.niveau !== 3);
    if (!visibles.length) { conteneur.append(h('p', { class: 'note' }, 'Tous tes badges sont en or. Bravo !')); return; }
    conteneur.append(h('div', { class: 'grille-cartes' }, visibles.map(e => {
      const d = e.def;
      const nomNiveau = e.niveau ? d.paliers[e.niveau - 1] : (e.lu || choixPage.saisie ? 'aucun badge' : null);
      const niveau = e.niveau || 0;
      return h('div', { class: `carte badge-carte${e.aRecuperer ? ' a-recuperer' : ''}` },
        h('h3', {}, medaille(niveau, d.pictogramme, 44, e.niveau == null ? 'niveau inconnu' : NOMS_NIVEAUX[niveau]), d.groupe),
        nomNiveau ? h('div', { class: 'badge-niveau' }, nomNiveau, e.niveau ? h('span', { class: 'aide' }, ` (${NOMS_NIVEAUX[e.niveau]})`) : null,
          e.niveau && !nomsOfficiels ? [' ', nonOfficiel(`Nom français non officiel, d'après le ${((donnees.nomsFr || {}).sourcesNoms || {})[(d.sourcesNoms || [])[e.niveau - 1]] || 'site de fans'}.`)] : null) : null,
        // Les trois paliers à cocher : cliquer une médaille donne ce niveau (recliquer redescend d'un cran).
        h('div', { class: 'badge-paliers' }, [1, 2, 3].map(r => h('button', {
          class: `badge-palier${niveau >= r ? ' atteint' : ''}`, 'data-cle': `${d.case}-palier-${r}`,
          title: `${d.paliers[r - 1]} (${NOMS_NIVEAUX[r]}) : ${d.seuils[r - 1].toLocaleString('fr-FR')}${d.unite[1] === '%' ? ' %' : ` ${d.unite[1]}`}${niveau === r ? ' — recliquer pour décocher' : ''}`,
          'aria-pressed': niveau >= r ? 'true' : 'false',
          onclick: () => saisir(d.case, { rang: r }),
        }, medaille(niveau >= r ? r : 0, null, 16), h('span', {}, nombreCourt(d.seuils[r - 1]))))),
        e.cible && e.connu ? h('div', { class: 'barre' }, h('div', { style: { width: `${Math.min(100, Math.round(e.avance * 100))}%` } })) : null,
        h('div', { class: `badge-progression${e.aRecuperer ? ' urgent' : ''}` }, texteProgression(e), e.depuisDex ? h('span', { class: 'aide' }, " (d'après ton dex)") : null),
        d.dex ? h('div', { class: 'aide' }, `📖 Dans ton dex : ${especesCochees(etat.profil, d.dex)} espèce${especesCochees(etat.profil, d.dex) > 1 ? 's' : ''} cochée${especesCochees(etat.profil, d.dex) > 1 ? 's' : ''} `,
          allerVers ? h('button', { class: 'bouton petit', onclick: () => allerVers(d.dex) }, 'Voir') : null) : null,
        choixPage.saisie ? h('div', { class: 'badge-saisie' },
          h('label', {}, `Compteur (${d.unite[1]}) `,
            h('input', {
              'data-cle': `${d.case}-valeur`, type: 'number', min: '0', step: '1', inputmode: 'numeric', placeholder: 'inconnu',
              value: e.valeur == null ? '' : String(e.valeur),
              onchange: ev => saisir(d.case, { valeur: ev.target.value }),
            }))) : null,
        e.connu ? h('div', { class: 'aide' }, `${e.valeur.toLocaleString('fr-FR')}${d.unite[1] === '%' ? ' %' : ` ${d.unite[e.valeur > 1 ? 1 : 0]}`} · paliers ${d.seuils.map(s => s.toLocaleString('fr-FR')).join(' / ')}`) : null,
        h('div', { class: 'aide badge-compte' }, h('span', {}, d.compte), d.verifie
          ? h('span', { class: 'icone-verifiee', title: 'Progression vérifiée sur de vraies sauvegardes', 'aria-label': 'Progression vérifiée sur de vraies sauvegardes', role: 'img' }, '✔')
          : h('span', { class: 'a-verifier' }, 'à vérifier')),
        h('div', { class: 'aide badge-source' }, `Seuils : ${d.sourceSeuils}`),
        d.note ? h('div', { class: 'aide' }, `ℹ️ ${d.note}`) : null);
    })));
  };

  dessiner();
  return surChangement(raison => {
    if (['badges', 'profil'].includes(raison)) dessiner();
  });
}
