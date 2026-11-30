// Données du simulateur de feng shui : data/<jeu>/fengshui.json (fabriqués par scripts/fengshui.js).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const lire = f => JSON.parse(fs.readFileSync(path.join(RACINE, 'data', f), 'utf8'));
const JEUX = ['gc', 'ww', 'cf', 'nl', 'nh'];
const COULEURS = ['yellow', 'red', 'green', 'orange', 'special', 'white', 'black', 'gray', 'brown', 'beige', 'blue', 'aqua', 'pink', 'purple', 'colorful', 'neutral'];

test('chaque jeu a son fichier, avec sa source', () => {
  for (const j of JEUX) {
    const d = lire(`${j}/fengshui.json`);
    assert.ok(d.sources.length && d.sources[0].url, j);
    assert.ok(Object.keys(d.objets).length > 100, j);
  }
});

test('fiches : couleurs connues (1 ou 2), taille « LxP », drapeaux à 1', () => {
  for (const j of JEUX) {
    for (const [cle, f] of Object.entries(lire(`${j}/fengshui.json`).objets)) {
      assert.match(cle, /^[a-z-]+:[a-z0-9-]+$/, `${j} ${cle}`);
      for (const c of [f.c, ...(f.cs || [])].filter(Boolean)) {
        assert.ok(c.length >= 1 && c.length <= 2, `${j} ${cle}`);
        for (const x of c) assert.ok(COULEURS.includes(x), `${j} ${cle} : ${x}`);
      }
      if (f.t) assert.match(f.t, /^\d+(\.\d+)?x\d+(\.\d+)?$/, `${j} ${cle}`);
      for (const k of ['table', 'surTable', 'mural', 'plafond', 'face']) if (k in f) assert.equal(f[k], 1, `${j} ${cle} ${k}`);
      if (f.cs) assert.ok(!f.c && f.cs.length > 1, `${j} ${cle} : variantes`);
    }
  }
});

test('GameCube : seules les couleurs feng shui du jeu (jaune, rouge, vert, orange, spécial)', () => {
  const d = lire('gc/fengshui.json');
  const vues = new Set(Object.values(d.objets).flatMap(f => f.c || []));
  for (const c of vues) assert.ok(['yellow', 'red', 'green', 'orange', 'special'].includes(c), c);
  assert.ok(vues.has('orange') && vues.has('special'));
});

test('tous les meubles de WW, CF et NH sont reliés au tableur', () => {
  for (const j of ['ww', 'cf', 'nh']) {
    const d = lire(`${j}/fengshui.json`);
    for (const m of lire(`${j}/meubles.json`)) assert.ok(d.objets[`meubles:${m.id}`], `${j} ${m.id}`);
  }
});

test('exemples tirés des sources', () => {
  // Nookipedia (City Folk) : la commode dorée est « Yellow Yellow », la table nénuphar « Green Green ».
  const cf = lire('cf/fengshui.json').objets;
  const cle = nom => Object.keys(cf).find(k => k === `meubles:${nom}`);
  assert.deepStrictEqual(cf[cle('golden-dresser')].c, ['yellow', 'yellow']);
  assert.deepStrictEqual(cf[cle('lily-pad-table')].c, ['green', 'green']);
  assert.equal(cf[cle('lily-pad-table')].table, 1);
  // New Horizons : un objet mural est marqué comme tel.
  const nh = lire('nh/fengshui.json').objets;
  assert.ok(Object.values(nh).some(f => f.mural));
});

test('GameCube : couleurs de la table du jeu, sans se tromper d’entrée quand un nom a aussi une version « dummy »', () => {
  const d = lire('gc/fengshui.json').objets;
  // « spring medal » : 0x3058 (dummy, sans couleur) et 0x32A8 (la vraie, porte-bonheur).
  assert.deepStrictEqual(d['meubles:spring-medal'].c, ['special']);
  assert.deepStrictEqual(d['meubles:autumn-medal'].c, ['special']);
  // 157 objets colorés aussi dans le tableur + 9 objets que seul le jeu colore = 166.
  assert.equal(Object.values(d).filter(f => f.c).length, 166);
  for (const cle of ['meubles:lily-pad-table', 'meubles:hawthorn-bonsai', 'meubles:mario-bros', 'meubles:super-mario-bros', 'meubles:legend-of-zelda',
    'outils:red-balloon', 'outils:yellow-balloon', 'outils:green-balloon', 'outils:bunny-o-balloon']) assert.ok(d[cle] && d[cle].c, cle);
});
