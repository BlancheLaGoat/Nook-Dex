// Carte de la ville de Wild World : types d'acres (avec leur terrain) et objets de la carte, en français.
//
// Sources :
//  - liste des objets (numéro, nom anglais, catégorie) et des types d'acres : Leaflet (oddnebula, licence MIT),
//    js/data.js, gardé hors du dépôt dans leaflet/ (non envoyé sur GitHub) ;
//  - terrain de chaque acre (16×16) : les modèles de l'outil arrosoir (data/arrosoir/modeles.json), qui utilisent le même
//    numéro d'acre que la sauvegarde ; les variantes d'un même numéro ne diffèrent que par les maisons des villageois
//    (cases H et h), qui viennent ici de la sauvegarde ;
//  - noms français : table du jeu ww_language_name (Nookipedia), puis fiches du dex, puis libellés Nook Dex (« src »);
//  - classement pour la note des acres (arbres, mauvaises herbes, objets au sol, déchets, fleurs) : plages de numéros
//    du code du jeu (func_0204a1c0 / func_0204a630 de la décompilation, documentées par Leaflet, docs/RESEARCH.md).
//
// Écrit data/ww/carte.json. Lancer avec : npm run donnees:carte-ww   (--libelles : liste des libellés Nook Dex)
const fs = require('fs');
const path = require('path');
const { DOSSIER_DATA, DOSSIER_SOURCES, slug, ecrireJson } = require('./lib/outils');

const RACINE = path.join(__dirname, '..');
const FICHIER_LEAFLET = path.join(RACINE, 'leaflet', 'js', 'data.js');
const lireData = f => JSON.parse(fs.readFileSync(path.join(DOSSIER_DATA, f), 'utf8'));

// ---------- Libellés Nook Dex (rien dans le jeu ni dans le dex) ----------
const ESSENCES = { Peach: 'Pêcher', Apple: 'Pommier', Orange: 'Oranger', Pear: 'Poirier', Cherry: 'Cerisier', Money: 'Arbre à argent', Cedar: 'Cèdre', Palm: 'Cocotier' };
const STADES = { Sapling: 'pousse', Small: 'petit', Medium: 'moyen', Large: 'grand' };
const TAILLES_SOUCHE = { Small: 'petite', Medium: 'moyenne', Large: 'grande', 'Fully Grown': null };
const SPECIAUX = { Furniture: 'meuble caché', Bees: 'guêpes', Bells: 'clochettes', Acorn: 'gland', 'Festive Lights': 'guirlandes' };
const BATIMENTS = {
  'Town Hall': 'Mairie', Sign: 'Panneau', 'Gate House': 'Portail', "Able Sister's": 'Couture Doigts de fée', Museum: 'Musée',
  "Redd's Tent": 'Tente de Rounard', "Katrina's Tent": 'Tente de Katrina', 'Bulletin Board': 'Tableau d’affichage',
  'Invisible Mailbox': 'Boîte aux lettres (invisible)', "New Year's Countdown Sign": 'Panneau du compte à rebours',
  "Gulliver's Ship": 'Bateau de Gulliver', "Gracie's Car": 'Voiture de Carla',
  'House (Small)': 'Maison (petite)', 'House (Upgrade #1)': 'Maison (agrandie 1)', 'House (Upgrade #2)': 'Maison (agrandie 2)',
  'House (Second Floor)': 'Maison (étage)', 'House (West Wing Only)': 'Maison (aile ouest)', 'House (Right Wing Only)': 'Maison (aile est)',
  'House (Mansion)': 'Villa',
};
const DIVERS = {
  'Lost Item': 'Objet perdu', Letter: 'Lettre', Present: 'Cadeau', 'Sold-out Sign': 'Panneau « épuisé »',
  'Carpet Package': 'Colis (sol)', 'Wall Package': 'Colis (papier peint)', 'S Carpet Package': 'Colis (sol)',
  'S Wall Package': 'Colis (papier peint)', 'S Furniture Box': 'Colis (meuble)', 'S Can Package': 'Colis',
  'Dead Red Turnip (Buried)': 'Navet rouge mort (enterré)',
  'Honey Comb (Unused)': 'Rayon de miel (inutilisé)', 'Four Leaf Clover (Unused)': 'Trèfle à 4 feuilles (inutilisé)',
};
// Catégorie Leaflet → libellé quand un objet posé n'a pas de nom français (le nom anglais est gardé à côté).
const CATEGORIES_LEAFLET = {
  Furniture: 'Meuble', Shirts: 'Vêtement', Hats: 'Chapeau', 'Custom Hats': 'Chapeau', 'Glasses/Masks': 'Accessoire',
  Umbrellas: 'Parapluie', Stationary: 'Papeterie', Wallpaper: 'Papier peint', Carpets: 'Sol', Songs: 'Morceau de K.K.',
  Insects: 'Insecte', Fish: 'Poisson', Tools: 'Outil', Paint: 'Peinture', 'Flower Bags': 'Sac de graines', Items: 'Objet',
};
const COULEURS = { Red: 'rouge', White: 'blanc', Yellow: 'jaune', Pink: 'rose', Purple: 'mauve', Black: 'noir', Orange: 'orange', Blue: 'bleu' };
const ESPECES_FLEURS = { Tulips: 'tulipe', Pansies: 'pensee', Cosmos: 'cosmos', Roses: 'rose' };
// Types d'acres de bordure (sans modèle dans l'outil arrosoir).
const ACRES_BORDURE = { 'Cliff Walls': ['Falaise', 'falaise'], 'Ocean Acre': ['Mer', 'mer'], 'Misc. Acres': ['Vide', 'vide'] };

// ---------- Classement pour la note des acres (code du jeu) ----------
const NOTE = {
  source: 'Code du jeu : relevé des acres func_0204a1c0 / func_02049e40 et note func_0204a630 (décompilation ; Leaflet, docs/RESEARCH.md et js/perfect.js).',
  arbres: [[0x26, 0x2A], [0x2F, 0x5B], [0x5D, 0x61], [0x66, 0x6D], [0xC8, 0xCF]],
  mauvaises_herbes: [[0x21, 0x24]],
  fleurs: [[0x00, 0x1A], [0x1C, 0x1D], [0x8A, 0xA3], [0xA5, 0xA5]],
  rafflesia: [[0x1B, 0x1B]],
  dechets: [[0x1320, 0x1322]],
  // Objets au sol : classes 1 à 4 (numéro >> 12), non enterrés, sauf fruits, glands, noix de coco, déchets, navets
  // pourris, coquillages et pièce d'OVNI. Un fossile laissé sur le sol compte (0x1549 n'est pas exclu).
  objets_au_sol: { classes: [1, 2, 3, 4], sauf: [[0x1518, 0x151C], [0x1542, 0x1546], [0x1548, 0x1548], [0x154A, 0x155C], [0x1568, 0x1568], [0x1320, 0x1322]] },
};

function lireLeaflet() {
  if (!fs.existsSync(FICHIER_LEAFLET)) throw new Error(`Il manque ${path.relative(RACINE, FICHIER_LEAFLET)} (dossier du save editor Leaflet).`);
  const t = fs.readFileSync(FICHIER_LEAFLET, 'utf8');
  return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
}

const nombre = s => Number(String(s).replace(/,/g, '')).toLocaleString('fr-FR').replace(/[  ]/g, ' ');
const majuscule = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Une ligne de Leaflet [numéro, nom anglais, catégorie] → objet de la carte.
function objetCarte(en, catL, jeu, dex) {
  let m;
  const o = { en };
  if (catL === 'Empty') return { ...o, cat: 'vide', fr: '', src: 'nookdex' };
  if (catL === 'Occupied Space') return { ...o, cat: 'occupe', fr: '', src: 'nookdex' };
  if (/^(Flowers|Watered Flowers|Parched Flowers)$/.test(catL)) {
    const etat = catL === 'Watered Flowers' ? 'arrosee' : catL === 'Parched Flowers' ? 'fanee' : 'normale';
    const base = en.replace(/\s*-\s*\[(Watered|Parched)\]$/, '');
    const nomBase = base === 'Yellow Cosmos' ? jeu('Sun Cosmos') : base === 'Rafflesia' ? 'Rafflesia' : jeu(base);
    Object.assign(o, { cat: 'fleur', etat });
    if (base !== 'Gold Roses' && (m = /^(\w+) (Tulips|Pansies|Cosmos|Roses)$/.exec(base))) { o.espece = ESPECES_FLEURS[m[2]]; o.couleur = COULEURS[m[1]]; }
    else o.espece = base === 'Gold Roses' ? 'rose-doree' : base === "Jacob's Ladder" ? 'echelle' : 'rafflesia';
    o.fr = majuscule(nomBase) + (etat === 'arrosee' ? ' (arrosée)' : etat === 'fanee' ? ' (fanée)' : '');
    o.src = base === 'Rafflesia' || etat !== 'normale' ? 'nookdex' : 'jeu';
    return o;
  }
  if (catL === 'Weeds') {
    if (/^Weed #/.test(en)) return { ...o, cat: 'mauvaise-herbe', fr: 'Mauvaise herbe', src: 'nookdex' };
    if (/^Dandelion/.test(en)) return { ...o, cat: 'plante', fr: majuscule(jeu(en)), src: 'jeu' };
    return { ...o, cat: 'plante', fr: en.includes('Lucky') ? 'Trèfle sec (porte-bonheur)' : 'Trèfle sec', src: 'nookdex' };
  }
  if (catL === 'Trees' || catL === 'Palm Trees') {
    const palmier = catL === 'Palm Trees';
    const mort = /^Dead /.test(en);
    const n = en.replace(/^Dead /, '');
    let essence = palmier ? 'Palm' : null, stade = null, fruits = false, souche = false, taille = null;
    if ((m = /^(Small|Medium|Large|Fully Grown) (?:(Cedar|Palm) )?Stump$/.exec(n))) { souche = true; taille = TAILLES_SOUCHE[m[1]]; essence = m[2] || essence; }
    else if ((m = /^(?:(Small|Medium|Large|Fully Grown) )?(?:(Peach|Apple|Orange|Pear|Cherry|Money|Cedar|Palm) )?(Sapling|Tree)/.exec(n))) {
      essence = m[2] || essence;
      stade = m[1] === 'Fully Grown' ? null : m[1] || (/Sapling/.test(n) ? 'Sapling' : null);
      fruits = /\[(Fruit|Money)\]/.test(n);
    } else throw new Error(`Arbre non reconnu : ${en}`);
    const nom = essence ? ESSENCES[essence] : 'Arbre';
    if (souche) o.fr = `Souche${essence ? ` de ${nom.toLowerCase()}` : ''}${taille ? ` (${taille})` : ''}`;
    else if (mort) o.fr = `${nom} mort (pousse)`;
    else o.fr = `${nom}${stade ? ` (${STADES[stade]})` : ''}${fruits ? (palmier ? ' (avec noix)' : essence === 'Money' ? ' (avec clochettes)' : ' (avec fruits)') : ''}`;
    o.cat = souche ? 'souche' : palmier ? 'cocotier' : essence && essence !== 'Cedar' ? 'arbre-fruitier' : 'arbre';
    if (essence) o.essence = slug(ESSENCES[essence]);
    o.src = 'nookdex';
    return o;
  }
  if (catL === 'Special Trees') {
    m = /^(Cedar Tree|Tree) - \[(.+)\]$/.exec(en);
    return { ...o, cat: 'arbre', special: true, fr: `${m[1] === 'Cedar Tree' ? 'Cèdre' : 'Arbre'} (${SPECIAUX[m[2]]})`, src: 'nookdex' };
  }
  if (catL === 'Special Stumps') return { ...o, cat: 'souche', fr: 'Souche spéciale', src: 'nookdex' };
  if (catL === 'Rocks' || catL === 'Unused Rocks') {
    return { ...o, cat: 'rocher', fr: catL === 'Unused Rocks' ? 'Rocher (inutilisé)' : /^Money/.test(en) ? 'Rocher à clochettes' : 'Rocher', src: 'nookdex' };
  }
  if (catL === 'Buildings') {
    if ((m = /^Neighbor House #(\d)$/.exec(en))) return { ...o, cat: 'batiment', maison_villageois: Number(m[1]), fr: 'Maison d’un villageois', src: 'nookdex' };
    if (jeu(en)) return { ...o, cat: 'batiment', fr: jeu(en), src: 'jeu' };
    if (!BATIMENTS[en]) throw new Error(`Bâtiment sans libellé : ${en}`);
    return { ...o, cat: 'batiment', fr: BATIMENTS[en], src: 'nookdex', ...(/^House/.test(en) ? { maison_joueur: true } : {}) };
  }
  if (catL === 'Patterns') {
    m = /^Pattern #(\d) - Player #(\d)$/.exec(en);
    return { ...o, cat: 'motif', motif: Number(m[1]), joueur: Number(m[2]), fr: `Motif ${m[1]}`, src: 'nookdex' };
  }
  if (/^Fake Buried Spot/.test(catL)) return { ...o, cat: 'objet', fr: 'Faux trou', src: 'nookdex' };
  if (catL === 'Buried Turnips') {
    return DIVERS[en] ? { ...o, cat: 'navet', fr: DIVERS[en], src: 'nookdex' } : { ...o, cat: 'navet', fr: `${majuscule(jeu('Red Turnip'))} (enterré)`, src: 'jeu' };
  }
  if (catL === 'Snowmen') return { ...o, cat: 'objet', fr: majuscule(jeu('Snowman')), src: 'jeu' };
  if (catL === 'Garbage') return { ...o, cat: 'dechet', fr: majuscule(jeu(en)), src: 'jeu' };
  if (catL === 'Fossil') return { ...o, cat: 'fossile', fr: majuscule(jeu(en)), src: 'jeu' };
  if (catL === 'Sea Shells') return { ...o, cat: 'coquillage', fr: majuscule(jeu(en)), src: 'jeu' };
  if (catL === 'Fruit') return { ...o, cat: 'fruit', fr: majuscule(jeu(en)), src: 'jeu' };
  if (catL === 'Bells') return { ...o, cat: 'objet', fr: `${nombre(en.replace(/ Bells$/, ''))} clochettes`, src: 'nookdex' };
  if (catL === 'Turnips' && /^\d+ Turnips$/.test(en)) return { ...o, cat: 'objet', fr: `${en.replace(/ Turnips$/, '')} navets`, src: 'nookdex' };
  if (/^Note in a Bottle/.test(en)) return { ...o, cat: 'objet', fr: majuscule(jeu('Note in a Bottle')), src: 'jeu' };
  if (jeu(en)) return { ...o, cat: 'objet', fr: majuscule(jeu(en)), src: 'jeu' };
  if (dex.get(slug(en))) return { ...o, cat: 'objet', fr: majuscule(dex.get(slug(en))), src: 'dex' };
  if (DIVERS[en]) return { ...o, cat: 'objet', fr: DIVERS[en], src: 'nookdex' };
  return { ...o, cat: 'objet', fr: CATEGORIES_LEAFLET[catL] || 'Objet', sansNom: true, src: 'nookdex' };
}

// Libellé d'un type d'acre, sans le nombre de maisons de la variante du modèle (les maisons viennent de la sauvegarde).
function libelleAcre(x) {
  const sansMaisons = s => s.replace(/,\s*\d+\s*maisons?/g, '').replace(/\s*—?\s*aucune maison construite/g, '').trim();
  return [sansMaisons(x.onglet_fr), sansMaisons(x.etiquette_fr)].filter(Boolean).join(' — ');
}

function principal() {
  const D = lireLeaflet();
  const langue = new Map(JSON.parse(fs.readFileSync(path.join(DOSSIER_SOURCES, 'cargo', 'ww_language_name.json'), 'utf8'))
    .map(x => [String(x.en_name).toLowerCase(), x.fr_name]));
  const jeu = en => langue.get(String(en).toLowerCase()) || null;
  const dex = new Map();
  for (const cat of ['meubles', 'vetements', 'outils', 'papeterie', 'papiers-peints', 'sols', 'kk', 'insectes', 'poissons', 'gyroides', 'fossiles', 'art', 'photos']) {
    for (const e of lireData(`ww/${cat}.json`)) if (!dex.has(slug(e.nom.en))) dex.set(slug(e.nom.en), e.nom.fr);
  }

  const objets = {};
  for (const [code, en, catL] of D.items) {
    const o = objetCarte(en, catL, jeu, dex);
    if (typeof o.fr !== 'string' || (!o.fr && !['vide', 'occupe'].includes(o.cat))) throw new Error(`Objet sans libellé : 0x${code.toString(16)} ${en}`);
    objets[code] = o;
  }

  const fichierModeles = lireData('arrosoir/modeles.json');
  const parId = new Map();
  for (const x of fichierModeles.modeles) if (!parId.has(parseInt(x.id, 16))) parId.set(parseInt(x.id, 16), x);
  const acres = {};
  for (const [id, en, groupe] of D.acres) {
    const x = parId.get(id);
    if (x) acres[id] = { en, fr: libelleAcre(x), terrain: x.terrain.map(l => l.replace(/[Hh]/g, '.')) };
    else {
      if (!ACRES_BORDURE[groupe]) throw new Error(`Acre sans modèle ni libellé : ${id} ${en} (${groupe})`);
      const [fr, bordure] = ACRES_BORDURE[groupe];
      acres[id] = { en, fr, bordure };
    }
  }

  const f = ecrireJson('ww/carte.json', {
    _genere: 'Fichier fabriqué par scripts/carte-ww.js : ne pas modifier à la main.',
    sources: [
      'Leaflet (oddnebula, licence MIT) : numéros et noms anglais des objets et des types d’acres (js/data.js), emplacements de la carte dans la sauvegarde',
      'Outil arrosoir (data/arrosoir/modeles.json) : terrain 16×16 de chaque type d’acre',
      'Nookipedia, table ww_language_name : noms français du jeu ; sinon fiches du dex ; sinon libellés Nook Dex (src « nookdex »)',
    ],
    legende_terrain: fichierModeles.legende,
    note: NOTE,
    acres,
    objets,
  });
  const parSrc = Object.values(objets).reduce((m, o) => ({ ...m, [o.src]: (m[o.src] || 0) + 1 }), {});
  console.log(`${Object.keys(acres).length} types d'acres (${Object.values(acres).filter(a => a.terrain).length} avec terrain), ${Object.keys(objets).length} objets ${JSON.stringify(parSrc)} -> ${path.relative(process.cwd(), f)}`);
  console.log(`objets sans nom français (catégorie + nom anglais) : ${Object.values(objets).filter(o => o.sansNom).length}`);
  return objets;
}

if (require.main === module) {
  try {
    const objets = principal();
    if (process.argv.includes('--libelles')) {
      const libres = [...new Set(Object.values(objets).filter(o => o.src === 'nookdex' && !o.sansNom && o.fr).map(o => o.fr))];
      console.log(libres.join(' | '));
    }
  } catch (e) { console.error(e.message); process.exit(1); }
}
module.exports = { NOTE, objetCarte };
