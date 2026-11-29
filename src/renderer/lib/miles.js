// Succès Miles Nook de New Horizons (écran Succès) : où en est chaque succès, total des Miles et titres débloqués.
//
// Les succès sont décrits dans data/nh/miles-nook.json (scripts/miles-nook.js). La progression est gardée comme une
// coche du profil, une par succès : elements["miles-nook:<id interne>"] = { obtenu: true, palier, valeur?, le }
//   palier : nombre de paliers atteints (0…n), coché à la main ; valeur : compteur facultatif (« 312 poissons »).
// Une coche se synchronise toute seule, et un appareil qui ne connaît pas encore les succès la garde telle quelle.
// L'identifiant interne du jeu (« CatchFish »…) servira à cocher automatiquement depuis la sauvegarde, plus tard.
//
// Ce fichier ne fait que des calculs (pas d'affichage) : il est testé par tests/miles-nook.test.js.

export const CATEGORIE = 'miles-nook';
const VALEUR_MAX = 1e9;
const aujourdhui = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const cleSucces = def => `${CATEGORIE}:${def.id}`;

// État d'un succès : paliers atteints, prochain palier, et avance du compteur s'il est connu.
export function etatSucces(def, element) {
  const n = def.paliers.length;
  const palier = Math.max(0, Math.min(n, Math.trunc(Number(element && element.palier) || 0)));
  const valeur = element && Number.isFinite(element.valeur) ? element.valeur : null;
  const prochain = palier < n ? def.paliers[palier] : null;
  const avance = prochain && valeur !== null && prochain.objectif > 0 ? Math.min(1, valeur / prochain.objectif) : null;
  const manque = prochain && valeur !== null ? Math.max(0, prochain.objectif - valeur) : null;
  return { def, palier, valeur, prochain, avance, manque, termine: palier === n };
}

// Nettoie une coche : null s'il n'y reste rien (ni palier, ni compteur).
function ranger(palier, valeur, le) {
  if (!palier && valeur == null) return null;
  return { obtenu: true, palier, ...(valeur != null ? { valeur } : {}), le };
}

// Cocher le palier n (1…) ; recliquer le palier déjà atteint redescend d'un cran.
export function cocherPalierMiles(element, def, n, date = new Date()) {
  const actuel = etatSucces(def, element).palier;
  const palier = actuel === n ? n - 1 : n;
  const valeur = element && Number.isFinite(element.valeur) ? element.valeur : null;
  return ranger(palier, valeur, (element && element.le) || aujourdhui(date));
}

// Compteur tapé à la main : nombre entier accepté, vide = on l'efface, autre chose = refusé (rien ne change).
export function compteurMiles(element, texte, date = new Date()) {
  const t = String(texte ?? '').trim().replace(/[\s  ]/g, '');
  const palier = (element && Math.trunc(Number(element.palier) || 0)) || 0;
  if (t === '') return ranger(palier, null, (element && element.le) || aujourdhui(date));
  if (!/^\d+$/.test(t) || Number(t) > VALEUR_MAX) return element;
  return ranger(palier, Number(t), (element && element.le) || aujourdhui(date));
}

// Bilan du profil : Miles gagnés (paliers cochés), titres de passeport débloqués, succès terminés, paliers atteints.
export function bilanMiles(defs, profil) {
  const elements = (profil && profil.elements) || {};
  let miles = 0, termines = 0, paliers = 0;
  const titres = [], titresAffiches = [];
  for (const def of defs) {
    const e = etatSucces(def, elements[cleSucces(def)]);
    for (const p of def.paliers.slice(0, e.palier)) {
      miles += p.miles;
      titres.push(...p.titres);
      // Titre du palier tel qu'on l'affiche : en français (début, fin) s'il est connu, sinon les mots anglais.
      if (p.titres.length || p.titresFr) titresAffiches.push({ mots: p.titresFr || p.titres, anglais: p.titres.join(' · '), fr: !!p.titresFr });
    }
    paliers += e.palier;
    if (e.termine) termines++;
  }
  return { miles, titres: [...new Set(titres)], titresAffiches, termines, paliers };
}
