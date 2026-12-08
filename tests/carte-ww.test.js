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

// ---------- Lecture de la carte dans la sauvegarde (lib/sauvegarde-ww.js : carteWW) et note des acres (lib/carte-ww.js) ----------
const { pathToFileURL } = require('url');
const chargerSave = () => import(pathToFileURL(path.join(RACINE, 'src', 'renderer', 'lib', 'sauvegarde-ww.js')).href);
const chargerCarte = () => import(pathToFileURL(path.join(RACINE, 'src', 'renderer', 'lib', 'carte-ww.js')).href);
const TAILLE = 0x15FE0, ACRES = 0xC330, CARTE = 0xC354, ENTERRES = 0xE354, VIDE = 0xFFF1;

// Ville fabriquée : 36 acres, carte vide (0xFFF1 partout), puis remplir(bloc) ; somme de contrôle juste.
function villeCarte(remplir) {
  const s = new Uint8Array(TAILLE);
  s[0x0C + 0x2280] = 1;                                      // un joueur, pour que la ville ne soit pas vide
  for (let i = 0; i < 4096; i++) { s[CARTE + i * 2] = VIDE & 0xFF; s[CARTE + i * 2 + 1] = VIDE >> 8; }
  remplir(s);
  let somme = 0;
  for (let i = 0; i < TAILLE; i += 2) if (i !== 0x15FDC) somme = (somme + (s[i] | (s[i + 1] << 8))) & 0xFFFF;
  const c = (0x10000 - somme) & 0xFFFF;
  s[0x15FDC] = c & 0xFF; s[0x15FDD] = c >> 8;
  const tout = new Uint8Array(0x40000); tout.set(s, 0);
  return tout;
}
const poserCode = (s, acre, x, y, code, enterre = false) => {
  const i = acre * 256 + y * 16 + x;
  s[CARTE + i * 2] = code & 0xFF; s[CARTE + i * 2 + 1] = code >> 8;
  if (enterre) s[ENTERRES + (i >> 3)] |= 1 << (i & 7);
};

test('carteWW : 36 acres, 4 096 cases (acre par acre, 16×16), objets enterrés', async () => {
  const { carteWW } = await chargerSave();
  const octets = villeCarte(s => {
    for (let k = 0; k < 36; k++) s[ACRES + k] = k + 10;
    poserCode(s, 0, 0, 0, 0x29);
    poserCode(s, 5, 3, 7, 0x1549, true);
    poserCode(s, 15, 15, 15, 0x5000);
  });
  const c = carteWW(octets);
  assert.strictEqual(c.acres.length, 36);
  assert.strictEqual(c.acres[7], 17);
  assert.strictEqual(c.objets.length, 4096);
  assert.strictEqual(c.objets[0], 0x29);
  assert.strictEqual(c.objets[5 * 256 + 7 * 16 + 3], 0x1549);
  assert.strictEqual(c.enterres[5 * 256 + 7 * 16 + 3], 1);
  assert.strictEqual(c.enterres[0], 0);
  assert.strictEqual(c.objets[4095], 0x5000);
  assert.strictEqual(c.objets[1], VIDE);
});

test('caseCarte : coordonnées de la ville (0 à 63) → acre, objet, enterré', async () => {
  const { carteWW } = await chargerSave();
  const { caseCarte } = await chargerCarte();
  const c = carteWW(villeCarte(s => poserCode(s, 6, 2, 9, 0x21)));   // acre 6 = ligne B, colonne 3
  assert.deepStrictEqual(caseCarte(c, 16 * 2 + 2, 16 * 1 + 9), { acre: 6, x: 2, y: 9, code: 0x21, enterre: false });
});

test('comptage d’une acre : arbres, fleurs, mauvaises herbes, objets au sol (pas enterrés), déchets, rafflesia', async () => {
  const { carteWW } = await chargerSave();
  const { compterAcres, bilanCarte } = await chargerCarte();
  const regles = JSON.parse(fs.readFileSync(path.join(RACINE, 'data', 'arrosoir', 'regles.json'), 'utf8'));
  const c = carteWW(villeCarte(s => {
    let k = 0;
    const p = (code, enterre) => { poserCode(s, 0, k % 16, k >> 4, code, enterre); k++; };
    for (let i = 0; i < 14; i++) p(0x29);                    // 14 arbres
    p(0x25); p(0x5C);                                         // pousses : pas des arbres pour la note
    for (let i = 0; i < 4; i++) p(0x21 + i);                  // 4 mauvaises herbes
    p(0x1D); p(0x1F);                                         // pissenlit (fleur pour la note), trèfle sec (rien)
    p(0x00); p(0x93); p(0x6E);                                // 2 fleurs (la fanée ne compte pas) → 3 avec le pissenlit
    p(0x1320);                                                // 1 déchet
    p(0x1B);                                                  // rafflesia
    p(0x3000); p(0x3004); p(0x1549); p(0x1568); p(0x1518);   // objets au sol : meuble, meuble, fossile (oui), OVNI et pomme (non)
    p(0x3008, true); p(0x1549, true);                         // enterrés : ne comptent pas
  }));
  const a = compterAcres(c, carte.note)[0];
  assert.deepStrictEqual(a, { arbres: 14, fleurs: 3, mauvaises_herbes: 4, objets_au_sol: 3, dechets: 1, rafflesia: 1 });
  const b = bilanCarte(c, carte.note, regles);
  // 100 − 2 (herbes) − 1 (objets) − 10 (déchet) − 50 (rafflesia) + 1 (fleurs) = 38
  assert.strictEqual(b.acres[0].score.total, 38);
  assert.strictEqual(b.acres[0].rang, 0);
  assert.strictEqual(b.acres.length, 16);
  // Acre vide : 0 arbre → 100 − 24 = 76, rang 1.
  assert.strictEqual(b.acres[1].score.total, 76);
  assert.strictEqual(b.acres[1].rang, 1);
  assert.ok(b.ville && typeof b.ville.rang === 'number');
  // Même résumé que l'outil arrosoir : acres au rang 4, objectif, et les 8 acres les plus faciles à passer au rang 4.
  assert.strictEqual(b.auRang4, 0);
  assert.deepStrictEqual(b.objectif, { rang: 4, acres_rang_4: 8 });
  assert.strictEqual(b.suggestion.length, 8);
  // Acre A1 : 14 arbres, il suffit d'enlever 5 choses (coût 5) ; les acres vides demandent 12 arbres à planter.
  assert.strictEqual(b.acres[0].cout, 5);
  assert.strictEqual(b.acres[1].cout, 12 + 3);
  assert.ok(b.suggestion.includes(0));
});

test('note des acres : même résultat que Leaflet (js/perfect.js) sur des cartes tirées au hasard', { skip: !fs.existsSync(LEAFLET) && 'dossier leaflet/ absent' }, async () => {
  const { carteWW } = await chargerSave();
  const { bilanCarte } = await chargerCarte();
  const regles = JSON.parse(fs.readFileSync(path.join(RACINE, 'data', 'arrosoir', 'regles.json'), 'utf8'));
  const fenetre = {};
  new Function('window', fs.readFileSync(LEAFLET, 'utf8'))(fenetre);
  const codes = Object.keys(carte.objets).map(Number);
  let graine = 12345;
  const hasard = n => { graine = (graine * 1103515245 + 12345) & 0x7FFFFFFF; return graine % n; };
  for (let essai = 0; essai < 20; essai++) {
    const octets = villeCarte(s => {
      for (let i = 0; i < 4096; i++) {
        const r = hasard(10);
        const code = r < 4 ? VIDE : r < 6 ? hasard(0x104) : codes[hasard(codes.length)];
        s[CARTE + i * 2] = code & 0xFF; s[CARTE + i * 2 + 1] = code >> 8;
        if (hasard(8) === 0) s[ENTERRES + (i >> 3)] |= 1 << (i & 7);
      }
    });
    const c = carteWW(octets);
    const bloc = octets.subarray(0, TAILLE);
    const s = { u8: a => bloc[a], u16: a => bloc[a] | (bloc[a + 1] << 8) };
    const b = bilanCarte(c, carte.note, regles);
    for (let a = 0; a < 16; a++) {
      const l = fenetre.WW_PERFECT.acre(s, a);
      assert.strictEqual(b.acres[a].score.total, l.score, `essai ${essai}, acre ${a}`);
    }
  }
});

// Vraie sauvegarde (lue sur place, jamais copiée) : NOOKDEX_SAVE_WW=<chemin du .dsv ou .sav> npm test
const VRAIE = process.env.NOOKDEX_SAVE_WW;
test('vraie sauvegarde : 16 acres de ville connues, avec un terrain ; tous les objets ont un libellé', { skip: !VRAIE && 'NOOKDEX_SAVE_WW non défini' }, async () => {
  const { carteWW } = await chargerSave();
  const c = carteWW(fs.readFileSync(VRAIE));
  const ville = [1, 2, 3, 4].flatMap(l => [1, 2, 3, 4].map(k => c.acres[l * 6 + k]));
  for (const id of ville) assert.ok(carte.acres[id] && carte.acres[id].terrain, `acre ${id} sans terrain`);
  for (const code of new Set(c.objets)) assert.ok(carte.objets[code], `objet 0x${code.toString(16)} inconnu`);
});

// Maisons des villageois : la maison n° n de la carte (0x5000 + n) est celle du villageois de la place n − 1, et sa fiche
// donne la position de la maison (+0x6E8, +0x6E9, décalées de 16). Vérifié sur une vraie ville européenne.
test('carteWW : villageois de chaque maison (numéro d’espèce, place vide = null)', async () => {
  const { carteWW } = await chargerSave();
  const c = carteWW(villeCarte(s => {
    for (let p = 0; p < 8; p++) s[0x8A3C + p * 0x700 + 0x6CB] = 0xFF;
    s[0x8A3C + 2 * 0x700 + 0x6CB] = 113;
    s[0x8A3C + 2 * 0x700 + 0x6E8] = 16 + 11; s[0x8A3C + 2 * 0x700 + 0x6E9] = 16 + 51;
  }));
  assert.strictEqual(c.maisons.length, 8);
  assert.deepStrictEqual(c.maisons[2], { place: 2, id: 113, x: 11, y: 51 });
  assert.strictEqual(c.maisons[0], null);
});

test('vraie sauvegarde : chaque maison 0x5001–0x5008 de la carte est à la position notée dans la fiche du villageois', { skip: !VRAIE && 'NOOKDEX_SAVE_WW non défini' }, async () => {
  const { carteWW } = await chargerSave();
  const { caseCarte } = await chargerCarte();
  const c = carteWW(fs.readFileSync(VRAIE));
  let n = 0;
  for (const m of c.maisons) {
    if (!m) continue;
    assert.strictEqual(caseCarte(c, m.x, m.y).code, 0x5001 + m.place, `place ${m.place}`);
    n++;
  }
  assert.ok(n > 0);
});
