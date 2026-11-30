// Fabrique data/<jeu>/fengshui.json : pour chaque objet posable, ses couleurs, sa taille et sa façon de se poser
// (dessus de table, posable sur une table, mural, « a une face »). Ce sont les données du simulateur de feng shui.
// Lit, sans les modifier, les tableurs de la communauté déjà en cache dans sources/ (voir scripts/gc.js, ww.js…) :
//  - GameCube : la couleur feng shui et la « face » de chaque meuble viennent de la table du jeu
//    (sources/gc/m_huusui_room_ovl_data.inc, copiée de la décompilation ac-decomp d'ACreTeam, licence CC0,
//    commit 986dce2 du 2026-11-07 : src/game/m_huusui_room_ovl_data.inc, 1 266 meubles dans l'ordre des index du jeu).
//    L'index est relié au numéro d'objet comme mRmTp_FtrItemNo2FtrIdx (0x1000 + index × 4, puis 0x3000 + (index − 0x400) × 4),
//    puis au nom anglais par la colonne « ID (AC) » du tableur. Taille et tables : tableur (onglets « Furniture (AC) », « Items »).
//  - Wild World, City Folk, New Leaf, New Horizons : colonnes « Color 1 » et « Color 2 » (couleurs de l'objet ;
//    seules jaune, rouge et vert servent au feng shui, les autres sont gardées pour l'affichage).
// Les objets sont reliés à nos données par leur nom anglais (nom.en), comme le font les autres scripts.
// Lancer avec : npm run donnees:fengshui
const fs = require('fs');
const path = require('path');
const { DOSSIER_SOURCES, DOSSIER_DATA } = require('./lib/outils');
const { lireClasseurAvecCache } = require('./lib/xlsx');

// Catégories d'objets qu'on peut poser dans une maison (les autres n'ont rien à faire dans le simulateur).
const CATEGORIES = ['meubles', 'tapis', 'gyroides', 'fossiles', 'art', 'outils', 'vetements', 'kk', 'photos', 'posters', 'poissons'];

// GameCube : table du jeu (couleur feng shui, face) par nom anglais, d'après la colonne « ID (AC) » de l'onglet « Items ».
const TYPES_GC = { NONE: null, YELLOW: 'yellow', RED: 'red', ORANGE: 'orange', GREEN: 'green', LUCKY: 'special' };
function tableGameCube(classeur) {
  const texte = fs.readFileSync(path.join(DOSSIER_SOURCES, 'gc', 'm_huusui_room_ovl_data.inc'), 'utf8');
  const table = [...texte.matchAll(/\{\s*mHsRm_HUUSUI_(\w+)\s*,\s*(TRUE|FALSE)\s*\}/g)].map(m => ({ c: TYPES_GC[m[1]], face: m[2] === 'TRUE' }));
  if (table.length !== 1266) throw new Error(`Table feng shui du jeu : ${table.length} meubles au lieu de 1266`);
  const numero = i => (i < 0x400 ? 0x1000 + i * 4 : 0x3000 + (i - 0x400) * 4).toString(16).toUpperCase().padStart(4, '0');
  const parId = new Map((classeur.Items || []).filter(l => l['ID (AC)']).map(l => [String(l['ID (AC)']).toUpperCase(), l]));
  const parNom = new Map();
  table.forEach((e, i) => {
    const l = parId.get(numero(i));
    const nom = l && String(l['Name (English)'] || '').trim().toLowerCase();
    // Un même nom anglais peut avoir une entrée « dummy » (objet de la version japonaise, inutilisé) avant la vraie
    // (ex. « spring medal » : 0x3058 dummy sans couleur, 0x32A8 porte-bonheur) : on garde la vraie.
    const dummy = /\bdummy\b/i.test(String(l && l.Name || ''));
    if (nom && (!parNom.has(nom) || (parNom.get(nom).dummy && !dummy))) parNom.set(nom, { ...e, dummy });
  });
  return parNom;
}

const JEUX = {
  gc: { fichier: path.join('gc', 'gc.xlsx'), onglets: ['Furniture (AC)', 'Items'], nom: 'Name (English)', fengShui: 'Feng Shui (AC)',
    taille: 'Size (AC)', table: 'Surface (AC)', surTable: 'Placeable on Surfaces',
    source: { nom: 'Décompilation ac-decomp (ACreTeam, CC0) : table feng shui du jeu ; tailles : Data Spreadsheet for Animal Crossing (GCN)', url: 'https://github.com/ACreTeam/ac-decomp' } },
  ww: { fichier: path.join('ww', 'ww.xlsx'), onglets: ['Furniture', 'Gyroids', 'Fossils', 'Tools', 'Other items'], nom: 'Name',
    taille: 'Size', table: 'Surface', surTable: 'Placeable on Surfaces', face: 'Facing Wall HRA Deduction',
    source: { nom: 'Data Spreadsheet for Animal Crossing: Wild World', url: 'https://nookipedia.com/wiki/Community:ACWW_Spreadsheet' } },
  cf: { fichier: path.join('cf', 'cf.xlsx'), onglets: ['Furniture', 'Clothes', 'Headgear', 'Gyroids', 'Fossils', 'Paintings', 'Other Items'], nom: 'Name',
    taille: 'Size', table: 'Surface', surTable: 'Placeable on Surfaces', face: 'Facing Wall HRA Deduction',
    source: { nom: 'Data Spreadsheet for Animal Crossing: City Folk', url: 'https://docs.google.com/spreadsheets/d/1gnVVn8JeP4KHAvjxoBC8I8TK4mBcrbzwdpFzTaw20s8' } },
  nl: { fichier: path.join('nl', 'donnees.xlsx'),
    onglets: ['Furniture', 'Tops', 'Bottoms', 'Dresses', 'Headgear', 'Accessories', 'SocksShoes', 'Umbrellas', 'Gyroids', 'Fossils', 'Artwork', 'Equipment', 'Other Items', 'Wet Suits', 'HHD'],
    nom: 'Name', taille: 'Size', table: 'Surface', surTable: 'Placeable on Surfaces', mural: 'Wall-Mounted', ongletVariantes: 'Furniture (Variants)',
    source: { nom: 'Data Spreadsheet for Animal Crossing: New Leaf', url: 'https://nookipedia.com/wiki/Community:ACNL_Spreadsheet' } },
  nh: { fichier: path.join('sheet', 'acnh.xlsx'),
    onglets: ['Housewares', 'Miscellaneous', 'Wall-mounted', 'Ceiling Decor', 'Interior Structures', 'Rugs', 'Photos', 'Posters', 'Music',
      'Gyroids', 'Fossils', 'Artwork', 'ToolsGoods', 'Tops', 'Bottoms', 'Dress-Up', 'Headwear', 'Accessories', 'Socks', 'Shoes', 'Bags', 'Umbrellas', 'Clothing Other', 'Other'],
    nom: 'Name', taille: 'Size', table: 'Surface', ongletMural: 'Wall-mounted', ongletPlafond: 'Ceiling Decor', variantes: true,
    source: { nom: 'Data Spreadsheet for Animal Crossing New Horizons', url: 'https://tinyurl.com/acnh-sheet' } },
};

// Couleurs gardées : identifiants anglais en minuscules, comme lib/libelles.js. « - », « None » : pas de couleur.
const COULEURS = ['yellow', 'red', 'green', 'orange', 'special', 'white', 'black', 'gray', 'brown', 'beige', 'blue', 'aqua', 'pink', 'purple', 'colorful', 'neutral'];
function couleur(v) {
  const c = String(v ?? '').trim().toLowerCase().replace('grey', 'gray');
  return COULEURS.includes(c) ? c : null;
}
const oui = v => /^(yes|true|oui)$/i.test(String(v ?? '').trim());
// « 2x1 », « 2x0.5 » : largeur × profondeur, en cases. « - » ou vide : pas de taille (objet non posable).
function taille(v) {
  const m = /^(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)$/i.exec(String(v ?? '').trim());
  return m ? `${Number(m[1])}x${Number(m[2])}` : null;
}

// Une ligne du tableur → fiche compacte (seuls les champs utiles sont écrits).
function fiche(jeu, cfg, l, onglet) {
  const f = {};
  const c = jeu === 'gc'
    ? [couleur(l[cfg.fengShui])].filter(Boolean)
    : [couleur(l['Color 1']), couleur(l['Color 2'])].filter(Boolean);
  if (c.length) f.c = c;
  const t = cfg.taille && taille(l[cfg.taille]);
  if (t) f.t = t;
  if (cfg.table && oui(l[cfg.table])) f.table = 1;
  if (cfg.surTable && oui(l[cfg.surTable])) f.surTable = 1;
  if ((cfg.mural && oui(l[cfg.mural])) || onglet === cfg.ongletMural) f.mural = 1;
  if (onglet === cfg.ongletPlafond) f.plafond = 1;
  if (cfg.face && oui(l[cfg.face])) f.face = 1;
  return f;
}

const memes = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function traiterJeu(jeu, cfg) {
  const classeur = await lireClasseurAvecCache(path.join(DOSSIER_SOURCES, cfg.fichier));
  // nom anglais → fiche (premier onglet qui le connaît) et couleurs de chaque variante (New Leaf, New Horizons).
  const parNom = new Map();
  const jeuGc = jeu === 'gc' ? tableGameCube(classeur) : null;
  const ajouterVariante = (nom, c) => { const e = parNom.get(nom); if (e && c.length) e.variantes.push(c); };
  for (const onglet of cfg.onglets) {
    for (const l of classeur[onglet] || []) {
      const nom = String(l[cfg.nom] ?? '').trim().toLowerCase();
      if (!nom) continue;
      const f = fiche(jeu, cfg, l, onglet);
      // GameCube : couleur et face d'après le code du jeu (pas d'après le tableur).
      if (jeuGc) {
        delete f.c; delete f.face;
        const e = jeuGc.get(nom);
        if (e && e.c) f.c = [e.c];
        if (e && e.face) f.face = 1;
      }
      const deja = parNom.get(nom);
      if (deja && deja.onglet !== onglet) continue;
      if (!deja) { parNom.set(nom, { onglet, f, variantes: [] }); }
      if (cfg.variantes && (l.Variation || l.Pattern)) ajouterVariante(nom, f.c || []);
    }
  }
  for (const l of classeur[cfg.ongletVariantes] || []) {
    ajouterVariante(String(l.Name ?? '').trim().toLowerCase(), [couleur(l['Color 1']), couleur(l['Color 2'])].filter(Boolean));
  }

  const objets = {};
  const sansCouleur = {};
  const compte = {};
  for (const cat of CATEGORIES) {
    let liste;
    if (cat === 'poissons' && jeu !== 'gc') continue; // modèles de poissons : seulement la GameCube (table du jeu)
    try { liste = require(path.join('..', 'data', jeu, `${cat}.json`)); } catch { continue; }
    compte[cat] = { total: liste.length, reliés: 0, colorés: 0 };
    for (const o of liste) {
      const trouve = parNom.get(String((o.nom && o.nom.en) || '').trim().toLowerCase());
      if (!trouve) { (sansCouleur[cat] = sansCouleur[cat] || []).push(o.id); continue; }
      compte[cat].reliés++;
      const f = { ...trouve.f };
      // Variantes : on garde seulement les paires de couleurs différentes (« cs »), pas leurs noms ; le simulateur
      // demande les couleurs de la variante posée. Si toutes les variantes ont les mêmes couleurs, « c » suffit.
      const paires = [];
      for (const c of trouve.variantes) if (!paires.some(p => memes(p, c))) paires.push(c);
      if (paires.length > 1) { f.cs = paires; delete f.c; } else if (paires.length && !f.c) f.c = paires[0];
      if (f.c || f.cs) compte[cat].colorés++;
      else (sansCouleur[cat] = sansCouleur[cat] || []).push(o.id);
      objets[`${cat}:${o.id}`] = f;
    }
  }
  // Un objet par ligne : le fichier reste lisible et léger (New Horizons a plus de 5 000 objets).
  const entete = {
    _genere: 'Fichier fabriqué par scripts/fengshui.js à partir des tableurs de la communauté : ne pas modifier à la main.',
    sources: [cfg.source],
    couleurs: jeu === 'gc' ? 'feng shui et face : table du jeu (ac-decomp, m_huusui_room_ovl_data.inc)' : 'couleurs de l’objet (« Color 1 », « Color 2 »)',
  };
  const lignes = Object.entries(objets).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  const texte = [
    '{',
    ...Object.entries(entete).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`),
    ' "objets": {',
    lignes.join(',\n'),
    ' },',
    ` "sansCouleur": ${JSON.stringify(sansCouleur)}`,
    '}',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(DOSSIER_DATA, jeu, 'fengshui.json'), texte);
  return compte;
}

(async () => {
  for (const [jeu, cfg] of Object.entries(JEUX)) {
    const compte = await traiterJeu(jeu, cfg);
    console.log(`${jeu} :${jeu === 'gc' ? ' (« avec couleur » = a une couleur feng shui ; les autres n’en ont pas dans le jeu)' : ''}`);
    for (const [cat, c] of Object.entries(compte)) console.log(`  ${cat.padEnd(15)} ${c.total} objets : ${c.colorés} avec couleur, ${c.reliés - c.colorés} sans couleur dans le tableur, ${c.total - c.reliés} introuvables`);
  }
})().catch(e => { console.error(e); process.exit(1); });
