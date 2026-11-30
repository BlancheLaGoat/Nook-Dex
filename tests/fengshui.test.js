// Moteur du simulateur de feng shui (src/renderer/lib/fengshui/) : une règle par jeu, un test (au moins) par règle.
// Les règles et leurs sources sont dans les fichiers du moteur ; ce qui est « à vérifier » est listé dans
// docs/fengshui-a-verifier.md.
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const charger = () => import(pathToFileURL(path.join(__dirname, '..', 'src', 'renderer', 'lib', 'fengshui', 'index.js')).href);
const piece = n => ({ largeur: n, profondeur: n, principale: true });
// Objet de test : 1×1 par défaut, posé sans rotation.
const obj = (id, x, y, couleurs, plus = {}) => ({ id, x, y, rotation: 0, taille: '1x1', couleurs, ...plus });

// ---------------------------------------------------------------- Zones (Nookipedia, schémas 4×4, 6×6, 8×8)

test('zones : les 3 grilles de Nookipedia, case par case', async () => {
  const { grilleZones } = await charger();
  const texte = n => grilleZones(piece(n)).map(l => l.map(z => (z.includes('yellow') ? 'J' : z.includes('red') ? 'R' : '') + (z.includes('green') ? 'V' : '') || '.').join(' '));
  assert.deepStrictEqual(texte(4), ['J J R R', 'J J R R', 'JV JV RV RV', 'JV JV RV RV']);
  assert.deepStrictEqual(texte(6), [
    'J J . . R R', 'J J . . R R', 'J J . . R R', 'J J . . R R', 'JV JV V V RV RV', 'JV JV V V RV RV']);
  assert.deepStrictEqual(texte(8), [
    'J J . . . . R R', 'J J . . . . R R', 'J J . . . . R R', 'J J . . . . R R',
    'J J . . . . R R', 'J J . . . . R R', 'JV JV V V V V RV RV', 'JV JV V V V V RV RV']);
});

test('zones GameCube (ac-decomp) : orange au nord, 2 rangées ; petite pièce : 1 rangée pour un objet 1×1', async () => {
  const { grilleZones } = await charger();
  const g = grilleZones(piece(6), { orange: true });
  assert.deepStrictEqual(g[0][2], ['orange']);
  assert.deepStrictEqual(g[1][0].sort(), ['orange', 'yellow']);
  assert.deepStrictEqual(g[2][2], []);
  // Petite pièce (4 × 4) : bande d'une case pour les objets 1×1 (le code fait foi, pas le commentaire du .h).
  const p = grilleZones(piece(4), { orange: true, bande: 1 });
  assert.deepStrictEqual(p[1][1], []);
  assert.deepStrictEqual(p[0][1], ['orange']);
});

test('empreinte : la rotation échange largeur et profondeur', async () => {
  const { casesObjet } = await charger();
  assert.deepStrictEqual(casesObjet(obj('a', 1, 1, [], { taille: '2x1' })), [[1, 1], [2, 1]]);
  assert.deepStrictEqual(casesObjet(obj('a', 1, 1, [], { taille: '2x1', rotation: 90 })), [[1, 1], [1, 2]]);
  assert.equal(casesObjet(obj('a', 0, 0, [], { taille: '2x2' })).length, 4);
});

// ---------------------------------------------------------------- Règles communes

test('un objet hors de la pièce ne compte pas, avec sa raison', async () => {
  const { calculer } = await charger();
  const r = calculer('ww', piece(4), [obj('a', 3, 0, ['red', 'red'], { taille: '2x1' })]);
  assert.equal(r.objets[0].compte, false);
  assert.match(r.objets[0].raison, /dépasse de la pièce/);
});

test('un objet sans couleur feng shui ne compte pas', async () => {
  const { calculer } = await charger();
  const r = calculer('nl', piece(6), [obj('a', 0, 0, ['blue', 'white'])]);
  assert.equal(r.objets[0].compte, false);
  assert.match(r.objets[0].raison, /aucune couleur feng shui/i);
});

// ---------------------------------------------------------------- Wild World (acww-decomp, room_score.c)
// RoomScore_CountFengShui / count_inside : jaune = 2 colonnes ouest, vert = 2 rangées sud, rouge = 2 colonnes est ;
// un meuble entièrement dans la zone compte +1 si sa couleur A correspond, +1 si sa couleur B correspond.

test('WW : rouge/rouge entièrement à l’est → 2 rouges ; bonus HHA 100 par couleur comptée', async () => {
  const { calculer } = await charger();
  const r = calculer('ww', piece(6), [obj('a', 5, 0, ['red', 'red'])]);
  assert.equal(r.objets[0].compte, true);
  assert.equal(r.points.red, 2);
  assert.equal(r.hha.points, 200);
  assert.deepStrictEqual(r.objets[0].aVerifier, []);
});

test('WW : bicolore rouge/noir → 1 rouge (vérifié dans le code, plus « à vérifier »)', async () => {
  const { calculer } = await charger();
  const r = calculer('ww', piece(6), [obj('a', 5, 0, ['red', 'black'])]);
  assert.equal(r.points.red, 1);
  assert.equal(r.hha.points, 100);
  assert.deepStrictEqual(r.objets[0].aVerifier, []);
});

test('WW : jaune/jaune à l’ouest = 200 HHA', async () => {
  const { calculer } = await charger();
  assert.equal(calculer('ww', piece(6), [obj('a', 0, 2, ['yellow', 'yellow'])]).hha.points, 200);
});

test('WW : meuble à cheval sur la zone → ne compte pas', async () => {
  const { calculer } = await charger();
  // 2×1 posé en x = 3 et 4 dans une pièce 6×6 : seule la case 4 est rouge.
  const r = calculer('ww', piece(6), [obj('a', 3, 0, ['red', 'red'], { taille: '2x1' })]);
  assert.equal(r.objets[0].compte, false);
  assert.match(r.objets[0].raison, /pas entièrement/);
  assert.equal(r.hha.points, 0);
});

test('WW : un coin compte dans les deux zones (jaune/vert dans le coin sud-ouest = 1 jaune + 1 vert)', async () => {
  const { calculer } = await charger();
  const r = calculer('ww', piece(6), [obj('a', 0, 5, ['yellow', 'green'])]);
  assert.equal(r.points.yellow, 1);
  assert.equal(r.points.green, 1);
  assert.equal(r.hha.points, 200);
});

test('WW : les deux couches comptent (objet posé sur une table)', async () => {
  const { calculer } = await charger();
  const r = calculer('ww', piece(6), [obj('t', 5, 0, ['brown', 'brown'], { table: true }), obj('v', 5, 0, ['red', 'red'], { surTable: 't' })]);
  assert.equal(r.points.red, 2);
  assert.deepStrictEqual(r.objets[1].aVerifier, []);
});

test('WW : tourné vers le mur → −100 HHA par meuble qui a une face (côté 3 à gauche, 1 à droite, 2 en haut, 0 en bas) ; pas de malus de chance', async () => {
  const { calculer } = await charger();
  const malus = (x, y, rotation) => calculer('ww', piece(6), [obj('a', x, y, ['blue', 'blue'], { face: true, rotation })]).hha.points;
  assert.equal(malus(0, 2, 90), -100);   // bord gauche (ouest), tourné vers l'ouest
  assert.equal(malus(5, 2, 270), -100);  // bord droit (est), tourné vers l'est
  assert.equal(malus(2, 0, 180), -100);  // bord du haut (nord)
  assert.equal(malus(2, 5, 0), -100);    // bord du bas (sud)
  assert.equal(malus(0, 2, 270), 0);     // contre l'ouest mais tourné vers l'est
  assert.equal(calculer('ww', piece(6), [obj('a', 0, 2, ['blue', 'blue'], { rotation: 90 })]).hha.points, 0); // pas de face
  // Un objet qui n'est pas un meuble, posé au sol : −1 HHA.
  assert.equal(calculer('ww', piece(6), [obj('o', 2, 2, [], { categorie: 'outils' })]).hha.points, -1);
});

test('WW : les 5 pièces de la maison sont additionnées pour la chance', async () => {
  const { calculerMaison } = await charger();
  const pieceJaune = n => ({ piece: piece(6), objets: Array.from({ length: n }, (_, i) => obj(`j${i}`, 0, i % 6, ['yellow', 'yellow'])) });
  const m = calculerMaison('ww', [pieceJaune(3), pieceJaune(2), { piece: piece(4), objets: [obj('r', 3, 0, ['red', 'black'])] }]);
  assert.deepStrictEqual(m.totaux, { yellow: 10, red: 1, green: 0 });
  assert.equal(m.pieces, 3);
  assert.deepStrictEqual(m.debordement, []);
});

test('WW : chaque total de la maison est un octet — il repart à 0 après 255', async () => {
  const { calculerMaison } = await charger();
  // 3 pièces à 100 jaunes chacune (empilés sur une case, comme le jeu compterait 2 couches pleines) : 300 → 44.
  const cent = { piece: piece(8), objets: Array.from({ length: 50 }, (_, i) => obj(`j${i}`, 0, 0, ['yellow', 'yellow'])) };
  const m = calculerMaison('ww', [cent, cent, cent]);
  assert.equal(m.totaux.yellow, 300 % 256);
  assert.equal(m.sommes.yellow, 300);
  assert.deepStrictEqual(m.debordement, ['yellow']);
});

test('WW : dans une pièce, une couleur est comptée à 255 au plus', async () => {
  const { calculer } = await charger();
  const r = calculer('ww', piece(8), Array.from({ length: 200 }, (_, i) => obj(`j${i}`, 0, 0, ['yellow', 'yellow'])));
  assert.equal(r.points.yellow, 255);
});

test('WW : effets chiffrés d’après le code (prix, récompenses, rocher, arbre à argent, Tom Nook, Rounard)', async () => {
  const { effetsWildWorld } = await charger();
  const e = Object.fromEntries(effetsWildWorld({ yellow: 50, red: 30, green: 25 }).map(x => [x.id, x.valeur]));
  assert.equal(e.prixVillageois, -150);        // − 3 × jaune
  assert.equal(e.rachatVillageois, 150);       // + 3 × jaune
  assert.equal(e.recompenses, 200);            // + 4 × jaune
  assert.equal(e.rocher, 11);                  // jaune × 960 / 4096 images
  assert.equal(e.arbreArgent, 2);              // jaune / 25 %
  assert.equal(e.nookRare, 15);                // 10 + (rouge + vert) / 10 %
  assert.equal(e.nookCourant, 55);             // 60 − (rouge + vert) / 10 %
  assert.equal(e.rounardPremier, 60);          // 50 + (jaune + rouge + vert) / 10 %
  assert.equal(e.rounardSuivants, 55);         // 50 + (rouge + vert) / 10 %
});

// ---------------------------------------------------------------- City Folk (système des 2 couleurs)

test('CF : rouge/rouge à l’est = 2, rouge/noir = 1', async () => {
  const { calculer } = await charger();
  const r = calculer('cf', piece(6), [obj('a', 5, 0, ['red', 'red']), obj('b', 5, 1, ['red', 'black'])]);
  assert.equal(r.points.red, 3);
  assert.equal(r.hha.points, 200);
  assert.deepStrictEqual(r.objets[1].aVerifier, []);
});

test('CF : coin partagé jaune + vert → un objet jaune/vert compte pour les deux', async () => {
  const { calculer } = await charger();
  const r = calculer('cf', piece(6), [obj('a', 0, 5, ['yellow', 'green'])]);
  assert.equal(r.points.yellow, 1);
  assert.equal(r.points.green, 1);
});

test('CF : une case hors des zones feng shui → l’objet ne compte pas (règle A)', async () => {
  const { calculer } = await charger();
  const r = calculer('cf', piece(6), [obj('a', 1, 0, ['yellow', 'yellow'], { taille: '2x1' })]);
  assert.equal(r.objets[0].compte, false);
  assert.match(r.objets[0].raison, /hors des zones/);
});

test('CF : objet à cheval sur 2 zones feng shui → compte si une couleur correspond (règles A, B, C)', async () => {
  const { calculer } = await charger();
  // 2×1 en bas, x = 1 et 2 : case jaune+verte puis case verte. Objet vert/vert → 2 points verts.
  const r = calculer('cf', piece(6), [obj('a', 1, 5, ['green', 'green'], { taille: '2x1' })]);
  assert.equal(r.points.green, 2);
});

test('CF : la commode dorée (jaune/jaune) donne 2 points jaunes ; jaune ≥ 73 → 8e sac du rocher', async () => {
  const { calculer } = await charger();
  const commodes = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) commodes.push(obj(`c${x}${y}`, x, y, ['yellow', 'yellow']));
  const r = calculer('cf', piece(8), commodes);
  assert.equal(r.points.yellow, 32);
  assert.equal(r.chance.huitiemeSac, false);
  const beaucoup = Array.from({ length: 37 }, (_, i) => obj(`d${i}`, 0, 0, ['yellow', 'yellow']));
  assert.equal(calculer('cf', piece(8), beaucoup).chance.huitiemeSac, true);
});

test('CF : un objet posé sur une table compte comme sa case (dessus de table)', async () => {
  const { calculer } = await charger();
  const r = calculer('cf', piece(6), [obj('table', 5, 0, ['green', 'green'], { table: true }), obj('vase', 5, 0, ['red', 'red'], { surTable: 'table' })]);
  assert.equal(r.points.red, 2);
});

// ---------------------------------------------------------------- New Leaf

test('NL : 300 pts HHA par objet bien placé, grilles 4×4, 6×6 et 8×8', async () => {
  const { calculer, REGLES } = await charger();
  assert.deepStrictEqual(REGLES.nl.tailles, [4, 6, 8]);
  const r = calculer('nl', piece(8), [obj('a', 7, 0, ['red', 'red']), obj('b', 3, 7, ['green', 'white'])]);
  assert.equal(r.hha.points, 600);
  assert.equal(r.points.green, 1);
});

test('NL : effet du vert marqué à vérifier (sources qui se contredisent)', async () => {
  const { calculer } = await charger();
  const r = calculer('nl', piece(6), [obj('a', 2, 5, ['green', 'green'])]);
  assert.ok(r.effets.some(e => e.couleur === 'green' && e.aVerifier));
});

// ---------------------------------------------------------------- GameCube (ac-decomp, m_huusui_room_ovl.c)
// Barème par objet (argent / objets, valeurs finales) : jaune ouest 4/0, rouge est 0/4, orange nord 2/2, vert sud 2/2,
// porte-bonheur partout 4/4. La chance objets est comptée en double (« brut »), plafonnée à 40 puis divisée par 2.

test('GC : points par objet — un meuble vert 2×2 rapporte autant qu’un 1×1', async () => {
  const { calculer } = await charger();
  const petit = calculer('gc', piece(8), [obj('a', 3, 7, ['green'])]);
  const grand = calculer('gc', piece(8), [obj('a', 3, 6, ['green'], { taille: '2x2' })]);
  for (const r of [petit, grand]) { assert.equal(r.chance.argent, 2); assert.equal(r.chance.objetsBrut, 4); assert.equal(r.chance.objets, 2); }
  assert.deepStrictEqual(grand.objets[0].aVerifier, []);
});

test('GC : barème du jeu — jaune 4/0, rouge 0/4, orange 2/2, vert 2/2, porte-bonheur 4/4', async () => {
  const { calculer } = await charger();
  const un = (c, x, y) => calculer('gc', piece(8), [obj('a', x, y, [c])]).chance;
  assert.deepStrictEqual(un('yellow', 0, 3), { argent: 4, objetsBrut: 0, objets: 0 });
  assert.deepStrictEqual(un('red', 7, 3), { argent: 0, objetsBrut: 8, objets: 4 });
  assert.deepStrictEqual(un('orange', 3, 0), { argent: 2, objetsBrut: 4, objets: 2 });
  assert.deepStrictEqual(un('green', 3, 7), { argent: 2, objetsBrut: 4, objets: 2 });
  // Porte-bonheur : n'importe où, même au milieu, hors de toute zone.
  assert.deepStrictEqual(un('special', 4, 4), { argent: 4, objetsBrut: 8, objets: 4 });
  // Une couleur hors de sa zone ne rapporte rien (rouge à l'ouest).
  assert.deepStrictEqual(un('red', 0, 3), { argent: 0, objetsBrut: 0, objets: 0 });
});

test('GC : chance objets plafonnée à 40 AVANT la division par 2 (donc 20 au plus)', async () => {
  const { calculer } = await charger();
  const rouges = n => Array.from({ length: n }, (_, i) => obj(`r${i}`, 7, i, ['red']));
  assert.equal(calculer('gc', piece(8), rouges(5)).chance.objets, 20);   // 40 → 20
  const r = calculer('gc', piece(8), rouges(6));                          // 48 → plafonné à 40 → 20
  assert.equal(r.chance.objetsBrut, 48);
  assert.equal(r.chance.objets, 20);
  // Un rouge et un vert : 8 + 4 = 12 → 6.
  assert.equal(calculer('gc', piece(8), [obj('r', 7, 3, ['red']), obj('v', 3, 7, ['green'])]).chance.objets, 6);
});

test('GC : tourné vers le mur — −10 argent et −5 objets bruts (−2,5), même sans couleur ; pas de minimum', async () => {
  const { calculer } = await charger();
  const r = calculer('gc', piece(8), [obj('a', 4, 0, [], { face: true, rotation: 180 })]);
  assert.deepStrictEqual(r.chance, { argent: -10, objetsBrut: -5, objets: -2 });
  // Pas de minimum dans le code du jeu.
  const beaucoup = Array.from({ length: 20 }, (_, i) => obj(`f${i}`, 4, 0, [], { face: true, rotation: 180 }));
  const r2 = calculer('gc', piece(8), beaucoup);
  assert.equal(r2.chance.argent, -200);
  assert.equal(r2.chance.objets, -50);
});

test('GC : rotation du jeu (0 sud, 1 est, 2 nord, 3 ouest) — un test par mur', async () => {
  const { calculer, rotationJeu } = await charger();
  // Notre rotation (0 sud, 90 ouest, 180 nord, 270 est) vers celle du jeu.
  assert.deepStrictEqual([0, 90, 180, 270].map(rotationJeu), [0, 3, 2, 1]);
  const malus = (x, y, rotation) => calculer('gc', piece(6), [obj('a', x, y, [], { face: true, rotation })]).chance.argent;
  assert.equal(malus(2, 5, 0), -10);    // contre le mur sud, regarde le sud
  assert.equal(malus(5, 2, 270), -10);  // contre le mur est, regarde l'est
  assert.equal(malus(2, 0, 180), -10);  // contre le mur nord, regarde le nord
  assert.equal(malus(0, 2, 90), -10);   // contre le mur ouest, regarde l'ouest
  assert.equal(malus(0, 2, 270), 0);    // contre le mur ouest mais regarde l'est
  assert.equal(malus(2, 2, 180), 0);    // pas contre un mur
});

test('GC : objet de plusieurs cases — au moins 2 cases contre le mur pour le malus', async () => {
  const { calculer } = await charger();
  // 2×1 le long du mur ouest, tourné (2 cases contre le mur) : malus. En travers (1 case contre le mur) : rien.
  assert.equal(calculer('gc', piece(6), [obj('a', 0, 2, [], { face: true, taille: '2x1', rotation: 90 })]).chance.argent, -10);
  assert.equal(calculer('gc', piece(6), [obj('a', 0, 2, [], { face: true, taille: '2x1', rotation: 0 })]).chance.argent, 0);
});

test('GC : petite pièce — 1 rangée pour un objet 1×1, 2 rangées pour les plus grands', async () => {
  const { calculer } = await charger();
  assert.equal(calculer('gc', piece(4), [obj('a', 1, 1, ['yellow'])]).chance.argent, 0);                  // 2e colonne : hors zone
  assert.equal(calculer('gc', piece(4), [obj('a', 0, 1, ['yellow'])]).chance.argent, 4);                  // 1re colonne
  assert.equal(calculer('gc', piece(4), [obj('a', 0, 1, ['yellow'], { taille: '2x2' })]).chance.argent, 4); // 2×2 sur 2 colonnes
});

test('GC : objet posé sur une table — compté avec sa propre case', async () => {
  const { calculer } = await charger();
  const r = calculer('gc', piece(6), [obj('t', 2, 5, [], { table: true }), obj('v', 2, 5, ['green'], { surTable: 't' })]);
  assert.equal(r.chance.argent, 2);
});

test('GC : toutes les pièces comptent (principale, étage, sous-sol), plafond sur le total', async () => {
  const { calculerMaison } = await charger();
  const rouges = (n, x) => Array.from({ length: n }, (_, i) => obj(`r${x}${i}`, x, i, ['red']));
  const m = calculerMaison('gc', [
    { piece: piece(8), objets: [obj('j', 0, 3, ['yellow']), ...rouges(3, 7)] },
    { piece: piece(6), objets: [obj('j2', 0, 3, ['yellow']), ...rouges(3, 5)] },
    { piece: piece(8), objets: [obj('s', 4, 4, ['special'])] },
  ]);
  assert.equal(m.argent, 12);           // 4 + 4 + 4
  assert.equal(m.objetsBrut, 56);       // 24 + 24 + 8
  assert.equal(m.objets, 20);           // plafond 40 sur le total, puis ÷ 2
  assert.equal(m.pieces, 3);
});

// ---------------------------------------------------------------- GameCube : chance lue par le jeu (m_private.c) et effets

test('GC : bornes de la chance lue par le jeu — argent ≥ −80, objets entre −30 et 50', async () => {
  const { chanceLueGc } = await charger();
  assert.deepStrictEqual(chanceLueGc({ argent: -200, objets: -50 }, 'aucune'), { argent: -80, objets: -30 });
  assert.deepStrictEqual(chanceLueGc({ argent: 300, objets: 20 }, 'aucune'), { argent: 300, objets: 20 }); // argent sans maximum
  assert.deepStrictEqual(chanceLueGc({ argent: 12, objets: 6 }, 'aucune'), { argent: 12, objets: 6 });
});

test('GC : prédictions de Katrina, ajoutées avant les bornes', async () => {
  const { chanceLueGc } = await charger();
  const fs = { argent: 12, objets: 20 };
  assert.deepStrictEqual(chanceLueGc(fs, 'argent'), { argent: 112, objets: 20 });
  assert.deepStrictEqual(chanceLueGc(fs, 'objets'), { argent: 12, objets: 50 });     // 20 + 30 = 50 (maximum)
  assert.deepStrictEqual(chanceLueGc(fs, 'malchance'), { argent: -38, objets: -10 });
  assert.deepStrictEqual(chanceLueGc({ argent: -60, objets: -10 }, 'malchance'), { argent: -80, objets: -30 }); // −110 → −80 ; −40 → −30
});

test('GC : la maison donne la chance lue par le jeu et ses effets', async () => {
  const { calculerMaison } = await charger();
  const m = calculerMaison('gc', [{ piece: piece(8), objets: [obj('j', 0, 3, ['yellow']), obj('r', 7, 3, ['red'])] }], { destin: 'objets' });
  assert.deepStrictEqual(m.lue, { argent: 4, objets: 34 });
  assert.ok(m.effets.some(e => e.id === 'nook'));
});

test('GC : effets chiffrés d’après le code (Tom Nook, Rounard, ballons, points brillants, arbre à argent, rocher, récompenses)', async () => {
  const { effetsGameCube } = await charger();
  const e = (argent, objets, destin = 'aucune') => Object.fromEntries(effetsGameCube({ argent, objets }, destin).map(x => [x.id, x.valeurs]));
  // Tom Nook (m_shop.c) : objets ≥ 0 → rare = objets + 5, peu courant 35 ; < 0 → rare 5, peu courant = objets + 35.
  assert.deepStrictEqual(e(0, 20).nook, { rare: 25, peuCourant: 35, courant: 40 });
  assert.deepStrictEqual(e(0, -10).nook, { rare: 5, peuCourant: 25, courant: 70 });
  assert.deepStrictEqual(e(0, 50).nook, { rare: 55, peuCourant: 35, courant: 10 });
  // Rounard sous sa tente (ac_event_manager.c) : objet exclusif à 50 + objets % (entre 50 et 70), sinon la liste la plus probable.
  assert.deepStrictEqual(e(0, 10).rounard, { exclusif: 60, liste: 'courants' });
  assert.deepStrictEqual(e(0, 27).rounard, { exclusif: 70, liste: 'peu courants' });
  assert.deepStrictEqual(e(0, 30).rounard, { exclusif: 70, liste: 'rares' });
  assert.deepStrictEqual(e(0, -20).rounard, { exclusif: 50, liste: 'courants' });
  // Ballons (m_fuusen.c) : + objets / 50 × 2,5 % à chaque vérification ratée.
  assert.equal(e(0, 20).ballons.bonus, 1);
  // Points brillants (m_name_table.c) : 30 000 à 2 × argent / 40 %, 10 000 à 10 × argent / 40 % ; prédiction argent : toujours 30 000.
  assert.deepStrictEqual(e(40, 0).pointsBrillants, { p30000: 2, p10000: 10, p1000: 88 });
  assert.deepStrictEqual(e(-20, 0).pointsBrillants, { p30000: 0, p10000: 0, p1000: 100 });
  assert.deepStrictEqual(e(112, 0, 'argent').pointsBrillants, { p30000: 100, p10000: 0, p1000: 0 });
  // Arbre à argent (bg_item_common.c_inc) : sac de clochettes enterré dans un point brillant, 50 + argent / 2 %.
  assert.equal(e(40, 0).arbreArgent.chance, 70);
  assert.equal(e(-80, 0).arbreArgent.chance, 10);
  assert.equal(e(112, 0, 'argent').arbreArgent.chance, 100);
  // Rocher à clochettes : 386 + 0,6 × argent images (argent compté jusqu'à 100 ; prédiction argent : −100, bug du jeu).
  assert.equal(e(40, 0).rocher.images, 410);
  assert.equal(e(300, 0).rocher.images, 446);
  assert.equal(e(112, 0, 'argent').rocher.images, 393);
  // Récompenses des villageois (ac_quest_talk_init.c) : × (100 + taux) / 100, taux d'après l'argent (700 au plus).
  assert.equal(e(0, 0).recompenses.taux, 0);
  assert.equal(e(50, 0).recompenses.taux, 15);
  assert.equal(e(150, 0).recompenses.taux, 65);
  assert.equal(e(250, 0).recompenses.taux, 235);
});

// ---------------------------------------------------------------- New Horizons

test('NH : 500 pts par mur validé, 1 500 au maximum, pas de chance', async () => {
  const { calculer } = await charger();
  const p = { largeur: 10, profondeur: 10, principale: false };
  const r = calculer('nh', p, [obj('j', 1, 4, ['yellow', 'white']), obj('r', 8, 4, ['black', 'red']), obj('v', 4, 9, ['green', 'green']), obj('v2', 5, 9, ['green', 'green'])]);
  assert.equal(r.hha.points, 1500);
  assert.equal(r.chance, null);
  assert.ok(r.hha.aVerifier.some(t => /gamerjournalist/i.test(t)));
});

test('NH : un objet à 3 cases du mur ne valide pas le mur', async () => {
  const { calculer } = await charger();
  const r = calculer('nh', { largeur: 10, profondeur: 10 }, [obj('j', 2, 4, ['yellow', 'yellow'])]);
  assert.equal(r.hha.points, 0);
  assert.equal(r.objets[0].compte, false);
});

test('NH : un objet mural sur le mur est compte (mur à 2 cases)', async () => {
  const { calculer } = await charger();
  const r = calculer('nh', { largeur: 6, profondeur: 4 }, [obj('m', 0, 0, ['red', 'beige'], { mural: true, mur: 'est' })]);
  assert.equal(r.hha.points, 500);
  assert.equal(r.objets[0].compte, true);
});

test('NH : zones calculées selon la taille de la pièce (pas de grille fixe)', async () => {
  const { grilleZones } = await charger();
  const g = grilleZones({ largeur: 10, profondeur: 8 });
  assert.equal(g.length, 8);
  assert.equal(g[0].length, 10);
  assert.deepStrictEqual(g[7][9].sort(), ['green', 'red']);
});

test('chaque règle a sa source', async () => {
  const { REGLES } = await charger();
  for (const [jeu, r] of Object.entries(REGLES)) {
    assert.ok(r.sources.length, jeu);
    for (const s of r.sources) assert.match(s.url, /^https:\/\//, jeu);
  }
});

test('avec les vraies données : la commode dorée de City Folk contre le mur ouest = 2 jaunes', async () => {
  const { calculer } = await charger();
  const f = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'data', 'cf', 'fengshui.json'), 'utf8')).objets['meubles:golden-dresser'];
  const r = calculer('cf', piece(6), [{ id: 'golden-dresser', x: 0, y: 2, rotation: 270, taille: f.t, couleurs: f.c }]);
  assert.equal(r.points.yellow, 2);
  assert.equal(r.hha.points, 100);
});
