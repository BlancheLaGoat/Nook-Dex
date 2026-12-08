# Amitié & photos (Wild World) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Page « Amitié & photos » pour Wild World : guide, vérificateur de lettre, calculateur, amitié lue dans la sauvegarde.

**Architecture:** Calculs purs dans `src/renderer/lib/lettres-ww.js` et `src/renderer/lib/sauvegarde-ww.js` ; données générées par `scripts/amitie-ww.js` dans `data/ww/amitie.json` ; une vue `src/renderer/vues/amitie-ww.js` branchée dans `app.js`.

**Tech Stack:** JavaScript (modules ES dans le renderer, CommonJS dans scripts/), Electron, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-08-amitie-photos-ww-design.md`

## Global Constraints
- Interface entièrement en français ; même look que les autres outils (`titre-page`, `carte`, `note`, `bouton`).
- Aucune valeur inventée ; chaque règle porte « certain (code) », « probable » ou « communauté ».
- Pas de commit (l'utilisatrice commite elle-même) ; version 1.13.0 + partie NOUVEAUTES.md.

## Review Focus
- Lettre vide ou seulement de la ponctuation → 0 mot, « aucun effet » (test dans Task 1).
- Texte de plus de 128 caractères → seuls les 128 premiers comptent (test dans Task 1).
- Majuscules dans la lettre (« SALUT MON AMI ») → reconnues après passage en minuscules (test dans Task 1).
- Amitié actuelle ≥ 80 ou négative dans le calculateur → 0 lettre / nombre juste (test dans Task 1).
- Sauvegarde sans villageois ou joueur inconnu des villageois → liste vide / « ne te connaît pas » (test dans Task 2).

---

### Task 1: Notation des lettres + données des listes

**Files:**
- Create: `scripts/amitie-ww.js`, `data/ww/amitie.json` (généré), `src/renderer/lib/lettres-ww.js`, `tests/lettres-ww.test.js`
- Move: `mots_lettres_FR.txt`, `mots_lettres_EN.txt` → `sources/ww/`

**Interfaces:**
- Produces: `lireListe(texte: string) -> { entrees: string[], mortes: string[] }` (CommonJS, scripts) ;
  `data/ww/amitie.json` = `{ langues: { fr: { nom, entrees, mortes }, en: {…} }, villageois: [{ id, en, fr }] }` ;
  `noterLettre(texte, entrees: string[], { cadeau }) -> { mots: [{ texte, debut, fin, reconnu, raison }], n, r, seuil, verdict: 'bonne'|'mauvaise'|'aucun', gain, tronque }` ;
  `lettresPour80(amitie: number, cadeau: boolean) -> number`.

- [ ] Step 1 : tests (FR/EN chargés depuis `data/ww/amitie.json`) : « Salut mon ami » bonne +3 / +5 ; EN « Hello my friend » bonne ; « Salut ami » mauvaise −3 ; « Salut » aucun 0 ; 5 mots charabia mauvaise ; un mot reconnu ×10 → r = 2, seuil 3, mauvaise ; « école » non reconnu ; « Salut mon ami » avec la liste EN ≠ résultat FR ; EN « I like you » r = 2 bonne ; « I I I » mauvaise −3 ; « Xmas is fun » : « xmas » non reconnu ; FR « W.C » non reconnu ; morts EN = [« I », « Xma »], FR = [« W.C »] ; lettre vide → aucun ; 140 caractères → tronque ; majuscules reconnues ; `lettresPour80(0,true)` = 16, `(0,false)` = 27, `(80,…)` = 0, `(-10,true)` = 18.
- [ ] Step 2 : lancer `node --test tests/lettres-ww.test.js` → échec (module absent).
- [ ] Step 3 : écrire le script (coupe à 3 caractères, casse gardée, doublons retirés, entrée avec majuscule → `mortes`) et le module.
- [ ] Step 4 : `node scripts/amitie-ww.js` puis `node --test tests/lettres-ww.test.js` → tout passe.

### Task 2: Amitié dans la sauvegarde

**Files:** Modify `src/renderer/lib/sauvegarde-ww.js` ; Test `tests/sauvegarde-ww.test.js`

**Interfaces:** Produces `amitieWW(octets) -> { joueurs: [{ numero, nom, id }], villageois: [{ place, id, souvenirs: [{ joueurId, nom, amitie, photo }] }] }` (places vides absentes).

- [ ] Step 1 : test sur une ville fabriquée : villageois place 0 id 5, souvenir du joueur 0xC977 amitié −20 photo non ; souvenir 2 amitié 90 photo oui ; place 1 vide (0xFF) absente.
- [ ] Step 2 : échec ; Step 3 : implémenter (offsets du spec) ; Step 4 : `npm test` passe.

### Task 3: Vue, menu, version

**Files:** Create `src/renderer/vues/amitie-ww.js` ; Modify `src/renderer/app.js`, `src/renderer/styles.css`, `package.json`, `NOUVEAUTES.md`, `package.json` script `donnees`.

- [ ] Vue : vérificateur (sélecteur de langue, case cadeau, surlignage, compteur /128, rappel « 2 mots = −3 », entrées mortes), calculateur, guide, bouton « Ouvrir ma sauvegarde » (`window.nook.lireSauvegarde(titre, 'ww')`).
- [ ] `npm test` passe (syntaxe comprise) ; lancer l'appli et regarder la page.
