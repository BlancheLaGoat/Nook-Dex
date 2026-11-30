// « Outils en or » : données et calculs (src/renderer/lib/outils-or.js).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const charger = () => import(pathToFileURL(path.join(RACINE, 'src', 'renderer', 'lib', 'outils-or.js')).href);
const JEUX = require(path.join(RACINE, 'data', 'jeux.json'));

test('chaque jeu a une fiche pour chacun des 6 outils', async () => {
  const { OUTILS, PAR_JEU, outilsDuJeu } = await charger();
  const ids = (JEUX.jeux || JEUX).map(j => j.id);
  assert.deepStrictEqual(Object.keys(PAR_JEU).sort(), [...ids].sort());
  for (const jeu of ids) {
    const liste = outilsDuJeu(jeu);
    assert.equal(liste.length, OUTILS.length, jeu);
    for (const o of liste) {
      if (o.absent) continue;
      assert.ok(o.comment && o.comment.endsWith('.'), `${jeu} ${o.id} : comment`);
      assert.ok(o.plus === null || o.plus.endsWith('.'), `${jeu} ${o.id} : plus`);
    }
  }
});

test('pelle en or : enterrer une pelle et la déterrer le lendemain (WW et CF)', async () => {
  const { PAR_JEU } = await charger();
  for (const jeu of ['ww', 'cf']) assert.match(PAR_JEU[jeu].pelle.comment, /Enterre une pelle.*1 journée.*déterre/);
});

test("New Horizons : chaque outil se fabrique avec une pépite d'or", async () => {
  const { outilsDuJeu } = await charger();
  for (const o of outilsDuJeu('nh')) assert.match(o.plus, /1 pépite d'or/, o.id);
});

test("GameCube : ni lance-pierre ni arrosoir en or, rangés à la fin", async () => {
  const { outilsDuJeu } = await charger();
  const liste = outilsDuJeu('gc');
  assert.deepStrictEqual(liste.slice(-2).map(o => o.id), ['lance-pierre', 'arrosoir']);
  assert.ok(liste.slice(-2).every(o => o.absent));
  assert.ok(liste.slice(0, -2).every(o => !o.absent));
});

test("Wild World : la hache en or vient de la chaîne d'échanges, finie chez Pascal", async () => {
  const { PAR_JEU } = await charger();
  const { etapes } = PAR_JEU.ww.hache;
  assert.equal(etapes.length, 5);
  assert.match(etapes[0], /Porcella/);
  assert.match(etapes.at(-1), /Pascal.*dorée/);
});

test('compter : seuls les outils qui existent dans le jeu, coches du profil', async () => {
  const { compterObtenus } = await charger();
  const profil = { elements: { 'outils-or:pelle': { obtenu: true }, 'outils-or:arrosoir': { obtenu: true } } };
  assert.deepStrictEqual(compterObtenus(profil, 'gc'), { obtenus: 1, total: 4 });
  assert.deepStrictEqual(compterObtenus(profil, 'nh'), { obtenus: 2, total: 6 });
  assert.deepStrictEqual(compterObtenus(null, 'ww'), { obtenus: 0, total: 6 });
});
