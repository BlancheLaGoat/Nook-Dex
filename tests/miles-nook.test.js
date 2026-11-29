// Succès Miles Nook de New Horizons : données (data/nh/miles-nook.json, fabriqué par scripts/miles-nook.js)
// et calculs de l'écran Succès (src/renderer/lib/miles.js).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const lire = f => JSON.parse(fs.readFileSync(path.join(RACINE, f), 'utf8'));
const charger = () => import(pathToFileURL(path.join(RACINE, 'src', 'renderer', 'lib', 'miles.js')).href);
const D = () => lire('data/nh/miles-nook.json');

// ---------------------------------------------------------------------------
// Données
// ---------------------------------------------------------------------------
test('miles-nook.json : 99 succès, 326 paliers, 2.0 et 3.0 compris, sans les tâches Miles Nook+', () => {
  const d = D();
  assert.equal(d.succes.length, 99);
  assert.equal(d.succes.reduce((s, x) => s + x.paliers.length, 0), 326);
  assert.equal(new Set(d.succes.map(x => x.id)).size, 99, 'identifiants uniques');
  const versions = new Set(d.succes.map(x => x.version));
  for (const v of ['1.0.0', '1.2.0', '1.3.0', '2.0.0', '3.0.0']) assert.ok(versions.has(v), v);
  assert.deepStrictEqual(d.succes.filter(x => x.version === '3.0.0').map(x => x.nomEn).sort(),
    ['DIY Goods Wanted!', 'Decorate a Hotel Room', 'Take Tourists to the Hotel']);
  for (const s of d.succes) {
    assert.ok(s.nomEn && s.categorie && s.pictogramme, `${s.id} : nom, catégorie, pictogramme`);
    assert.ok(d.categories[s.categorie], `${s.id} : catégorie connue`);
    for (const p of s.paliers) {
      assert.ok(Number.isInteger(p.miles) && p.miles > 0, `${s.id} : Miles`);
      assert.ok(Number.isInteger(p.objectif) && p.objectif >= 0, `${s.id} : objectif`);
      assert.ok(Array.isArray(p.titres) && p.titres.every(t => typeof t === 'string'), `${s.id} : titres`);
    }
  }
});

test('miles-nook.json : « Writing a Cookbook? » commence à 10 (notes de la 2.0)', () => {
  const s = D().succes.find(x => x.nomEn === 'Writing a Cookbook?');
  assert.deepStrictEqual(s.paliers.map(p => p.objectif), [10, 30, 50]);
  assert.deepStrictEqual(s.paliers.map(p => p.miles), [500, 1000, 2000]);
});

test('miles-nook.json : noms FR, 4 non officiels, 3 succès de la 3.0 en anglais, titres en anglais', () => {
  const d = D();
  const sansFr = d.succes.filter(x => !x.nomFr).map(x => x.nomEn).sort();
  assert.deepStrictEqual(sansFr, ['DIY Goods Wanted!', 'Decorate a Hotel Room', 'Take Tourists to the Hotel']);
  assert.deepStrictEqual(d.succes.filter(x => x.nomFrNonOfficiel).map(x => x.nomFr).sort(),
    ['Accro à l\'écran', 'Amitié florissante', 'L\'art en partage', 'Profane du Nookphone']);
  const peche = d.succes.find(x => x.nomEn === 'Angling for Perfection!');
  assert.equal(peche.nomFr, 'Pêcheur sachant pêcher');
  assert.deepStrictEqual(peche.paliers[0].titres, ['Accomplished', 'Lad', 'Lass']);
  assert.ok(d.sources.length >= 3 && d.sources.every(s => s.nom && s.licence), 'sources et licences');
});

// ---------------------------------------------------------------------------
// Calculs
// ---------------------------------------------------------------------------
const PECHE = { id: 'CatchFish', paliers: [10, 100, 500, 2000, 5000].map((o, k) => ({ objectif: o, miles: [300, 500, 1000, 2000, 3000][k], titres: [`m${k}`, `n${k}`] })) };
const UNIQUE = { id: 'Shutter', paliers: [{ objectif: 1, miles: 300, titres: ['Photogenic', 'Photographer'] }] };

test('etatSucces : palier atteint, prochain objectif et avance du compteur', async () => {
  const { etatSucces } = await charger();
  assert.deepStrictEqual(
    (({ palier, termine, prochain }) => ({ palier, termine, prochain: prochain && prochain.objectif }))(etatSucces(PECHE, undefined)),
    { palier: 0, termine: false, prochain: 10 });
  const e = etatSucces(PECHE, { palier: 2, valeur: 300 });
  assert.equal(e.palier, 2);
  assert.equal(e.prochain.objectif, 500);
  assert.equal(e.avance, 0.6);
  assert.equal(e.manque, 200);
  assert.equal(etatSucces(PECHE, { palier: 5 }).termine, true);
  assert.equal(etatSucces(PECHE, { palier: 9 }).palier, 5, 'borné au nombre de paliers');
});

test('cocherPalierMiles : cocher un palier, recliquer le palier atteint redescend, garder le compteur', async () => {
  const { cocherPalierMiles } = await charger();
  const date = new Date(2026, 10, 29);
  const a = cocherPalierMiles(undefined, PECHE, 3, date);
  assert.deepStrictEqual(a, { obtenu: true, palier: 3, le: '2026-11-29' });
  assert.equal(cocherPalierMiles(a, PECHE, 3, date).palier, 2);
  assert.equal(cocherPalierMiles({ obtenu: true, palier: 1, le: 'x' }, PECHE, 1, date), null, 'plus rien : on efface');
  assert.deepStrictEqual(cocherPalierMiles({ obtenu: true, palier: 1, valeur: 42, le: 'x' }, PECHE, 1, date), { obtenu: true, palier: 0, valeur: 42, le: 'x' });
});

test('compteurMiles : nombre accepté, vide efface, texte refusé', async () => {
  const { compteurMiles } = await charger();
  assert.deepStrictEqual(compteurMiles(undefined, '312', new Date(2026, 10, 29)), { obtenu: true, palier: 0, valeur: 312, le: '2026-11-29' });
  assert.equal(compteurMiles({ obtenu: true, palier: 0, valeur: 5, le: 'x' }, '', new Date()), null);
  assert.deepStrictEqual(compteurMiles({ obtenu: true, palier: 2, valeur: 5, le: 'x' }, ' ', new Date()), { obtenu: true, palier: 2, le: 'x' });
  const avant = { obtenu: true, palier: 1, le: 'x' };
  assert.equal(compteurMiles(avant, 'abc', new Date()), avant, 'refusé : rien ne change');
});

test('bilanMiles : total des Miles gagnés, titres débloqués, succès terminés', async () => {
  const { bilanMiles, CATEGORIE } = await charger();
  assert.equal(CATEGORIE, 'miles-nook');
  const profil = { elements: { 'miles-nook:CatchFish': { obtenu: true, palier: 2 }, 'miles-nook:Shutter': { obtenu: true, palier: 1 }, 'poissons:bar': { obtenu: true } } };
  const b = bilanMiles([PECHE, UNIQUE], profil);
  assert.equal(b.miles, 300 + 500 + 300);
  assert.deepStrictEqual(b.titres, ['m0', 'n0', 'm1', 'n1', 'Photogenic', 'Photographer']);
  assert.equal(b.termines, 1);
  assert.equal(b.paliers, 3);
  assert.equal(bilanMiles([PECHE], { elements: {} }).miles, 0);
});

test('vraies données : terminer tous les succès donne la somme de tous les Miles', async () => {
  const { bilanMiles } = await charger();
  const d = D();
  const elements = Object.fromEntries(d.succes.map(s => [`miles-nook:${s.id}`, { obtenu: true, palier: s.paliers.length }]));
  const b = bilanMiles(d.succes, { elements });
  assert.equal(b.termines, 99);
  assert.equal(b.miles, d.succes.reduce((t, s) => t + s.paliers.reduce((u, p) => u + p.miles, 0), 0));
});

test('miles-nook.json : une condition en français pour chacun des 99 succès (l\'anglais reste à côté)', () => {
  const d = D();
  for (const s of d.succes) {
    assert.ok(typeof s.conditionFr === 'string' && s.conditionFr.length > 10, `${s.nomEn} : condition en français`);
    assert.ok(/^[A-ZÀÉÈÊÎÔÛ0-9]/.test(s.conditionFr), `${s.nomEn} : commence par une majuscule`);
    assert.ok(!/\b(the|your|specified|number of)\b/i.test(s.conditionFr), `${s.nomEn} : pas d'anglais oublié`);
  }
  assert.match(d.succes.find(x => x.nomEn === 'Angling for Perfection!').conditionFr, /poissons/);
  assert.match(d.succes.find(x => x.nomEn === 'Decorate a Hotel Room').conditionFr, /hôtel/);
});
