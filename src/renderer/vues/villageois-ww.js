// Villageois (Wild World) : après lecture de la sauvegarde, pour le personnage choisi, l'amitié de chaque villageois de
// la ville et du villageois du bloc d'échange entre villes (surnom, photo, état). LECTURE SEULE : rien n'est modifié ni
// gardé (la lecture est oubliée en quittant l'appli).
// Lecture dans lib/sauvegarde-ww.js (amitieWW), noms et photos dans data/ww/amitie.json.
import { h, vider, image, notifier } from '../lib/dom.js';
import { donneesCategorie } from '../lib/etat.js';
import { amitieWW, souvenirDuJoueur, etatAmitie, origineEchange, SEUIL_PHOTO } from '../lib/sauvegarde-ww.js';

const MAX_AMITIE = 127;
const ETATS = {
  jamais: ['Pas encore rencontré', 'vw-jamais'],
  'sous-seuil': [`En dessous du seuil photo (${SEUIL_PHOTO})`, 'vw-sous-seuil'],
  possible: ['Photo possible', 'vw-possible'],
  obtenue: ['Photo obtenue', 'vw-obtenue'],
};
const ORIGINES = { ancien: 'Ancien voisin (parti)', 'autre-ville': 'Arrive d’une autre ville' };

// Gardé le temps de la session seulement.
const choix = { sauvegarde: null, joueur: 0 };

export async function afficherVillageoisWW(conteneur, versAmitie) {
  vider(conteneur);
  const [donnees, photos] = await Promise.all([donneesCategorie('ww', 'amitie'), donneesCategorie('ww', 'photos')]);
  const villageoisDonnees = new Map(((donnees && donnees.villageois) || []).map(v => [v.id, v]));
  const imagesPhotos = new Map((photos || []).map(p => [p.id, p.image]));
  const corps = h('div', {});

  const ouvrir = async () => {
    try {
      const fichier = await window.nook.lireSauvegarde('Ouvrir ma sauvegarde Wild World (.sav ou .dsv)', 'ww');
      if (!fichier) return;
      choix.sauvegarde = amitieWW(fichier.octets);
      choix.joueur = 0;
    } catch (e) { notifier(`Lecture impossible : ${e.message}`, 'erreur'); return; }
    notifier(`${choix.sauvegarde.villageois.length} villageois lus.`);
    dessiner();
  };

  // Une carte par villageois ; origine : libellé du bloc d'échange (sinon null).
  const carte = (v, joueur, origine) => {
    const infos = villageoisDonnees.get(v.id);
    const nom = infos ? infos.fr : `Villageois n° ${v.id}`;
    const m = souvenirDuJoueur(v, joueur);
    const etatV = etatAmitie(m);
    const [libelle, classe] = ETATS[etatV];
    const img = infos && infos.photo && imagesPhotos.get(infos.photo);
    return h('div', { class: `carte vw-carte ${classe}` },
      h('div', { class: 'vw-tete' },
        img ? image(img, `Photo de ${nom}`, 'vignette vw-photo') : null,
        h('div', { class: 'vw-nom' },
          h('h3', {}, nom),
          v.tic ? h('div', { class: 'aide' }, `« ${v.tic} »`) : null,
          origine ? h('div', { class: 'vw-origine' }, origine === 'ancien' ? '👋 ' : '🚚 ', ORIGINES[origine]) : null,
          !origine && v.deplacement === 10 ? h('div', { class: 'aide' }, '🚚 En train d’emménager') : null)),
      h('span', { class: `vw-etat ${classe}` }, libelle),
      m ? [
        h('div', { class: 'vw-ligne' }, h('span', { class: 'aide' }, 'Amitié'),
          h('strong', { class: m.amitie < 0 ? 'aw-non-texte' : '' }, `${m.amitie} / ${MAX_AMITIE}`)),
        h('div', { class: 'vw-barre', title: `Seuil de la photo : ${SEUIL_PHOTO}` },
          h('div', { class: 'vw-rempli', style: { width: `${Math.max(0, m.amitie) / MAX_AMITIE * 100}%` } }),
          h('div', { class: 'vw-repere', style: { left: `${SEUIL_PHOTO / MAX_AMITIE * 100}%` } })),
        h('div', { class: 'vw-ligne' }, h('span', { class: 'aide' }, 'Surnom'), m.surnom ? `« ${m.surnom} »` : h('span', { class: 'aide' }, 'aucun')),
        h('div', { class: 'vw-ligne' }, h('span', { class: 'aide' }, 'Photo'), m.photo ? '📷 Donnée' : 'Pas encore'),
        etatV === 'possible' ? h('p', { class: 'aide' }, 'Garde une place libre dans tes poches : il pourra te la donner.') : null,
      ] : h('p', { class: 'aide' }, `Il n’a encore aucun souvenir de ${joueur.nom || 'ce personnage'}.`));
  };

  function dessiner() {
    vider(corps);
    const s = choix.sauvegarde;
    if (!s) {
      corps.append(h('div', { class: 'carte vw-vide' },
        h('p', {}, 'Ouvre ta sauvegarde (.sav ou .dsv) puis choisis ton personnage : pour chaque villageois, tu verras votre amitié, le surnom qu’il te donne et s’il t’a déjà donné sa photo.'),
        h('p', { class: 'aide' }, 'Lecture seule : ta sauvegarde n’est jamais modifiée, et rien n’est gardé quand tu quittes Nook Dex.')));
      return;
    }
    if (!s.joueurs.length) { corps.append(h('p', { class: 'note' }, 'Aucun personnage dans cette ville.')); return; }
    const joueur = s.joueurs[Math.min(choix.joueur, s.joueurs.length - 1)];
    corps.append(h('div', { class: 'aw-reglages' }, h('label', {}, 'Personnage : ',
      h('select', { onchange: e => { choix.joueur = Number(e.target.value); dessiner(); } },
        s.joueurs.map((j, i) => h('option', { value: i, selected: j === joueur }, j.nom || `Joueur ${j.numero}`))))));
    corps.append(h('h2', { class: 'vw-titre' }, `🏡 Villageois de la ville (${s.villageois.length})`),
      s.villageois.length
        ? h('div', { class: 'grille-cartes vw-grille' }, s.villageois.map(v => carte(v, joueur, null)))
        : h('p', { class: 'aide' }, 'Aucun villageois dans cette ville.'));
    if (s.echange) {
      corps.append(h('h2', { class: 'vw-titre' }, '✉️ Bloc d’échange entre villes'),
        h('div', { class: 'grille-cartes vw-grille' }, carte(s.echange, joueur, origineEchange(s.echange, joueur))));
    }
    corps.append(h('p', { class: 'aide' },
      'Amitié de −128 à 127 ; photo possible à partir de 80, s’il te reste une place dans les poches. Le drapeau « photo donnée » est celui que le jeu vérifie et active quand il donne la photo. ',
      'Emplacements dans la sauvegarde d’après Leaflet (oddnebula, licence MIT) ; noms des villageois extraits de la ROM européenne.'));
  }

  conteneur.append(
    h('div', { class: 'titre-page' }, h('h1', {}, '🐾 Villageois'), h('span', { class: 'sous-titre' }, 'Wild World : amitié et photos lues dans ta sauvegarde')),
    h('p', {}, h('button', { class: 'bouton principal', onclick: ouvrir }, 'Ouvrir ma sauvegarde Wild World'), ' ',
      h('button', { class: 'bouton', onclick: versAmitie }, '💌 Comment gagner de l’amitié')),
    corps);
  dessiner();
  return () => {};
}
