// Tests automatiques de la notation des lettres de Wild World (src/renderer/lib/lettres-ww.js)
// et des listes de mots (scripts/amitie-ww.js -> data/ww/amitie.json).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const charger = () => import(pathToFileURL(path.join(RACINE, 'src', 'renderer', 'lib', 'lettres-ww.js')).href);
const donnees = require(path.join(RACINE, 'data', 'ww', 'amitie.json'));
const { lireListe } = require(path.join(RACINE, 'scripts', 'amitie-ww.js'));
const FR = donnees.langues.fr.entrees, EN = donnees.langues.en.entrees;

test('listes : coupe à 3 caractères, casse gardée, espaces nettoyés, entrées mortes repérées', () => {
  const l = lireListe('A (3) : am , abc, abcd\nX (1) : Xmas\n');
  assert.deepEqual(l.entrees, ['am', 'abc', 'Xma']);
  assert.deepEqual(l.mortes, ['Xma']);
  assert.deepEqual(donnees.langues.en.mortes, ['I', 'Xma']);
  assert.deepEqual(donnees.langues.fr.mortes, ['W.C']);
  assert.ok(EN.includes('am') && !EN.includes('am '));
  assert.ok(FR.every(e => [...e].length <= 3));
});

test('FR « Salut mon ami » : bonne, +3 ou +5 avec un cadeau', async () => {
  const { noterLettre } = await charger();
  const r = noterLettre('Salut mon ami', FR);
  assert.equal(r.verdict, 'bonne'); assert.equal(r.gain, 3); assert.equal(r.n, 3);
  assert.equal(noterLettre('Salut mon ami', FR, { cadeau: true }).gain, 5);
});

test('EN « Hello my friend » : bonne', async () => {
  const { noterLettre } = await charger();
  assert.equal(noterLettre('Hello my friend', EN).verdict, 'bonne');
});

test('FR « Salut ami » : 2 mots, mauvaise, −3 ; « Salut » : aucun effet, 0', async () => {
  const { noterLettre } = await charger();
  const r = noterLettre('Salut ami', FR);
  assert.equal(r.n, 2); assert.equal(r.verdict, 'mauvaise'); assert.equal(r.gain, -3);
  const s = noterLettre('Salut', FR);
  assert.equal(s.verdict, 'aucun'); assert.equal(s.gain, 0);
});

test('FR charabia de 5 mots non reconnus : mauvaise', async () => {
  const { noterLettre } = await charger();
  const r = noterLettre('zqx wkp qjv xzk vvq', FR);
  assert.equal(r.n, 5); assert.equal(r.r, 0); assert.equal(r.verdict, 'mauvaise');
});

test('FR même mot reconnu 10 fois : 2 reconnus seulement, 2 < ceil(10/4) = 3 → mauvaise', async () => {
  const { noterLettre } = await charger();
  const r = noterLettre(Array(10).fill('ami').join(' '), FR);
  assert.equal(r.n, 10); assert.equal(r.r, 2); assert.equal(r.seuil, 3); assert.equal(r.verdict, 'mauvaise');
  assert.equal(r.mots.filter(m => m.raison === 'max2').length, 8);
});

test('FR « école » : ne commence pas par a-z, jamais reconnu', async () => {
  const { noterLettre } = await charger();
  const m = noterLettre('école', FR).mots[0];
  assert.equal(m.reconnu, false); assert.equal(m.raison, 'debut');
});

test('la même lettre française notée avec la liste anglaise donne un autre résultat', async () => {
  const { noterLettre } = await charger();
  const texte = 'Salut mon ami, je te donne ce cadeau pour ta maison';
  const fr = noterLettre(texte, FR), en = noterLettre(texte, EN);
  assert.notEqual(fr.r, en.r);
  assert.notDeepEqual(fr.mots.map(m => m.reconnu), en.mots.map(m => m.reconnu));
});

test('EN entrées mortes : « I like you » bonne (2/3), « I I I » mauvaise (−3), « Xmas » jamais reconnu', async () => {
  const { noterLettre } = await charger();
  const a = noterLettre('I like you', EN);
  assert.equal(a.r, 2); assert.equal(a.mots[0].reconnu, false); assert.equal(a.verdict, 'bonne');
  const b = noterLettre('I I I', EN);
  assert.equal(b.r, 0); assert.equal(b.verdict, 'mauvaise'); assert.equal(b.gain, -3);
  assert.equal(noterLettre('Xmas is fun', EN).mots[0].reconnu, false);
});

test('FR « W.C » dans une phrase : non reconnu', async () => {
  const { noterLettre } = await charger();
  const r = noterLettre('Je vais aux W.C demain', FR);
  assert.ok(r.mots.filter(m => /^[wc]$/.test(m.texte)).every(m => !m.reconnu));
});

test('lettre vide, majuscules, limite de 128 caractères', async () => {
  const { noterLettre } = await charger();
  assert.equal(noterLettre('', FR).verdict, 'aucun');
  assert.equal(noterLettre(' ... !!', FR).n, 0);
  assert.equal(noterLettre('SALUT MON AMI', FR).verdict, 'bonne');
  const long = 'ami '.repeat(35); // 140 caractères
  const r = noterLettre(long, FR);
  assert.equal(r.tronque, true); assert.equal(r.n, 32);
  assert.ok(r.mots.every(m => m.fin <= 128));
});

test('calculateur : lettres pour atteindre 80', async () => {
  const { lettresPour80 } = await charger();
  assert.equal(lettresPour80(0, true), 16);
  assert.equal(lettresPour80(0, false), 27);
  assert.equal(lettresPour80(80, true), 0);
  assert.equal(lettresPour80(127, false), 0);
  assert.equal(lettresPour80(-10, true), 18);
});
