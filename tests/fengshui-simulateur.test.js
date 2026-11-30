// Simulateur de feng shui : logique pure de l'écran (src/renderer/lib/fengshui/simulateur.js) —
// catalogue, pose des objets (collisions, tables, objets muraux), passage au moteur, remplissage automatique,
// pièces enregistrées dans le profil.
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const charger = () => import(pathToFileURL(path.join(__dirname, '..', 'src', 'renderer', 'lib', 'fengshui', 'simulateur.js')).href);
const moteur = () => import(pathToFileURL(path.join(__dirname, '..', 'src', 'renderer', 'lib', 'fengshui', 'index.js')).href);

const fiche = (cle, plus = {}) => ({ cle, categorie: cle.split(':')[0], id: cle.split(':')[1], nom: cle, t: '1x1', c: ['red', 'red'], ...plus });
const pose = (uid, f, x, y, plus = {}) => ({ uid, cle: f.cle, x, y, rotation: 0, couleurs: f.c, ...plus });

test('catalogue : relie les fiches feng shui aux objets (nom français, image), filtre « utiles »', async () => {
  const { construireCatalogue, estUtile } = await charger();
  const cat = construireCatalogue({ objets: { 'meubles:a': { c: ['red', 'black'], t: '1x1' }, 'meubles:b': { c: ['blue', 'white'], t: '2x1' } } },
    { meubles: [{ id: 'a', nom: { fr: 'Lampe', en: 'Lamp' }, image: 'a.png' }, { id: 'b', nom: { fr: 'Banc', en: 'Bench' } }, { id: 'c', nom: { fr: 'Sans fiche' } }] });
  assert.deepStrictEqual(cat.map(o => o.nom), ['Banc', 'Lampe']);
  assert.equal(cat.find(o => o.id === 'a').image, 'a.png');
  assert.ok(estUtile('ww', cat.find(o => o.id === 'a')));
  assert.ok(!estUtile('ww', cat.find(o => o.id === 'b')));
  // Variantes : utile si au moins une paire de couleurs l'est.
  assert.ok(estUtile('nh', fiche('meubles:v', { c: undefined, cs: [['blue', 'blue'], ['green', 'white']] })));
  // GameCube : orange et spécial comptent aussi.
  assert.ok(estUtile('gc', fiche('meubles:o', { c: ['special'] })));
});

test('tailles de pièce : 4, 6, 8 (fixes) ; New Horizons réglable de 4 à 12', async () => {
  const { taillesPiece, bornerPieceNh } = await charger();
  assert.deepStrictEqual(taillesPiece('nl'), [4, 6, 8]);
  assert.equal(taillesPiece('nh'), null);
  assert.deepStrictEqual(bornerPieceNh({ largeur: 20, profondeur: 1 }), { largeur: 12, profondeur: 4 });
});

test('poser : refuse un objet qui sort de la pièce ou chevauche un autre', async () => {
  const { peutPoser } = await charger();
  const piece = { largeur: 6, profondeur: 6 };
  const lit = fiche('meubles:lit', { t: '2x2' });
  const fiches = { [lit.cle]: lit, 'meubles:x': fiche('meubles:x') };
  const objets = [pose('1', lit, 0, 0)];
  assert.equal(peutPoser(piece, objets, fiches, pose('2', fiches['meubles:x'], 1, 1)).ok, false);
  assert.equal(peutPoser(piece, objets, fiches, pose('2', fiches['meubles:x'], 2, 0)).ok, true);
  assert.match(peutPoser(piece, objets, fiches, pose('2', lit, 5, 5)).raison, /pièce/);
  // L'objet déplacé ne se gêne pas lui-même.
  assert.equal(peutPoser(piece, objets, fiches, { ...objets[0], x: 1 }).ok, true);
});

test('poser sur une table : un objet posable sur table peut aller sur une case de table', async () => {
  const { peutPoser, poserSur } = await charger();
  const piece = { largeur: 6, profondeur: 6 };
  const table = fiche('meubles:table', { t: '2x1', table: 1 });
  const vase = fiche('meubles:vase', { surTable: 1 });
  const chaise = fiche('meubles:chaise');
  const fiches = { [table.cle]: table, [vase.cle]: vase, [chaise.cle]: chaise };
  const objets = [pose('t', table, 0, 0)];
  const v = poserSur(objets, fiches, pose('v', vase, 1, 0));
  assert.equal(v.sur, 't');
  assert.equal(peutPoser(piece, objets, fiches, v).ok, true);
  assert.equal(peutPoser(piece, objets, fiches, poserSur(objets, fiches, pose('c', chaise, 1, 0))).ok, false);
  // Deux objets sur la même case de table : non.
  assert.equal(peutPoser(piece, [...objets, v], fiches, poserSur([...objets, v], fiches, pose('v2', vase, 1, 0))).ok, false);
});

test('objet mural (New Horizons) : accroché au mur le plus proche, ne gêne pas le sol', async () => {
  const { murLePlusProche, peutPoser } = await charger();
  const piece = { largeur: 10, profondeur: 8 };
  assert.equal(murLePlusProche(piece, 0, 4), 'ouest');
  assert.equal(murLePlusProche(piece, 9, 3), 'est');
  assert.equal(murLePlusProche(piece, 4, 7), 'sud');
  assert.equal(murLePlusProche(piece, 5, 0), 'nord');
  const cadre = fiche('meubles:cadre', { mural: 1 });
  const lit = fiche('meubles:lit');
  const fiches = { [cadre.cle]: cadre, [lit.cle]: lit };
  assert.equal(peutPoser(piece, [pose('l', lit, 0, 4)], fiches, pose('c', cadre, 0, 4)).ok, true);
  // Un objet mural doit être contre un mur (pas au milieu de la pièce).
  const milieu = peutPoser(piece, [], fiches, pose('c', cadre, 5, 2));
  assert.equal(milieu.ok, false);
  assert.match(milieu.raison, /contre un mur/);
});

test('remplissage automatique : un objet mural reste contre un mur', async () => {
  const { remplirAuto } = await charger();
  const piece = { largeur: 8, profondeur: 6 };
  const plaque = fiche('meubles:plaque', { mural: 1, c: ['brown', 'red'] });
  const [r] = remplirAuto('nh', piece, [pose('p', plaque, 0, 0)], { [plaque.cle]: plaque });
  assert.ok(r.x === 0 || r.y === 0 || r.x === 7 || r.y === 5);
  assert.equal(r.x, 7); // rouge → mur est
});

test('versMoteur : couleurs de la variante choisie, taille, table, mural, face', async () => {
  const { versMoteur } = await charger();
  const piece = { largeur: 6, profondeur: 6 };
  const fiches = {
    'meubles:a': fiche('meubles:a', { t: '2x1', face: 1 }),
    'meubles:m': fiche('meubles:m', { mural: 1 }),
  };
  const [a, m] = versMoteur(piece, [pose('1', fiches['meubles:a'], 0, 0, { rotation: 90, couleurs: ['green', 'white'] }), pose('2', fiches['meubles:m'], 5, 2)], fiches);
  assert.deepStrictEqual(a, { id: '1', x: 0, y: 0, rotation: 90, taille: '2x1', couleurs: ['green', 'white'], face: true });
  assert.equal(m.mural, true);
  assert.equal(m.mur, 'est');
});

test('remplissage automatique : place les objets pour maximiser le score', async () => {
  const { remplirAuto, versMoteur } = await charger();
  const { calculer } = await moteur();
  const piece = { largeur: 6, profondeur: 6, principale: true };
  const j = fiche('meubles:j', { c: ['yellow', 'yellow'] });
  const r = fiche('meubles:r', { c: ['red', 'black'], t: '2x1' });
  const v = fiche('meubles:v', { c: ['green', 'green'] });
  const fiches = { [j.cle]: j, [r.cle]: r, [v.cle]: v };
  const depart = [pose('1', j, 3, 2), pose('2', r, 2, 1), pose('3', v, 3, 3)];
  const res = remplirAuto('nl', piece, depart, fiches);
  const calc = calculer('nl', piece, versMoteur(piece, res, fiches));
  assert.equal(calc.objets.every(o => o.compte), true);
  assert.equal(calc.hha.points, 900);
  // Un objet sans couleur utile reste dans la pièce, sans chevaucher les autres.
  const b = fiche('meubles:b', { c: ['blue', 'blue'] });
  const res2 = remplirAuto('nl', piece, [...depart, pose('4', b, 0, 0)], { ...fiches, [b.cle]: b });
  assert.equal(res2.length, 4);
});

test('remplissage automatique New Horizons : valide les 3 murs si les couleurs le permettent', async () => {
  const { remplirAuto, versMoteur } = await charger();
  const { calculer } = await moteur();
  const piece = { largeur: 10, profondeur: 10 };
  const fiches = {
    'meubles:j': fiche('meubles:j', { c: ['yellow', 'white'] }),
    'meubles:r': fiche('meubles:r', { c: ['red', 'beige'], t: '2x2' }),
    'meubles:v': fiche('meubles:v', { c: ['green', 'green'], t: '3x1' }),
  };
  const depart = Object.values(fiches).map((f, i) => pose(String(i), f, 4, 4 + i));
  const res = remplirAuto('nh', piece, depart, fiches);
  assert.equal(calculer('nh', piece, versMoteur(piece, res, fiches)).hha.points, 1500);
});

test('pièces enregistrées : une coche du profil par pièce (pas de champ de profil en plus)', async () => {
  const { CATEGORIE, listerPieces, elementDePiece, nouvellePiece } = await charger();
  assert.equal(CATEGORIE, 'fengshui');
  const p = nouvellePiece('nl', 'Salon');
  assert.deepStrictEqual(p.piece, { largeur: 6, profondeur: 6, principale: true });
  const profil = { elements: { [`fengshui:${p.id}`]: elementDePiece(p, '2026-11-30'), 'meubles:x': { obtenu: true } } };
  const liste = listerPieces(profil);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].nom, 'Salon');
  assert.equal(profil.elements[`fengshui:${p.id}`].obtenu, true);
  // Une pièce abîmée est ignorée au lieu de faire planter l'écran.
  assert.equal(listerPieces({ elements: { 'fengshui:z': { obtenu: true, piece: 'nimporte' } } }).length, 0);
  assert.equal(nouvellePiece('nh').piece.largeur, 6);
});

test('New Horizons : pas de mur au sud pour les objets muraux ; le mur sud reste validable par le sol', async () => {
  const { peutPoser, versMoteur } = await charger();
  const { calculer } = await moteur();
  const piece = { largeur: 8, profondeur: 6 };
  const cadre = fiche('meubles:cadre', { mural: 1, c: ['green', 'green'] });
  const plante = fiche('meubles:plante', { c: ['green', 'green'] });
  const fiches = { [cadre.cle]: cadre, [plante.cle]: plante };
  const sud = peutPoser(piece, [], fiches, pose('c', cadre, 4, 5), 'nh');
  assert.equal(sud.ok, false);
  assert.equal(sud.raison, 'Pas de mur au sud dans New Horizons.');
  // Dans un coin du bas, l'objet est contre le mur ouest : accepté, et compté sur le mur ouest (pas le sud).
  assert.equal(peutPoser(piece, [], fiches, pose('c', cadre, 0, 5), 'nh').ok, true);
  assert.equal(versMoteur(piece, [pose('c', cadre, 0, 5)], fiches, 'nh')[0].mur, 'ouest');
  // Le mur sud se valide avec un objet au sol.
  const r = calculer('nh', piece, versMoteur(piece, [pose('p', plante, 3, 5)], fiches, 'nh'));
  assert.equal(r.murs.sud, true);
  // Hors New Horizons, la rangée du bas reste un mur.
  assert.equal(peutPoser(piece, [], fiches, pose('c', cadre, 4, 5), 'nl').ok, true);
});

test('coin du haut : mur ouest ou est par défaut, mur nord si on le choisit', async () => {
  const { versMoteur, peutChoisirMurNord } = await charger();
  const piece = { largeur: 8, profondeur: 6 };
  const cadre = fiche('meubles:cadre', { mural: 1, c: ['red', 'red'] });
  const fiches = { [cadre.cle]: cadre };
  assert.equal(versMoteur(piece, [pose('c', cadre, 7, 0)], fiches, 'nh')[0].mur, 'est');
  assert.equal(versMoteur(piece, [pose('c', cadre, 7, 0, { mur: 'nord' })], fiches, 'nh')[0].mur, 'nord');
  assert.equal(versMoteur(piece, [pose('c', cadre, 0, 0)], fiches, 'nh')[0].mur, 'ouest');
  assert.equal(peutChoisirMurNord(piece, pose('c', cadre, 7, 0), fiches), true);
  assert.equal(peutChoisirMurNord(piece, pose('c', cadre, 3, 0), fiches), false); // déjà au nord, pas un coin
  // « nord » n'a plus de sens si l'objet quitte la rangée du haut : on revient au mur le plus proche.
  assert.equal(versMoteur(piece, [pose('c', cadre, 7, 3, { mur: 'nord' })], fiches, 'nh')[0].mur, 'est');
});

test('20 pièces enregistrées au plus par profil', async () => {
  const { MAX_PIECES, peutAjouterPiece, elementDePiece, nouvellePiece } = await charger();
  assert.equal(MAX_PIECES, 20);
  const profil = { elements: {} };
  for (let i = 0; i < 19; i++) { const p = nouvellePiece('nl', `P${i}`); p.id = `p${i}`; profil.elements[`fengshui:${p.id}`] = elementDePiece(p, '2026-11-30'); }
  assert.equal(peutAjouterPiece(profil), true);
  profil.elements['fengshui:p19'] = elementDePiece({ ...nouvellePiece('nl'), id: 'p19' }, '2026-11-30');
  assert.equal(peutAjouterPiece(profil), false);
});
