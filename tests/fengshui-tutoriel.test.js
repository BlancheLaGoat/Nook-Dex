// Tutoriel du feng shui (src/renderer/lib/fengshui/tutoriel.js) : page « Comment ça marche ? » (une section par jeu)
// et bulles du premier lancement du simulateur.
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const charger = () => import(pathToFileURL(path.join(__dirname, '..', 'src', 'renderer', 'lib', 'fengshui', 'tutoriel.js')).href);
const JEUX = ['gc', 'ww', 'cf', 'nl', 'nh'];

test('une section par jeu : principe, schéma, pièges, 3 astuces', async () => {
  const { SECTIONS } = await charger();
  assert.deepStrictEqual(Object.keys(SECTIONS).sort(), [...JEUX].sort());
  for (const j of JEUX) {
    const s = SECTIONS[j];
    assert.ok(s.titre && s.principe.length >= 1, j);
    assert.ok(s.schema && s.schema.largeur >= 4 && s.schema.profondeur >= 4, j);
    assert.ok(s.pieges.length >= 2, j);
    assert.equal(s.astuces.length, 3, j);
    for (const t of [...s.principe, ...s.pieges.map(p => p.texte), ...s.astuces]) assert.match(t, /[.!?»)]$/, `${j} : ${t}`);
  }
});

test('les points à vérifier sont signalés dans le tutoriel', async () => {
  const { SECTIONS } = await charger();
  // GameCube : zone orange et points par case ; WW et NL : objets bicolores ; NH : 1 500 pts (source secondaire).
  // GameCube : règles vérifiées dans le code du jeu (ac-decomp) : plus rien « à vérifier » dans les pièges.
  assert.ok(!SECTIONS.gc.pieges.some(p => p.aVerifier));
  assert.ok(SECTIONS.gc.principe.some(t => /ac-decomp/.test(t)));
  assert.ok(SECTIONS.gc.principe.some(t => /étage/.test(t) && /sous-sol/.test(t)));
  // GameCube : formules d'effets du jeu et prédictions de Katrina.
  assert.ok(SECTIONS.gc.effets.some(e => /Katrina/.test(e.texte)));
  assert.ok(SECTIONS.gc.effets.some(e => /O \+ 5 %/.test(e.texte)));
  // Wild World : règle bicolore et pièces vérifiées dans le code (acww-decomp) ; total sur un octet signalé.
  assert.ok(!SECTIONS.ww.pieges.some(p => p.aVerifier && /bicolore/i.test(p.texte)));
  assert.ok(SECTIONS.ww.principe.some(t => /acww-decomp/.test(t)));
  assert.ok(SECTIONS.ww.pieges.some(p => /255/.test(p.texte)));
  assert.ok(SECTIONS.nl.pieges.some(p => p.aVerifier && /bicolore/i.test(p.texte)));
  assert.ok(SECTIONS.nh.principe.some(t => /gamerjournalist/i.test(t)));
  // Pas de chance dans New Horizons, objets muraux pas au mur sud.
  assert.ok(SECTIONS.nh.pieges.some(p => /chance/i.test(p.texte)));
  assert.ok(SECTIONS.nh.pieges.some(p => /sud/i.test(p.texte) && /mura/i.test(p.texte)));
});

test('crédits : Nookipedia, wiki Fandom FR (CC BY-SA) et gamerjournalist.com (source secondaire)', async () => {
  const { CREDITS } = await charger();
  const texte = CREDITS.map(c => `${c.nom} ${c.licence || ''} ${c.url}`).join(' | ');
  assert.match(texte, /Nookipedia.*CC BY-SA/);
  assert.match(texte, /Fandom.*CC BY-SA/);
  assert.match(texte, /gamerjournalist\.com.*secondaire/i);
  for (const c of CREDITS) assert.match(c.url, /^https:\/\//);
});

test('bulles du premier lancement : 3 ou 4, chacune avec sa cible dans l’écran', async () => {
  const { BULLES } = await charger();
  assert.ok(BULLES.length >= 3 && BULLES.length <= 4);
  for (const b of BULLES) { assert.ok(b.titre && b.texte); assert.match(b.cible, /^\.fs-/); }
});

test('bulles : vues une fois, puis seulement à la demande', async () => {
  const { bullesDejaVues, marquerBullesVues, CLE_BULLES } = await charger();
  const stockage = new Map();
  const ls = { getItem: k => (stockage.has(k) ? stockage.get(k) : null), setItem: (k, v) => stockage.set(k, String(v)) };
  assert.equal(bullesDejaVues(ls), false);
  marquerBullesVues(ls);
  assert.equal(bullesDejaVues(ls), true);
  assert.ok(stockage.has(CLE_BULLES));
  // Sans stockage (navigateur bridé), on ne plante pas.
  assert.equal(bullesDejaVues(null), false);
});

test('Wild World : les effets du tutoriel reprennent les formules du jeu (jaune, rouge, vert)', async () => {
  const { SECTIONS } = await charger();
  const e = SECTIONS.ww.effets;
  assert.deepStrictEqual([...new Set(e.map(x => x.couleur))].sort(), ['green', 'red', 'yellow']);
  const texte = e.map(x => x.texte).join(' ');
  for (const motif of [/3 × J/, /4 × J/, /960 \/ 4096/, /J \/ 25/, /\(R \+ V\) \/ 10/, /\(J \+ R \+ V\) \/ 10/]) assert.match(texte, motif);
});
