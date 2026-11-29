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
    'serpent', 'créatures dangereuses', 'mauvaise surprise', 'piège', 'points de pêche',
  ]);
  for (const l of d.legende) assert.ok(l.symbole && typeof l.symbole === 'string');
});

// Transcription des tableaux (une île à la fois). Ce qui se vérifie tout seul sur les cartes :
// numéro rouge = pièce du radeau, gris = pierre (hors rouge), violet = que des mauvaises surprises,
// et chaque île a de quoi faire le radeau : 3 rondins et 1 voile.
test('transcription : groupes numérotés, objets connus, couleurs cohérentes, 3 rondins et 1 voile', () => {
  const d = lire('data/nl/evasion-ile.json');
  const transcrites = d.iles.filter(i => i.groupes);
  assert.equal(transcrites.length, 30, 'les 30 îles');
  for (const ile of transcrites) {
    const nom = ile.id;
    assert.deepStrictEqual(ile.groupes.map(g => g.numero), ile.groupes.map((_, k) => k + 1), `${nom} : numéros`);
    let rondins = 0, voiles = 0;
    for (const g of ile.groupes) {
      const ou = `${nom} groupe ${g.numero}`;
      assert.ok(['rouge', 'noir', 'gris', 'violet'].includes(g.couleur), `${ou} : couleur`);
      assert.ok(g.objets.length > 0, `${ou} : vide`);
      for (const o of g.objets) {
        assert.ok(d.objets[o.id], `${ou} : objet inconnu ${o.id}`);
        if (o.quantite !== undefined) assert.ok(Number.isInteger(o.quantite) && o.quantite > 1, `${ou} : quantité`);
      }
      if (g.fixe) assert.equal(g.objets.length, 1, `${ou} : un seul objet fixe`);
      const types = g.objets.map(o => d.objets[o.id].type);
      const aRadeau = types.includes('radeau');
      assert.equal(g.couleur === 'rouge', aRadeau, `${ou} : rouge = pièce du radeau`);
      const aPierre = g.objets.some(o => o.id === 'pierre');
      // Pierre : numéro gris, ou petit « S » gris à côté d'un numéro rouge.
      if (aRadeau) assert.equal(!!g.marquePierre, aPierre, `${ou} : « S » = pierre`);
      else assert.equal(g.couleur === 'gris', aPierre, `${ou} : gris = pierre`);
      if (g.couleur === 'violet') assert.ok(g.objets.every(o => d.objets[o.id].mauvais), `${ou} : violet = que des mauvaises surprises`);
      for (const o of g.objets) {
        if (o.id === 'rondin') rondins += o.quantite || 1;
        if (o.id === 'voile') voiles += o.quantite || 1;
      }
    }
    assert.equal(rondins, 3, `${nom} : 3 rondins`);
    assert.equal(voiles, 1, `${nom} : 1 voile`);
  }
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

// ---------------------------------------------------------------------------
// Recherche et matériel par île
// ---------------------------------------------------------------------------
test('ce que contient une île : pierre, corde fixe, serpent, créatures dangereuses', async () => {
  const { resumeIle } = await charger();
  const d = lire('data/nl/evasion-ile.json');
  const ile = id => resumeIle(d.iles.find(i => i.id === id), d.objets);
  assert.deepStrictEqual(
    (({ pierre, cordeFixe, serpent, dangereuses }) => ({ pierre, cordeFixe, serpent, dangereuses }))(ile('beginner_01')),
    { pierre: true, cordeFixe: false, serpent: false, dangereuses: false });
  assert.equal(ile('beginner_02').serpent, true);           // groupe 8
  assert.equal(ile('beginner_03').cordeFixe, true);         // groupe 5 : corde (fixe)
  assert.equal(ile('intermediate_02').dangereuses, true);   // serpent violet
  assert.equal(ile('intermediate_04').dangereuses, true);   // scorpion
});

test('matériel du radeau et des outils, avec les groupes où le trouver', async () => {
  const { resumeIle, texteSources } = await charger();
  const d = lire('data/nl/evasion-ile.json');
  const r = resumeIle(d.iles.find(i => i.id === 'beginner_02'), d.objets);
  assert.deepStrictEqual(r.radeau.map(m => m.id), ['voile', 'rondin']);
  assert.equal(texteSources(r.radeau.find(m => m.id === 'voile').sources), '1 (fixe)');
  assert.equal(texteSources(r.radeau.find(m => m.id === 'rondin').sources), '2, 3 ×2');
  assert.deepStrictEqual(r.materiaux.map(m => m.id), ['branche', 'pierre', 'corde', 'tissu']);
  assert.equal(texteSources(r.materiaux.find(m => m.id === 'branche').sources), '5, 6, 9');
});

test('filtrer : cases cochées et objet recherché', async () => {
  const { filtrerIles } = await charger();
  const d = lire('data/nl/evasion-ile.json');
  const ids = choix => filtrerIles(d.iles, d.objets, choix).map(i => i.id);
  assert.equal(ids({}).length, 30);
  assert.ok(ids({ cordeFixe: true }).includes('beginner_03'));
  assert.ok(!ids({ cordeFixe: true }).includes('beginner_01'));
  assert.ok(!ids({ sansSerpent: true }).includes('beginner_02'));
  assert.ok(ids({ sansSerpent: true }).includes('beginner_01'));
  assert.ok(ids({ pierre: true }).every(id => ids({}).includes(id)));
  // En débutant, aucune créature dangereuse ; Intermédiaire 1 non plus (serpent et mille-pattes seulement).
  assert.deepStrictEqual(ids({ sansDangereuses: true }), [...d.iles.filter(i => i.difficulte === 'beginner').map(i => i.id), 'intermediate_01']);
  assert.deepStrictEqual(ids({ objet: 'pepite-or' }), d.iles.filter(i => i.difficulte === 'advanced').map(i => i.id));
  // plusieurs critères : tous doivent être vrais
  assert.ok(ids({ pierre: true, sansSerpent: true }).every(id => ids({ pierre: true }).includes(id) && ids({ sansSerpent: true }).includes(id)));
});
