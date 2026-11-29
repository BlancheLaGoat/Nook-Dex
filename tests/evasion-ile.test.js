// « Évasion de l'île déserte » (New Leaf, Welcome amiibo) : liste des 30 îles (data/nl/evasion-ile.json),
// images des cartes (src/renderer/images/evasion-ile/) et calculs (src/renderer/lib/evasion-ile.js).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const lire = f => JSON.parse(fs.readFileSync(path.join(RACINE, f), 'utf8'));
const charger = () => import(pathToFileURL(path.join(RACINE, 'src', 'renderer', 'lib', 'evasion-ile.js')).href);
const DIFFS = ['beginner', 'intermediate', 'advanced'];

test('evasion-ile.json : 30 îles, 10 par difficulté, numérotées de 1 à 10', () => {
  const d = lire('data/nl/evasion-ile.json');
  assert.deepStrictEqual(d.difficultes.map(x => x.id), DIFFS);
  assert.deepStrictEqual(d.difficultes.map(x => x.nom), ['Débutant', 'Intermédiaire', 'Avancé']);
  assert.equal(d.iles.length, 30);
  for (const diff of DIFFS) {
    const iles = d.iles.filter(i => i.difficulte === diff);
    assert.deepStrictEqual(iles.map(i => i.numero), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], diff);
    for (const i of iles) assert.equal(i.id, `${diff}_${String(i.numero).padStart(2, '0')}`);
  }
});

test("evasion-ile.json : chaque île a son image, gardée telle quelle (PNG)", () => {
  const d = lire('data/nl/evasion-ile.json');
  for (const i of d.iles) {
    assert.equal(i.image, `images/evasion-ile/${i.id}.png`);
    const octets = fs.readFileSync(path.join(RACINE, 'src', 'renderer', i.image));
    assert.ok(octets.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])), `${i.id} : PNG`);
  }
  const fichiers = fs.readdirSync(path.join(RACINE, 'src', 'renderer', 'images', 'evasion-ile')).filter(f => f.endsWith('.png'));
  assert.equal(fichiers.length, 30, 'pas d\'image en trop');
});

test('evasion-ile.json : crédit de Coldeggman et légende en français', () => {
  const d = lire('data/nl/evasion-ile.json');
  assert.equal(d.credit, 'Cartes recréées par Coldeggman, d\'après le Welcome amiibo Complete Guidebook — utilisées avec son autorisation');
  assert.deepStrictEqual(d.legende.map(l => l.texte), [
    'départ', 'objet toujours présent', 'contient de la pierre', 'uniquement de mauvaises surprises',
    'serpent', 'créatures dangereuses', 'mauvaise surprise', 'points de pêche',
  ]);
  for (const l of d.legende) assert.ok(l.symbole && typeof l.symbole === 'string');
});

test('regrouper : les îles par difficulté, dans l\'ordre Débutant, Intermédiaire, Avancé', async () => {
  const { regrouper } = await charger();
  const d = lire('data/nl/evasion-ile.json');
  const melange = [...d.iles].reverse();
  const g = regrouper({ ...d, iles: melange });
  assert.deepStrictEqual(g.map(x => x.nom), ['Débutant', 'Intermédiaire', 'Avancé']);
  assert.deepStrictEqual(g[0].iles.map(i => i.numero), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(g.every(x => x.iles.length === 10));
});

test('îles terminées : lues dans les coches du profil (catégorie « evasion-ile »)', async () => {
  const { CATEGORIE, estTerminee, compterTerminees } = await charger();
  assert.equal(CATEGORIE, 'evasion-ile');
  const profil = { elements: { 'evasion-ile:beginner_01': { obtenu: true, le: '2026-11-29' }, 'evasion-ile:advanced_10': { obtenu: true }, 'poissons:bar': { obtenu: true } } };
  const iles = lire('data/nl/evasion-ile.json').iles;
  assert.equal(estTerminee(profil, 'beginner_01'), true);
  assert.equal(estTerminee(profil, 'beginner_02'), false);
  assert.equal(estTerminee(null, 'beginner_01'), false);
  assert.equal(compterTerminees(profil, iles), 2);
  assert.equal(compterTerminees(profil, iles.filter(i => i.difficulte === 'beginner')), 1);
  assert.equal(compterTerminees({ elements: {} }, iles), 0);
});

test('zoom : borné entre 1 et 6', async () => {
  const { borneZoom } = await charger();
  assert.equal(borneZoom(0.2), 1);
  assert.equal(borneZoom(2.5), 2.5);
  assert.equal(borneZoom(40), 6);
});
