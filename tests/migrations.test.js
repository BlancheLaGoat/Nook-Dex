// Tests automatiques des migrations de profils (src/renderer/lib/migrations.js).
// Lancer avec : npm test
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const charger = () => import(pathToFileURL(path.join(__dirname, '..', 'src', 'renderer', 'lib', 'migrations.js')).href);
const profil = (elements, jeu = 'ww') => ({ id: 'p-1', jeu, nom: 'Test', elements });

test('Wild World : la coche du Portrait (ancienne œuvre) est reportée sur le meuble, sans rien effacer', async () => {
  const { migrerProfil } = await charger();
  const p = profil({ 'art:portrait': { obtenu: true, musee: true, le: '2026-01-02' }, 'poissons:carp': { obtenu: true } });
  assert.strictEqual(migrerProfil(p), true);
  assert.deepStrictEqual(p.elements['meubles:portrait'], { obtenu: true, le: '2026-01-02' });
  // L'ancienne coche reste (rien n'est effacé, pour la synchro avec les appareils pas encore à jour), marquée reportée.
  assert.deepStrictEqual(p.elements['art:portrait'], { obtenu: true, musee: true, le: '2026-01-02', reporte: true });
  assert.deepStrictEqual(p.elements['poissons:carp'], { obtenu: true });
});

test('migration faite une seule fois : un meuble décoché ensuite ne revient pas', async () => {
  const { migrerProfil } = await charger();
  const p = profil({ 'art:portrait': { obtenu: true, le: '2026-01-02' } });
  migrerProfil(p);
  delete p.elements['meubles:portrait'];                 // décoché sur le meuble
  assert.strictEqual(migrerProfil(p), false);
  assert.strictEqual(p.elements['meubles:portrait'], undefined);
});

test('meuble déjà coché : gardé tel quel ; autres jeux et profils sans Portrait : rien ne change', async () => {
  const { migrerProfil } = await charger();
  const deja = profil({ 'art:portrait': { obtenu: true, le: '2026-01-02' }, 'meubles:portrait': { obtenu: true, le: '2025-05-05' } });
  assert.strictEqual(migrerProfil(deja), true);
  assert.deepStrictEqual(deja.elements['meubles:portrait'], { obtenu: true, le: '2025-05-05' });
  assert.strictEqual(deja.elements['art:portrait'].reporte, true);
  const autreJeu = profil({ 'art:portrait': { obtenu: true } }, 'cf');
  assert.strictEqual(migrerProfil(autreJeu), false);
  assert.deepStrictEqual(autreJeu.elements, { 'art:portrait': { obtenu: true } });
  assert.strictEqual(migrerProfil(profil({})), false);
});
