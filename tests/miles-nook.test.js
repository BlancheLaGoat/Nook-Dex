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

test('miles-nook.json : noms, objectifs et descriptions du wiki Fandom FR pour les 99 succès (hôtel compris)', () => {
  const d = D();
  assert.deepStrictEqual(d.succes.filter(x => !x.nomFr || !x.objectifFr || !x.descriptionFr).map(x => x.nomEn), []);
  assert.deepStrictEqual(d.succes.filter(x => x.nomFrNonOfficiel), [], 'plus aucun nom marqué non officiel');
  const nom = en => d.succes.find(x => x.nomEn === en).nomFr;
  assert.equal(nom('NookPhone Life'), 'Accro à l\'écran');
  assert.equal(nom("That's One Smart Phone"), 'Profane du NookPhone');
  assert.equal(nom('True Patron of the Arts'), 'L\'art en partage');
  assert.equal(nom('True Friends'), 'Amitié florissante');
  assert.equal(nom('Decorate a Hotel Room'), 'Beauté intérieure');
  assert.equal(nom('Take Tourists to the Hotel'), 'Des touristes étourdis');
  assert.equal(nom('DIY Goods Wanted!'), "Port d'exportations");
  // Descriptions déjà corrigées dans l'export (le wiki les avait inversées) : gardées, sans la note de travail.
  const desc = en => d.succes.find(x => x.nomEn === en).descriptionFr;
  assert.match(desc('Sprout Out Loud'), /^Plante des pousses potagères/);
  assert.match(desc('Go Ahead. Be Shellfish!'), /coquillages/);
  assert.ok(d.succes.every(x => !/ATTENTION/.test(x.descriptionFr)), 'pas de note de travail affichée');
  assert.ok(d.sources.some(s => /Fandom/.test(s.nom) && /CC BY-SA/.test(s.licence)), 'crédit du wiki Fandom');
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

test('miles-nook.json : titres de passeport en français (wiki) quand ils sont connus, anglais sinon', () => {
  const d = D();
  const peche = d.succes.find(x => x.nomEn === 'Angling for Perfection!');
  assert.deepStrictEqual(peche.paliers[0].titresFr, ["Marin d'eau douce", 'reconnu.e']);
  assert.deepStrictEqual(peche.paliers[4].titresFr, ['Grosse prise', 'chevronné.e']);
  let avec = 0;
  for (const s of d.succes) for (const p of s.paliers) {
    if (p.titresFr) { avec++; assert.equal(p.titresFr.length, 2, `${s.nomEn} : début et fin de titre`); }
  }
  assert.ok(avec > 250, `la plupart des paliers ont leur titre français (${avec})`);
  // « ? » sur le wiki : pas de titre français, l'anglais reste (ex. paliers 2 et 3 des recettes de cuisine).
  const cuisine = d.succes.find(x => x.nomEn === 'Writing a Cookbook?');
  assert.deepStrictEqual(cuisine.paliers.map(p => p.titresFr || null), [['Commis.e', 'en apprentissage'], null, null]);
  const tournoi = d.succes.find(x => x.nomEn === 'Fishing Tourney!');
  assert.equal(tournoi.paliers[3].titresFr, undefined, '« (? sur le wiki) » compte comme « ? »');
});

test('bilanMiles : titres affichés en français quand le palier en a, sinon en anglais', async () => {
  const { bilanMiles } = await charger();
  const def = { id: 'X', paliers: [
    { objectif: 1, miles: 300, titres: ['Accomplished', 'Lad', 'Lass'], titresFr: ["Marin d'eau douce", 'reconnu.e'] },
    { objectif: 2, miles: 500, titres: ['Competent', 'Fishing Fan'] }] };
  const b = bilanMiles([def], { elements: { 'miles-nook:X': { obtenu: true, palier: 2 } } });
  assert.deepStrictEqual(b.titresAffiches, [
    { mots: ["Marin d'eau douce", 'reconnu.e'], anglais: 'Accomplished · Lad · Lass', fr: true },
    { mots: ['Competent', 'Fishing Fan'], anglais: 'Competent · Fishing Fan', fr: false }]);
});

test('association wiki → tableur : les 99 lignes, par les paliers et les Miles, écarts listés', () => {
  const { lireFandom, associer } = require(path.join(RACINE, 'scripts', 'lib', 'associer-miles.js'));
  const { rangs } = lireFandom(fs.readFileSync(path.join(RACINE, 'scripts', 'miles-nook-fr.tsv'), 'utf8'));
  const r = associer(rangs, D().succes);
  assert.equal(r.paires.size, 99);
  assert.deepStrictEqual(r.nonAssocies, []);
  assert.deepStrictEqual(r.sansLigne, []);
  const avecEcart = [...new Set(r.ecarts.map(e => e.split(' / ')[0]))].sort();
  assert.deepStrictEqual(avecEcart, ['Fun with Fences', 'Good Things in Store!', 'NookPhone Life', 'Remarkable Remodeler',
    'Set Sail for Adventure', 'Shady Shakedown', 'Sprout Out Loud', "That's One Smart Phone"]);
});

test('association : succès à un seul palier identique départagés par leur place dans la liste', () => {
  const { associer } = require(path.join(RACINE, 'scripts', 'lib', 'associer-miles.js'));
  const un = (n, nom) => ({ ligne: n, nom, paliers: [{ nombre: '1', miles: 300, primaire: null, secondaire: null }] });
  const s = n => ({ numero: n, nomEn: `S${n}`, paliers: [{ objectif: 1, miles: 300 }] });
  const r = associer([un(1, 'A'), un(2, 'B'), un(3, 'C')], [s(1), s(2), s(3)]);
  assert.deepStrictEqual([1, 2, 3].map(n => r.paires.get(n).nom), ['A', 'B', 'C']);
  // Une ligne dont les chiffres ne collent pas avec sa place va au succès qui lui ressemble.
  const r2 = associer([{ ligne: 1, nom: 'X', paliers: [{ nombre: '50', miles: 500 }] }, un(2, 'B')],
    [s(1), { numero: 2, nomEn: 'S2', paliers: [{ objectif: 50, miles: 500 }] }]);
  assert.equal(r2.paires.get(2).nom, 'X');
  assert.deepStrictEqual(r2.nonAssocies.map(x => x.nom), []);
  assert.equal(r2.paires.get(1).nom, 'B');
});
