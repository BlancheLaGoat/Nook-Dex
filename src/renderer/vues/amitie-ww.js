// Amitié & photos (Wild World) : guide, « Vérifier ma lettre », calculateur de lettres, et lien vers la page Villageois.
// Les règles viennent du désassemblage de la ROM européenne (ADMP), chacune avec son niveau de certitude.
// La notation est dans lib/lettres-ww.js, les listes de mots et les noms des villageois dans data/ww/amitie.json.
import { h, vider, ajouterA, notifier } from '../lib/dom.js';
import { donneesCategorie } from '../lib/etat.js';
import { noterLettre, lettresPour80, LONGUEUR_MAX, OBJECTIF_PHOTO } from '../lib/lettres-ww.js';

// Niveaux de certitude affichés à côté de chaque règle.
const CERTITUDES = {
  code: ['certain (code)', 'Lu directement dans le code du jeu (ROM européenne).'],
  probable: ['probable', 'Déduit du code, mais pas entièrement sûr.'],
  communaute: ['communauté', 'Pas lu dans le code : rapporté par les joueurs.'],
};
const certitude = c => h('span', { class: `aw-certitude aw-${c}`, title: CERTITUDES[c][1] }, CERTITUDES[c][0]);
const VERDICTS = {
  bonne: ['✅ Bonne lettre', 'aw-bonne'],
  mauvaise: ['❌ Mauvaise lettre', 'aw-mauvaise'],
  aucun: ['➖ Sans effet', 'aw-aucun'],
};
const RAISONS = {
  reconnu: 'Reconnu',
  inconnu: 'Pas dans la liste',
  debut: 'Ne commence pas par une lettre de a à z : jamais reconnu',
  max2: 'Ce début de mot a déjà compté 2 fois dans la lettre',
};
const signe = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const VALEURS_DIALOGUES = [40, 35, 30, 25, 20, 15, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -15, -20, -25, -30, -35, -40];

// Gardés le temps de la session (rien n'est enregistré dans le profil).
const choix = { langue: 'fr', texte: '', cadeau: true, amitie: 0, cadeauCalcul: true };

export async function afficherAmitieWW(conteneur, versVillageois) {
  vider(conteneur);
  const donnees = await donneesCategorie('ww', 'amitie');
  conteneur.append(h('div', { class: 'titre-page' }, h('h1', {}, '💌 Amitié & photos'),
    h('span', { class: 'sous-titre' }, 'Wild World : règles lues dans le code du jeu (ROM européenne)')));
  if (!donnees || !donnees.langues) { conteneur.append(h('p', { class: 'note' }, 'Données introuvables (data/ww/amitie.json).')); return () => {}; }
  if (!donnees.langues[choix.langue]) choix.langue = Object.keys(donnees.langues)[0];
  const listes = Object.fromEntries(Object.entries(donnees.langues).map(([k, l]) => [k, new Set(l.entrees)]));

  conteneur.append(
    carteLettre(donnees, listes),
    carteCalcul(),
    carteVillageois(versVillageois),
    h('div', { class: 'grille-cartes aw-guide' }, carteRegles(), carteSeuils(), cartePhoto(), carteMethode()),
    h('p', { class: 'aide' }, 'Sources : désassemblage de la ROM européenne de Wild World (ADMP) ; organisation de la sauvegarde d’après Leaflet (oddnebula, licence MIT). Les points « communauté » viennent des joueurs, pas du code.'));
  return () => {};
}

// ---------------------------------------------------------------------------
// Vérifier ma lettre
// ---------------------------------------------------------------------------
function carteLettre(donnees, listes) {
  const resultat = h('div', { class: 'aw-resultat' });
  const apercu = h('div', { class: 'aw-apercu', 'aria-live': 'polite' });
  const compteur = h('span', { class: 'aide' });
  const mortes = h('p', { class: 'note' });

  const mettreAJour = () => {
    const langue = donnees.langues[choix.langue];
    const r = noterLettre(choix.texte, listes[choix.langue], { cadeau: choix.cadeau });
    const [titre, classe] = VERDICTS[r.verdict];
    compteur.textContent = `${r.longueur} / ${LONGUEUR_MAX} caractères${r.tronque ? ' : la suite est ignorée par le jeu' : ''}`;
    compteur.className = r.tronque ? 'aide erreur' : 'aide';
    vider(resultat).append(
      h('div', { class: `aw-verdict ${classe}` }, h('strong', {}, titre), h('span', { class: 'aw-gain' }, `${signe(r.gain)} d’amitié`)),
      h('p', { class: 'aide' }, r.n >= 3
        ? `${r.n} mots, ${r.r} reconnu${r.r > 1 ? 's' : ''} : il en faut au moins ${r.seuil} (un quart des mots, arrondi au-dessus).`
        : r.n === 2 ? '2 mots seulement : il en faut au moins 3 pour une bonne lettre.'
          : `${r.n} mot : moins de 2 mots, la lettre n’a aucun effet.`));
    // Le texte, mot par mot : vert = reconnu, rouge = pas reconnu (la raison au survol).
    const caracteres = [...choix.texte].slice(0, LONGUEUR_MAX).join('');
    const morceaux = [];
    let pos = 0;
    for (const m of r.mots) {
      if (m.debut > pos) morceaux.push(caracteres.slice(pos, m.debut));
      morceaux.push(h('mark', { class: `aw-mot ${m.reconnu ? 'aw-ok' : 'aw-non'}`, title: RAISONS[m.raison] }, m.texte));
      pos = m.fin;
    }
    if (pos < caracteres.length) morceaux.push(caracteres.slice(pos));
    vider(apercu).append(...(morceaux.length ? morceaux : [h('span', { class: 'aide' }, 'Le texte surligné s’affiche ici.')]));
    ajouterA(vider(mortes),
      langue.mortes.length
        ? ['Entrées jamais reconnues (bug du jeu) : ', langue.mortes.map(e => (langue.coupees && langue.coupees[e] ? `« ${langue.coupees[e]} » (stocké « ${e} »)` : `« ${e} »`)).join(', '),
          '. Le jeu garde la majuscule de ces entrées alors qu’il met la lettre en minuscules : elles ne correspondent jamais. ', certitude('code'),
          langue.mortes.includes('I') ? [h('br'), 'À confirmer en jeu : une lettre « I I I » doit faire −3.'] : null]
        : 'Aucune entrée morte dans cette liste.');
  };

  const zone = h('textarea', { class: 'aw-texte', rows: 4, placeholder: 'Écris le corps de ta lettre ici…', oninput: e => { choix.texte = e.target.value; mettreAJour(); } });
  zone.value = choix.texte;
  const langues = h('select', { onchange: e => { choix.langue = e.target.value; mettreAJour(); } },
    Object.entries(donnees.langues).map(([code, l]) => h('option', { value: code, selected: code === choix.langue }, l.nom)));
  mettreAJour();

  return h('section', { class: 'carte aw-carte' },
    h('h3', {}, h('span', {}, '✉️'), 'Vérifier ma lettre'),
    h('div', { class: 'aw-reglages' },
      h('label', {}, 'Langue de la console : ', langues),
      h('label', {}, h('input', { type: 'checkbox', checked: choix.cadeau, onchange: e => { choix.cadeau = e.target.checked; mettreAJour(); } }), ' Cadeau joint')),
    h('p', { class: 'note' }, h('strong', {}, 'Écris dans la langue de ta console. '),
      'Le jeu note la lettre avec la liste de mots de sa langue, choisie d’après la langue de la DS ou de l’émulateur : français → français ; allemand, italien, espagnol → leur langue (pas encore dans Nook Dex) ; toute autre langue, japonais et chinois compris → anglais. ', certitude('code')),
    zone, compteur, apercu,
    h('p', { class: 'aide' }, h('mark', { class: 'aw-mot aw-ok' }, 'vert'), ' reconnu, ', h('mark', { class: 'aw-mot aw-non' }, 'rouge'), ' pas reconnu (survole un mot pour savoir pourquoi).'),
    resultat,
    h('p', { class: 'note verifier' }, '⚠ Une lettre de 2 mots ne vaut pas 0 : elle fait perdre 3 points.'),
    mortes,
    h('details', { class: 'aw-details' }, h('summary', {}, 'Comment le jeu note une lettre ', certitude('code')),
      h('ol', {},
        h('li', {}, `Il ne lit que le corps de la lettre, ${LONGUEUR_MAX} caractères au plus.`),
        h('li', {}, 'Il met le texte en minuscules et le découpe en mots (espaces, retours à la ligne, ponctuation).'),
        h('li', {}, 'Un mot est reconnu si ses 3 premiers caractères sont dans la liste. Une entrée de 2 lettres (« il », « la », « on », « my »…) ne reconnaît que ce mot exact. Un mot qui ne commence pas par une lettre de a à z (accent, chiffre…) n’est jamais reconnu.'),
        h('li', {}, 'Un même début de 3 lettres compte au plus 2 fois par lettre.'),
        h('li', {}, 'Au moins 3 mots et au moins un quart de mots reconnus : bonne lettre (+3, +5 avec un objet joint, n’importe lequel). Sinon, 2 mots ou plus : mauvaise lettre (−3). Moins de 2 mots : aucun effet.'))));
}

// ---------------------------------------------------------------------------
// Calculateur
// ---------------------------------------------------------------------------
function carteCalcul() {
  const sortie = h('div', { class: 'aw-resultat' });
  const mettreAJour = () => {
    const n = lettresPour80(choix.amitie, choix.cadeauCalcul);
    const gain = choix.cadeauCalcul ? 5 : 3;
    vider(sortie).append(n === 0
      ? h('div', { class: 'aw-verdict aw-bonne' }, h('strong', {}, `Déjà ${OBJECTIF_PHOTO} ou plus : la photo est possible.`))
      : h('div', { class: 'aw-verdict' }, h('strong', {}, `${n} bonne${n > 1 ? 's' : ''} lettre${n > 1 ? 's' : ''}`),
        h('span', { class: 'aw-gain' }, `+${gain} par lettre, de ${choix.amitie} à ${Math.min(127, choix.amitie + n * gain)}`)));
  };
  const champ = h('input', { type: 'number', min: -128, max: 127, step: 1, value: choix.amitie, class: 'aw-nombre',
    oninput: e => { const v = Math.trunc(Number(e.target.value)); choix.amitie = Number.isFinite(v) ? Math.max(-128, Math.min(127, v)) : 0; mettreAJour(); } });
  mettreAJour();
  return h('section', { class: 'carte aw-carte' },
    h('h3', {}, h('span', {}, '🧮'), `Combien de lettres pour ${OBJECTIF_PHOTO} ?`),
    h('div', { class: 'aw-reglages' },
      h('label', {}, 'Amitié actuelle : ', champ),
      h('label', {}, h('input', { type: 'checkbox', checked: choix.cadeauCalcul, onchange: e => { choix.cadeauCalcul = e.target.checked; mettreAJour(); } }), ' Avec un cadeau joint')),
    h('p', { class: 'aide' }, 'La valeur de départ d’un nouveau villageois n’est pas connue : 0 par défaut. Ta vraie valeur s’affiche dans la page « Villageois », après lecture de ta sauvegarde.'),
    sortie);
}

// ---------------------------------------------------------------------------
// Mes villageois (lien vers la page Villageois)
// ---------------------------------------------------------------------------
function carteVillageois(versVillageois) {
  return h('section', { class: 'carte aw-carte' },
    h('h3', {}, h('span', {}, '🐾'), 'Mes villageois'),
    h('p', { class: 'aide' }, 'Ton amitié réelle avec chaque villageois, son surnom pour toi et sa photo : lis ta sauvegarde dans la page « Villageois ».'),
    h('p', {}, h('button', { class: 'bouton principal', onclick: versVillageois }, 'Voir mes villageois')));
}

// ---------------------------------------------------------------------------
// Guide
// ---------------------------------------------------------------------------
const regle = (texte, c) => h('li', {}, texte, ' ', certitude(c));

function carteRegles() {
  return h('section', { class: 'carte' },
    h('h3', {}, h('span', {}, '📜'), 'Ce qui change l’amitié'),
    h('ul', { class: 'aw-liste' },
      regle('Un nombre entre −128 et 127 pour chaque joueur, par villageois.', 'code'),
      regle('Lettre : bonne +3, bonne avec un objet joint (n’importe lequel) +5, mauvaise −3, moins de 2 mots 0.', 'code'),
      regle('Objet donné pendant une discussion : soit +5 (+5 de plus si l’objet vaut au moins 1 000, +10 de plus s’il vaut au moins 2 000), soit +2 (+5 puis +5 aux mêmes seuils). La valeur est sans doute le prix de l’objet ; on ne sait pas ce qui fait choisir un barème ou l’autre.', 'probable'),
      h('li', {}, 'Discussions : le jeu ajoute ou retire une valeur tirée d’une table fixe. On ne sait pas quelle discussion utilise quelle valeur. ', certitude('code'),
        h('div', { class: 'aide' }, 'Valeurs possibles : ', VALEURS_DIALOGUES.map(signe).join(', '), '.'))));
}

function carteSeuils() {
  return h('section', { class: 'carte' },
    h('h3', {}, h('span', {}, '📏'), 'Les seuils'),
    h('ul', { class: 'aw-liste' },
      regle('80 et plus : le villageois peut te donner sa photo.', 'code'),
      regle('64 et plus : certaines requêtes et lettres des villageois.', 'code'),
      h('li', {}, '−10 ou moins : seuil lu dans le code ', certitude('code'), ' ; son effet, le villageois n’utilise plus le surnom qu’il t’a donné ', certitude('probable'), '.')));
}

function cartePhoto() {
  return h('section', { class: 'carte' },
    h('h3', {}, h('span', {}, '📷'), 'La photo'),
    h('p', { class: 'aide' }, 'Le jeu vérifie, dans l’ordre : ', certitude('code')),
    h('ol', { class: 'aw-liste' },
      h('li', {}, 'que la photo n’a pas déjà été donnée ;'),
      h('li', {}, `que l’amitié est d’au moins ${OBJECTIF_PHOTO} ;`),
      h('li', {}, 'qu’il te reste une place libre dans les poches. Sinon, le villageois te le dit, la photo ne compte pas comme donnée, et il pourra réessayer plus tard.')),
    h('ul', { class: 'aw-liste' },
      regle('156 photos : 150 villageois et 6 personnages spéciaux.', 'code'),
      regle('Déclenchement : environ 15 minutes sans que le villageois te voie, puis il accourt, l’air surpris, et te remercie pour votre amitié. Le tirage est aléatoire.', 'communaute'),
      regle('Bug des paresseux : un villageois paresseux peut faire comme s’il t’avait déjà donné sa photo. C’est définitif pour ce personnage : la seule solution est de recommencer l’amitié avec un autre.', 'communaute'),
      h('li', {}, 'Photos spéciales ', certitude('communaute'), ' :',
        h('ul', {},
          h('li', {}, 'Katie et Kaitlin : réunir Katie avec sa mère ;'),
          h('li', {}, 'K.K. : guitare country ;'),
          h('li', {}, 'Pascal : coquille Saint-Jacques ;'),
          h('li', {}, 'Pelly : 100 millions de clochettes épargnées ;'),
          h('li', {}, 'Phyllis : 500 millions ;'),
          h('li', {}, 'Tom Nook : coffre-fort.')))));
}

function carteMethode() {
  return h('section', { class: 'carte' },
    h('h3', {}, h('span', {}, '💡'), 'La méthode conseillée'),
    h('ol', { class: 'aw-liste' },
      h('li', {}, 'Écris « Salut mon ami » (console en français) ou « Hello my friend » (console en anglais).'),
      h('li', {}, 'Joins un objet, n’importe lequel : +5 par lettre.'),
      h('li', {}, `16 lettres pour passer de 0 à ${OBJECTIF_PHOTO}.`),
      h('li', {}, 'Garde toujours une place libre dans tes poches.')));
}
