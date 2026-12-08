// Données de l'écran « Amitié & photos » de Wild World : listes de mots qui notent les lettres, et noms des villageois
// de la sauvegarde.
//
// Sources :
//  - listes de mots : relevées dans la ROM européenne (ADMP), une par langue de la console, dans sources/ww/
//    mots_lettres_FR.txt et mots_lettres_EN.txt (non envoyés sur GitHub), au format « A (60) : aba, abe, … ».
//    Le jeu, au chargement, coupe chaque entrée à 3 caractères et garde la casse (« Xmas » devient « Xma ») ; la
//    lettre, elle, est mise en minuscules avant la comparaison : une entrée qui contient une majuscule ne reconnaît
//    donc jamais rien (entrée morte, bug du jeu). On reproduit ça tel quel, et on liste les mortes pour l'affichage.
//  - villageois : numéro d'espèce (octet +0x6CB d'une fiche de la sauvegarde) -> nom français, extrait de la ROM
//    européenne (st_npc_name.bmg), dans sources/ww/villageois_WW_FR.txt (« numéro <tab> nom », 150 lignes) ; la photo
//    de chaque villageois est retrouvée dans data/ww/photos.json par son nom français.
//
// Écrit data/ww/amitie.json. Lancer avec : npm run donnees:amitie-ww
const fs = require('fs');
const path = require('path');
const { DOSSIER_DATA, DOSSIER_SOURCES, ecrireJson } = require('./lib/outils');

// Pour ajouter l'allemand, l'italien ou l'espagnol : une ligne ici et le fichier dans sources/ww/.
const LANGUES = [
  { code: 'fr', nom: 'Français', fichier: 'mots_lettres_FR.txt' },
  { code: 'en', nom: 'Anglais (et toute autre langue de la console)', fichier: 'mots_lettres_EN.txt' },
];
const FICHIER_VILLAGEOIS = path.join(DOSSIER_SOURCES, 'ww', 'villageois_WW_FR.txt');

// Une liste « A (60) : aba, abe, … » -> entrées comme le jeu les garde (3 caractères au plus, casse gardée, sans doublon).
// coupees : entrée gardée -> entrée de la liste, quand le jeu l'a coupée (« Xma » -> « Xmas »), pour l'affichage.
function lireListe(texte) {
  const entrees = [], coupees = {};
  for (const ligne of texte.split(/\r?\n/)) {
    const m = ligne.match(/^\s*\S+\s*\(\d+\)\s*:(.*)$/);
    if (!m) continue;
    for (const brute of m[1].split(',')) {
      const nette = brute.trim();
      const e = [...nette].slice(0, 3).join('');
      if (e !== nette) coupees[e] = nette;
      if (e && !entrees.includes(e)) entrees.push(e);
    }
  }
  return { entrees, mortes: entrees.filter(e => /\p{Lu}/u.test(e)), coupees };
}

// « numéro <tab> nom » -> [{ id, fr }] ; les lignes qui ne commencent pas par un numéro (en-tête) sont ignorées.
function lireVillageois(texte) {
  return texte.split(/\r?\n/).map(l => l.match(/^(\d+)\t(.+?)\s*$/)).filter(Boolean).map(m => ({ id: Number(m[1]), fr: m[2] }));
}

const cle = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function principal() {
  const langues = {};
  for (const l of LANGUES) {
    const { entrees, mortes, coupees } = lireListe(fs.readFileSync(path.join(DOSSIER_SOURCES, 'ww', l.fichier), 'utf8'));
    langues[l.code] = { nom: l.nom, entrees, mortes, coupees };
    console.log(`${l.code} : ${entrees.length} entrées (${mortes.length} mortes : ${mortes.join(', ') || 'aucune'})`);
  }

  const photos = JSON.parse(fs.readFileSync(path.join(DOSSIER_DATA, 'ww', 'photos.json'), 'utf8'));
  // « Photo de Lucie », « Photo d'Alphonse », « Photo Mathilda » -> la clé du nom.
  const parNom = new Map(photos.map(p => [cle(p.nom.fr.replace(/^Photo (de |d'|d’)?/, '')), p.id]));
  const villageois = lireVillageois(fs.readFileSync(FICHIER_VILLAGEOIS, 'utf8')).map(v => ({ ...v, photo: parNom.get(cle(v.fr)) || null }));
  if (villageois.length !== 150 || villageois.some((v, i) => v.id !== i)) throw new Error(`villageois_WW_FR.txt : 150 lignes numérotées de 0 à 149 attendues (${villageois.length} lues)`);
  const sansPhoto = villageois.filter(v => !v.photo).map(v => v.fr);

  const f = ecrireJson('ww/amitie.json', {
    _genere: 'Fichier fabriqué par scripts/amitie-ww.js : ne pas modifier à la main.',
    source: 'Listes de mots et noms des villageois : ROM européenne de Wild World (ADMP)',
    langues, villageois,
  });
  console.log(`${villageois.length} villageois -> ${path.relative(process.cwd(), f)}`);
  if (sansPhoto.length) console.log(`${sansPhoto.length} sans photo trouvée : ${sansPhoto.join(', ')}`);
}

if (require.main === module) principal().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { lireListe, lireVillageois };
