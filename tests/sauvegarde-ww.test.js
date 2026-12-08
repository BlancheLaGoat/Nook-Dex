// Tests automatiques de la lecture des sauvegardes de Wild World (src/renderer/lib/sauvegarde-ww.js).
// La sauvegarde est fabriquée ici octet par octet (aucun fichier du jeu dans le dépôt).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const charger = () => import(pathToFileURL(path.join(RACINE, 'src', 'renderer', 'lib', 'sauvegarde-ww.js')).href);
const corr = require(path.join(RACINE, 'data', 'ww', 'sauvegarde.json'));
const { bitCatalogue } = require(path.join(RACINE, 'scripts', 'sauvegarde-ww.js'));

const TAILLE = 0x15FE0;
const P1 = 0x0C, P2 = 0x0C + 0x228C;
const lettres = t => [...t].map(c => (c >= 'A' && c <= 'Z' ? c.charCodeAt(0) - 64 : c >= 'a' && c <= 'z' ? c.charCodeAt(0) - 70 : 0x35 + Number(c)));
const mettreBit = (o, debut, n) => { o[debut + (n >> 3)] |= 1 << (n & 7); };

// Ville de test, avec une somme de contrôle juste (mot à 0x15FDC, comme le jeu).
function ville(remplir) {
  const s = new Uint8Array(TAILLE);
  remplir(s);
  let somme = 0;
  for (let i = 0; i < TAILLE; i += 2) if (i !== 0x15FDC) somme = (somme + (s[i] | (s[i + 1] << 8))) & 0xFFFF;
  const v = (0x10000 - somme) & 0xFFFF;
  s[0x15FDC] = v & 0xFF; s[0x15FDD] = v >> 8;
  return s;
}
const villeTest = () => ville(s => {
  s.set(lettres('Blanche'), P1 + 0x2282); s[P1 + 0x2280] = 0x77; s[P1 + 0x2281] = 0xC9;
  s.set(lettres('Lou2'), P2 + 0x2282); s[P2 + 0x2280] = 0x01;
  mettreBit(s, P1 + 0x1BDD, 1);     // 1er insecte attrapé
  mettreBit(s, P1 + 0x1BDD, 57);    // 1er poisson attrapé
  mettreBit(s, P1 + 0x1BDD, 112);   // dernier poisson (cœlacanthe)
  mettreBit(s, P1 + 0x1B48, corr.catalogue[0].bit);
  s[0x15D50] = 0x21;                // fossile 0 : joueur 1, fossile 1 : joueur 2
  s[0x15D50 + 0x1B] = 0x30;         // poisson 1 : joueur 3
  s[0x15D50 + 0x38] = 0x04;         // insecte 0 : joueur 4
  s[0x15D50 + 0x55 + 9] = 0x50;     // tableau 19 : ancien habitant
});
function sav(v, copie = 0) {
  const o = new Uint8Array(0x40000);
  o.set(v, copie);
  return o;
}
function dsv(o) {
  const pied = '|<--Snip above here to create a raw sav by excluding this DeSmuME savedata footer:';
  const fin = new Uint8Array(pied.length + 24 + 16);
  for (let i = 0; i < pied.length; i++) fin[i] = pied.charCodeAt(i);
  fin[pied.length + 2] = 0x04; // taille 0x40000
  const marque = '|-DESMUME SAVE-|';
  for (let i = 0; i < 16; i++) fin[fin.length - 16 + i] = marque.charCodeAt(i);
  const r = new Uint8Array(o.length + fin.length);
  r.set(o); r.set(fin, o.length);
  return r;
}

test('lit une sauvegarde .sav : joueurs, encyclopédie, catalogue et musée', async () => {
  const { lireSauvegardeWW } = await charger();
  const s = lireSauvegardeWW(sav(villeTest()));
  assert.strictEqual(s.format, 'sav');
  assert.strictEqual(s.copie, 'principale');
  assert.deepStrictEqual(s.joueurs.map(j => [j.nom, j.existe]), [['Blanche', true], ['Lou2', true], ['', false], ['', false]]);
  assert.deepStrictEqual([...s.joueurs[0].attrapes].sort((a, b) => a - b), [1, 57, 112]);
  assert.ok(s.joueurs[0].catalogue.has(corr.catalogue[0].bit));
  assert.deepStrictEqual(s.musee.fossiles.slice(0, 3), [1, 2, 0]);
  assert.deepStrictEqual(s.musee.poissons.slice(0, 2), [0, 3]);
  assert.strictEqual(s.musee.insectes[0], 4);
  assert.strictEqual(s.musee.art[19], 5);
  assert.deepStrictEqual(Object.values(s.musee).map(l => l.length), [52, 56, 56, 20]);
});

test('accepte le .dsv de DeSmuME / RetroArch et la copie de secours', async () => {
  const { lireSauvegardeWW, extraireSauvegarde } = await charger();
  const o = dsv(sav(villeTest(), TAILLE));
  assert.strictEqual(extraireSauvegarde(o).donnees.length, 0x40000);
  o[5] = 1; // copie principale (vide) abîmée
  const s = lireSauvegardeWW(o);
  assert.strictEqual(s.format, 'dsv');
  assert.strictEqual(s.copie, 'secours');
  assert.strictEqual(s.joueurs[0].nom, 'Blanche');
});

test('refuse un fichier trop petit ou abîmé', async () => {
  const { lireSauvegardeWW } = await charger();
  assert.throws(() => lireSauvegardeWW(new Uint8Array(1000)), /pas une sauvegarde/);
  const o = sav(villeTest());
  o[0x100] ^= 0xFF; o[TAILLE + 1] = 1;
  assert.throws(() => lireSauvegardeWW(o), /abîmée/);
});

test("cochesImportWW : musée pour toute la ville, encyclopédie et catalogue du joueur choisi", async () => {
  const { lireSauvegardeWW, cochesImportWW } = await charger();
  const s = lireSauvegardeWW(sav(villeTest()));
  const c = new Map(cochesImportWW(s, corr, 1).map(x => [`${x.categorie}:${x.id}`, x]));
  assert.ok(c.get(`fossiles:${corr.musee.fossiles[0]}`).musee);
  assert.ok(c.get(`fossiles:${corr.musee.fossiles[1]}`).musee);
  assert.ok(c.get(`poissons:${corr.musee.poissons[1]}`).musee);
  assert.ok(c.get(`art:${corr.musee.art[19]}`).musee);
  const ins = c.get(`insectes:${corr.musee.insectes[0]}`);
  assert.ok(ins.musee && ins.obtenu);
  assert.strictEqual(c.get(`poissons:${corr.musee.poissons[0]}`).obtenu, true);   // attrapé, pas donné
  assert.strictEqual(c.get(`poissons:${corr.musee.poissons[0]}`).musee, undefined);
  assert.strictEqual(c.get('poissons:coelacanth').obtenu, true);
  assert.strictEqual(c.get(`${corr.catalogue[0].categorie}:${corr.catalogue[0].id}`).obtenu, true);
  assert.ok(cochesImportWW(s, corr, 2).every(x => x.musee));
});

test('correspondance : musée et encyclopédie reliés à des fiches existantes, sans doublon', () => {
  assert.deepStrictEqual(Object.values(corr.musee).map(l => l.length), [52, 56, 56, 20]);
  for (const [cat, ids] of Object.entries(corr.musee)) {
    const fiches = new Set(require(path.join(RACINE, 'data', 'ww', `${cat}.json`)).map(e => e.id));
    for (const id of ids) assert.ok(fiches.has(id), `${cat} : ${id}`);
    assert.strictEqual(new Set(ids).size, ids.length, `${cat} : doublon`);
  }
  assert.strictEqual(corr.musee.poissons[55], 'coelacanth');
  assert.strictEqual(corr.encyclopedie.poissons.premier, 57);
  const bits = corr.catalogue.map(c => c.bit);
  assert.strictEqual(new Set(bits).size, bits.length, 'deux fiches sur le même bit du catalogue');
  for (const c of corr.catalogue) {
    const fiches = require(path.join(RACINE, 'data', 'ww', `${c.categorie}.json`));
    assert.ok(fiches.some(e => e.id === c.id), `${c.categorie} : ${c.id}`);
  }
});

test('bitCatalogue : meubles, papiers peints, sols, morceaux de K.K. et papeterie', () => {
  assert.strictEqual(bitCatalogue(0x3000), 0);
  assert.strictEqual(bitCatalogue(0x3894), (0x3894 - 0x3000) / 4);
  assert.strictEqual(bitCatalogue(0x1100), 0x800);
  assert.strictEqual(bitCatalogue(0x1144), 0x848);
  assert.strictEqual(bitCatalogue(0x1323), 0x890);
  assert.strictEqual(bitCatalogue(0x1004), 0x8D9);
  assert.strictEqual(bitCatalogue(0x1005), null);
  assert.strictEqual(bitCatalogue(0x12B0), null);
});

test('fleursVilleWW : fleurs de la carte (acre par acre), assoiffées, arrosées, rose dorée', async () => {
  const { fleursVilleWW } = await charger();
  // Objet (acre 0 à 15, 4 par ligne ; case x, y dans l'acre).
  const poser = (s, acre, x, y, id) => { const p = 0xC354 + (acre * 256 + y * 16 + x) * 2; s[p] = id & 0xFF; s[p + 1] = id >> 8; };
  const v = fleursVilleWW(sav(ville(s => {
    for (let i = 0; i < 4096; i++) poser(s, i >> 8, i & 15, (i >> 4) & 15, 0xFFF1); // carte vide
    s.set(lettres('Blanche'), P1 + 0x2282); s[P1 + 0x2280] = 0x77;
    poser(s, 0, 0, 0, 0x12);            // A1 : rose rouge
    poser(s, 0, 1, 0, 0x19 + 0x6E);     // A1 : rose bleue assoiffée
    poser(s, 5, 2, 3, 0x0B + 0x8A);     // B2 : pensée bleue arrosée
    poser(s, 15, 15, 15, 0x1C);         // D4 : rose dorée
    poser(s, 5, 3, 3, 0x1A);            // B2 : échelle de Jacob (pas une fleur à croiser)
  })));
  const a = (x, y) => v.cases[y * 64 + x];
  assert.deepStrictEqual([v.largeur, v.hauteur], [64, 64]);
  assert.deepStrictEqual(a(0, 0), { espece: 'Roses', couleur: 'rouge', etat: 'normale' });
  assert.deepStrictEqual(a(1, 0), { espece: 'Roses', couleur: 'bleu', etat: 'assoiffee' });
  assert.deepStrictEqual(a(16 + 2, 16 + 3), { espece: 'Pensées', couleur: 'bleu', etat: 'arrosee' });
  assert.deepStrictEqual(a(63, 63), { espece: 'Roses', couleur: 'or', etat: 'normale' });
  assert.deepStrictEqual(a(16 + 3, 16 + 3), { objet: 0x1A });
  assert.strictEqual(a(5, 5), null);
  assert.strictEqual(v.cases.filter(c => c && c.espece).length, 4);
});

test('navetsWW : prix d\'achat, 12 cours (le pic à part), motif et date', async () => {
  const { navetsWW } = await charger();
  const p = 0x15F4C;
  const v = navetsWW(sav(ville(s => {
    s.set(lettres('Blanche'), P1 + 0x2282); s[P1 + 0x2280] = 0x77;
    s[p] = 17; s[p + 1] = 2; s[p + 2] = 26;            // 17/02/2026
    s[p + 8] = 0x58; s[p + 9] = 0x02;                  // pic : 600
    s.set([100, 100, 79, 76, 74, 71, 99, 150, 0, 160, 110, 78, 76, 73], p + 0x0A);
    s[p + 0x18] = 1;                                   // gros pic
  })));
  assert.deepStrictEqual(v, { semaine: { jour: 17, mois: 2, annee: 2026 }, achat: 100, cours: [79, 76, 74, 71, 99, 150, 600, 160, 110, 78, 76, 73], motif: 1 });
});

test('copie chargée comme le jeu : la 2 si les deux sont valides avec la même génération, sinon la 1', async () => {
  const { lireSauvegardeWW } = await charger();
  const nommee = (nom, gen) => ville(s => { s.set(lettres(nom), P1 + 0x2282); s[P1 + 0x2280] = 0x01; s[0x15FDF] = gen; });
  const deux = (a, b) => { const o = new Uint8Array(0x40000); o.set(a, 0); o.set(b, TAILLE); return o; };
  const memeGen = lireSauvegardeWW(deux(nommee('Un', 7), nommee('Deux', 7)));
  assert.strictEqual(memeGen.joueurs[0].nom, 'Deux');
  assert.strictEqual(memeGen.copie, 'principale');
  assert.strictEqual(lireSauvegardeWW(deux(nommee('Un', 7), nommee('Deux', 8))).joueurs[0].nom, 'Un');
});

// Villageois et amitié (amitieWW) : la ville de test reproduit une vraie sauvegarde européenne.
const VILLAGEOIS = 0x8A3C, FICHE = 0x700, ECHANGE = 0x10C3C + 0x13C, VILLE_ID = 0x4B21;
const P3 = 0x0C + 2 * 0x228C, P4 = 0x0C + 3 * 0x228C;
const PERSOS = [[P1, 'Blanche', 0xC977], [P2, 'Lou', 0x0102], [P3, 'Zoe', 0x0203], [P4, 'Max', 0x0304]];
function fiche(s, b, espece, villeId, tic, deplacement = 0) {
  s[b + 0x6C0] = villeId & 0xFF; s[b + 0x6C1] = villeId >> 8;
  s[b + 0x6CB] = espece;
  if (tic) s.set(lettres(tic), b + 0x6DE);
  s[b + 0x65C + 0x10] = deplacement;
}
function souvenir(s, b, k, [, nom, id], amitie, drapeaux = 0, surnom = '') {
  const m = b + k * 0x68;
  s[m] = VILLE_ID & 0xFF; s[m + 1] = VILLE_ID >> 8;
  s[m + 0x0A] = id & 0xFF; s[m + 0x0B] = id >> 8;
  s.set(lettres(nom), m + 0x0C);
  if (surnom) s.set(lettres(surnom), m + 0x16);
  s[m + 0x54] = amitie & 0xFF;
  s[m + 0x64] = drapeaux & 0xFF; s[m + 0x65] = drapeaux >> 8;
}
// Marcel, Titi, Bebel, Lucie, Friga, Bonno, Rachida + un emplacement vide ; aucun ne connaît encore Blanche.
// Pécan dans le bloc d'échange : il vient de cette ville, connaît les 4 personnages, 127 avec Blanche, photo donnée.
const villeBlanche = (echange = s => {
  fiche(s, ECHANGE, 131, VILLE_ID, 'croquant', 9);
  PERSOS.forEach((p, k) => souvenir(s, ECHANGE, k, p, k ? 30 : 127, k ? 0 : 0x10, k ? '' : 'Cuty'));
}) => ville(s => {
  for (const [p, nom, id] of PERSOS) {
    s.set(lettres(nom), p + 0x2282); s[p + 0x2280] = id & 0xFF; s[p + 0x2281] = id >> 8;
    s[p + 0x2276] = VILLE_ID & 0xFF; s[p + 0x2277] = VILLE_ID >> 8;
  }
  [95, 11, 77, 113, 107, 112, 128].forEach((espece, place) => fiche(s, VILLAGEOIS + place * FICHE, espece, VILLE_ID, espece === 113 ? 'snoooink' : 'bla'));
  s[VILLAGEOIS + 7 * FICHE + 0x6CB] = 0xFF;
  echange(s);
});

test('amitieWW : les 7 voisins, l\'emplacement vide ignoré, « pas encore rencontré » pour Blanche', async () => {
  const { amitieWW, souvenirDuJoueur, etatAmitie } = await charger();
  const v = amitieWW(sav(villeBlanche()));
  assert.deepStrictEqual(v.joueurs.map(j => [j.nom, j.id, j.villeId]), PERSOS.map(([, nom, id]) => [nom, id, VILLE_ID]));
  assert.deepStrictEqual(v.villageois.map(x => [x.place, x.id]), [[0, 95], [1, 11], [2, 77], [3, 113], [4, 107], [5, 112], [6, 128]]);
  assert.strictEqual(v.villageois[3].tic, 'snoooink');
  const blanche = v.joueurs[0];
  for (const x of v.villageois) {
    assert.strictEqual(souvenirDuJoueur(x, blanche), null);
    assert.strictEqual(etatAmitie(souvenirDuJoueur(x, blanche)), 'jamais');
  }
});

test('amitieWW : Pécan dans le bloc d\'échange, de la même ville → « Ancien voisin (parti) », 127, photo, « Cuty »', async () => {
  const { amitieWW, souvenirDuJoueur, etatAmitie, origineEchange } = await charger();
  const v = amitieWW(sav(villeBlanche()));
  const blanche = v.joueurs[0];
  assert.strictEqual(v.echange.id, 131);
  assert.strictEqual(v.echange.deplacement, 9);
  assert.strictEqual(v.echange.souvenirs.length, 4);
  assert.strictEqual(origineEchange(v.echange, blanche), 'ancien');
  const m = souvenirDuJoueur(v.echange, blanche);
  assert.deepStrictEqual(m, { joueurId: 0xC977, nom: 'Blanche', surnom: 'Cuty', amitie: 127, photo: true });
  assert.strictEqual(etatAmitie(m), 'obtenue');
});

test('amitieWW : villageois d\'une autre ville, bloc d\'échange vide, et les 4 états', async () => {
  const { amitieWW, origineEchange, etatAmitie } = await charger();
  const autre = amitieWW(sav(villeBlanche(s => fiche(s, ECHANGE, 40, 0x7777, 'zut', 10))));
  assert.strictEqual(origineEchange(autre.echange, autre.joueurs[0]), 'autre-ville');
  assert.strictEqual(amitieWW(sav(villeBlanche(s => fiche(s, ECHANGE, 0xFF, VILLE_ID, '')))).echange, null);
  assert.strictEqual(amitieWW(sav(villeBlanche(s => fiche(s, ECHANGE, 12, 0, '')))).echange, null);
  assert.strictEqual(etatAmitie(null), 'jamais');
  assert.strictEqual(etatAmitie({ amitie: 79, photo: false }), 'sous-seuil');
  assert.strictEqual(etatAmitie({ amitie: -128, photo: false }), 'sous-seuil');
  assert.strictEqual(etatAmitie({ amitie: 80, photo: false }), 'possible');
  assert.strictEqual(etatAmitie({ amitie: 12, photo: true }), 'obtenue');
});

// La vraie sauvegarde de l'autrice (jamais dans le dépôt) : NOOKDEX_SAVE_WW=chemin\vers\fichier.dsv npm test
const VRAIE = process.env.NOOKDEX_SAVE_WW;
test('vraie sauvegarde : voisins, Lucie « snoooink », Pécan ancien voisin à 127 avec Blanche', { skip: !VRAIE && 'NOOKDEX_SAVE_WW non défini' }, async () => {
  const { amitieWW, souvenirDuJoueur, etatAmitie, origineEchange } = await charger();
  const noms = new Map(require(path.join(RACINE, 'data', 'ww', 'amitie.json')).villageois.map(x => [x.id, x.fr]));
  const v = amitieWW(require('fs').readFileSync(VRAIE));
  const blanche = v.joueurs.find(j => j.nom === 'Blanche');
  assert.ok(blanche, 'Blanche introuvable');
  assert.deepStrictEqual(v.villageois.map(x => noms.get(x.id)).sort(), ['Bebel', 'Bonno', 'Friga', 'Lucie', 'Marcel', 'Rachida', 'Titi']);
  assert.strictEqual(v.villageois.find(x => x.id === 113).tic, 'snoooink');
  for (const x of v.villageois) assert.strictEqual(etatAmitie(souvenirDuJoueur(x, blanche)), 'jamais');
  assert.strictEqual(noms.get(v.echange.id), 'Pécan');
  assert.strictEqual(v.echange.deplacement, 9);
  assert.strictEqual(v.echange.souvenirs.length, 4);
  assert.strictEqual(origineEchange(v.echange, blanche), 'ancien');
  const m = souvenirDuJoueur(v.echange, blanche);
  assert.deepStrictEqual([m.amitie, m.photo, m.surnom, etatAmitie(m)], [127, true, 'Cuty', 'obtenue']);
});

test('musée de Wild World : 20 tableaux, sans le Portrait (meuble 0x3850, rangé dans les meubles)', () => {
  const art = require(path.join(RACINE, 'data', 'ww', 'art.json'));
  const meubles = require(path.join(RACINE, 'data', 'ww', 'meubles.json'));
  assert.strictEqual(art.filter(e => e.musee).length, 20);
  assert.strictEqual(corr.musee.art.length, 20);
  assert.ok(!art.some(e => e.id === 'portrait'));
  assert.ok(meubles.some(e => e.id === 'portrait'));
  assert.deepStrictEqual(corr.catalogue.find(c => c.id === 'portrait'), { bit: 532, categorie: 'meubles', id: 'portrait' });
});

// Le dossier leaflet/ (save editor, licence MIT) n'est pas dans le dépôt : test sauté s'il manque.
test('Wild World : chaque pièce des listes de Leaflet (ordre de la sauvegarde) a sa fiche dans le dex', { skip: !require('fs').existsSync(path.join(RACINE, 'leaflet', 'js', 'data.js')) && 'dossier leaflet/ absent' }, () => {
  const fs = require('fs');
  const texte = fs.readFileSync(path.join(RACINE, 'leaflet', 'js', 'data.js'), 'utf8');
  const D = JSON.parse(texte.slice(texte.indexOf('{'), texte.lastIndexOf('}') + 1));
  const listes = {
    fossiles: D.fossils, poissons: D.critters.fish.map(c => c.name), insectes: D.critters.bugs.map(c => c.name), art: D.paintings,
  };
  const simple = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const [cat, noms] of Object.entries(listes)) {
    const fiches = new Map(require(path.join(RACINE, 'data', 'ww', `${cat}.json`)).map(e => [e.id, e]));
    assert.strictEqual(corr.musee[cat].length, noms.length, cat);
    noms.forEach((nom, i) => {
      const e = fiches.get(corr.musee[cat][i]);
      assert.ok(e, `${cat} n° ${i} (${nom}) : pas de fiche`);
      assert.ok(e.musee, `${cat} ${e.id} : pas marqué « musée »`);
      assert.strictEqual(simple(e.nom.en), simple(nom), `${cat} n° ${i}`);
    });
    // Et rien de plus au musée que ces pièces.
    assert.strictEqual([...fiches.values()].filter(e => e.musee).length, noms.length, `${cat} : pièces en trop`);
  }
});

// Musée complet, tout donné par l'habitant 1 (Blanche) : 52 fossiles, 56 poissons, 56 insectes, 20 tableaux.
function verifierMuseeComplet(save, cochesImportWW) {
  const compte = Object.fromEntries(Object.entries(save.musee).map(([k, v]) => [k, v.filter(d => d !== 0).length]));
  assert.deepStrictEqual(compte, { fossiles: 52, poissons: 56, insectes: 56, art: 20 });
  for (const v of Object.values(save.musee)) assert.ok(v.every(d => d === 1));
  assert.strictEqual(save.joueurs[0].nom, 'Blanche');
  assert.strictEqual(cochesImportWW(save, corr, 1).filter(c => c.musee).length, 52 + 56 + 56 + 20);
}

test('Wild World : musée complet lu (52 / 56 / 56 / 20), tout par l’habitant 1', async () => {
  const { lireSauvegardeWW, cochesImportWW } = await charger();
  const s = new Uint8Array(TAILLE);
  s[P1 + 0x2280] = 0x77; s[P1 + 0x2281] = 0xC9;
  lettres('Blanche').forEach((c, i) => { s[P1 + 0x2282 + i] = c; });
  for (const [ofs, nb] of [[0x00, 52], [0x1B, 56], [0x38, 56], [0x55, 20]]) {
    for (let i = 0; i < nb; i++) s[0x15D50 + ofs + (i >> 1)] |= 1 << ((i & 1) * 4);
  }
  let somme = 0;
  for (let i = 0; i < TAILLE; i += 2) if (i !== 0x15FDC) somme = (somme + (s[i] | (s[i + 1] << 8))) & 0xFFFF;
  const c = (0x10000 - somme) & 0xFFFF;
  s[0x15FDC] = c & 0xFF; s[0x15FDD] = c >> 8;
  const tout = new Uint8Array(0x40000); tout.set(s, 0);
  verifierMuseeComplet(lireSauvegardeWW(tout), cochesImportWW);
});

// Ta vraie sauvegarde (jamais dans le dépôt) : NOOKDEX_SAVE_WW=chemin\vers\fichier.dsv npm test
test('Wild World : vraie sauvegarde, musée complet donné par Blanche', { skip: !process.env.NOOKDEX_SAVE_WW && 'NOOKDEX_SAVE_WW non défini' }, async () => {
  const { lireSauvegardeWW, cochesImportWW } = await charger();
  verifierMuseeComplet(lireSauvegardeWW(new Uint8Array(require('fs').readFileSync(process.env.NOOKDEX_SAVE_WW))), cochesImportWW);
});
