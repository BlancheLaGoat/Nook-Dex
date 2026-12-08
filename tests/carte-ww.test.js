// Tests automatiques des données de la carte de la ville de Wild World (data/ww/carte.json, scripts/carte-ww.js).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const carte = JSON.parse(fs.readFileSync(path.join(RACINE, 'data', 'ww', 'carte.json'), 'utf8'));
const regles = JSON.parse(fs.readFileSync(path.join(RACINE, 'data', 'arrosoir', 'regles.json'), 'utf8'));
const dansPlages = (plages, v) => plages.some(([a, b]) => v >= a && v <= b);
const LEAFLET = path.join(RACINE, 'leaflet', 'js', 'perfect.js');

test('types d’acres : les 131 du jeu ; terrain 16×16 pour tous sauf les bordures', () => {
  const acres = Object.values(carte.acres);
  assert.strictEqual(acres.length, 131);
  for (const a of acres) {
    assert.ok(a.fr, a.en);
    if (a.terrain) {
      assert.strictEqual(a.terrain.length, 16, a.en);
      for (const l of a.terrain) assert.strictEqual(l.length, 16, a.en);
      assert.ok(!a.terrain.join('').match(/[Hh]/), `${a.en} : les maisons viennent de la sauvegarde`);
      for (const c of a.terrain.join('')) assert.ok(carte.legende_terrain[c], `${a.en} : case « ${c} » sans légende`);
    } else assert.ok(['falaise', 'mer', 'vide'].includes(a.bordure), a.en);
  }
  // Les acres sans terrain sont toutes des bordures (falaises, coins, océan) : jamais une acre de la ville.
  assert.strictEqual(acres.filter(a => !a.terrain).length, 12);
});

test('objets : chacun a une catégorie et un libellé français (vide seulement pour « vide » et « occupé »)', () => {
  const cats = new Set(['vide', 'occupe', 'fleur', 'mauvaise-herbe', 'plante', 'arbre', 'arbre-fruitier', 'cocotier', 'souche',
    'rocher', 'batiment', 'motif', 'navet', 'dechet', 'fossile', 'coquillage', 'fruit', 'objet']);
  for (const [code, o] of Object.entries(carte.objets)) {
    assert.ok(cats.has(o.cat), `${code} ${o.en} : catégorie ${o.cat}`);
    assert.ok(['jeu', 'dex', 'nookdex'].includes(o.src), `${code} ${o.en}`);
    if (o.cat !== 'vide' && o.cat !== 'occupe') assert.ok(o.fr, `${code} ${o.en} : pas de libellé`);
  }
});

test('exemples : noms du jeu, libellés Nook Dex validés, fleurs avec espèce, couleur et état', () => {
  const o = code => carte.objets[code];
  assert.deepStrictEqual([o(0x00).fr, o(0x00).espece, o(0x00).couleur, o(0x00).src], ['Tulipe rouge', 'tulipe', 'rouge', 'jeu']);
  assert.deepStrictEqual([o(0x93).fr, o(0x93).etat], ['Pensée mauve (arrosée)', 'arrosee']);
  assert.strictEqual(o(0x0E).fr, 'Cosmos jaune');           // « Sun Cosmos » dans la table du jeu
  assert.strictEqual(o(0x1C).espece, 'rose-doree');
  assert.strictEqual(o(0x25).fr, 'Arbre (pousse)');
  assert.strictEqual(o(0x33).fr, 'Pêcher (avec fruits)');
  assert.strictEqual(o(0x57).fr, 'Arbre à argent (pousse)');
  assert.strictEqual(o(0xCC).fr, 'Cocotier (avec noix)');
  assert.strictEqual(o(0x21).fr, 'Mauvaise herbe');
  assert.strictEqual(o(0xE8).fr, 'Rocher à clochettes');
  assert.strictEqual(o(0x1320).fr, 'Boîte vide');
  assert.strictEqual(o(0x1549).fr, 'Fossile');
  assert.strictEqual(o(0x5000).fr, 'Mairie');
  assert.strictEqual(o(0x501A).fr, 'Villa');
  assert.strictEqual(o(0x5021).fr, 'Voiture de Carla');
  assert.deepStrictEqual([o(0x5003).cat, o(0x5003).maison_villageois], ['batiment', 3]);
  assert.deepStrictEqual([o(0xA8).cat, o(0xA8).motif, o(0xA8).joueur], ['motif', 2, 1]);
  assert.strictEqual(o(0x149B).fr, '1 000 clochettes');
});

test('note des acres : les mêmes valeurs que regles.json (outil arrosoir)', () => {
  const s = regles.score;
  assert.deepStrictEqual([s.depart, s.arbres.min, s.arbres.max, s.arbres.par_ecart], [100, 12, 15, -2]);
  assert.deepStrictEqual([s.mauvaises_herbes.tolere, s.objets_au_sol.tolere, s.fleurs.tolere], [2, 2, 2]);
  assert.deepStrictEqual([s.dechets.par_unite, s.rafflesia.par_unite], [-10, -50]);
  assert.ok(dansPlages(carte.note.arbres, 0x29) && !dansPlages(carte.note.arbres, 0x25) && !dansPlages(carte.note.arbres, 0x5C));
  assert.ok(dansPlages(carte.note.mauvaises_herbes, 0x21) && !dansPlages(carte.note.mauvaises_herbes, 0x1D));
  assert.ok(dansPlages(carte.note.fleurs, 0x1D) && !dansPlages(carte.note.fleurs, 0x1B) && !dansPlages(carte.note.fleurs, 0x6E));
});

// Le dossier leaflet/ (save editor, licence MIT) n'est pas dans le dépôt : test sauté s'il manque.
test('note des acres : même classement que Leaflet (js/perfect.js) pour chaque numéro', { skip: !fs.existsSync(LEAFLET) && 'dossier leaflet/ absent' }, () => {
  const t = fs.readFileSync(LEAFLET, 'utf8');
  const fn = nom => new Function(`return ${new RegExp(`const ${nom} = (v => [^;]+);`).exec(t)[1]}`)();
  const [estArbre, estHerbe, estFleur] = ['isTree', 'isWeed', 'isFlower'].map(fn);
  for (let v = 0; v <= 0xFFFF; v++) {
    assert.strictEqual(dansPlages(carte.note.arbres, v), estArbre(v), `arbre 0x${v.toString(16)}`);
    assert.strictEqual(dansPlages(carte.note.mauvaises_herbes, v), estHerbe(v), `herbe 0x${v.toString(16)}`);
    assert.strictEqual(dansPlages(carte.note.fleurs, v), estFleur(v), `fleur 0x${v.toString(16)}`);
  }
});
