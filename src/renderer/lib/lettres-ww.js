// Notation d'une lettre envoyée à un villageois de Wild World, comme le code du jeu (ROM européenne ADMP).
// Les listes de mots sont dans data/ww/amitie.json (scripts/amitie-ww.js) : une par langue de la console.
//
//  1. le jeu ne lit que le corps de la lettre, 128 octets au plus (1 octet par caractère dans le jeu) ;
//  2. il le met en minuscules et le découpe en mots (espaces, retours à la ligne, ponctuation) ;
//  3. un mot est reconnu si ses 3 premiers caractères sont une entrée de la liste (une entrée de 2 lettres ne reconnaît
//     que ce mot exact) ; un mot qui ne commence pas par une lettre de a à z ne l'est jamais. Comparaison caractère par
//     caractère, sans ignorer la casse : une entrée qui contient une majuscule (« I », « Xma ») ne reconnaît rien ;
//  4. une même entrée compte au plus 2 fois par lettre ;
//  5. N mots, R reconnus : N ≥ 3 et R ≥ ceil(N / 4) -> bonne (+3, +5 avec un objet joint) ; sinon N ≥ 2 -> mauvaise
//     (−3) ; sinon aucun effet.
//
// Ce fichier ne fait que des calculs (pas d'affichage).

export const LONGUEUR_MAX = 128;
export const OBJECTIF_PHOTO = 80;
export const GAINS = { bonne: 3, bonneCadeau: 5, mauvaise: -3, aucun: 0 };
const MAX_PAR_ENTREE = 2;
// Séparateurs : espaces (retours à la ligne compris) et ponctuation. Les chiffres et symboles restent dans le mot.
const MOT = /[^\s\p{P}]+/gu;

// entrees : tableau ou Set de la langue choisie. Rend chaque mot avec sa place dans le texte (pour le surligner) :
// raison = 'reconnu' | 'inconnu' | 'debut' (ne commence pas par a-z) | 'max2' (entrée déjà comptée 2 fois).
export function noterLettre(texte, entrees, { cadeau = false } = {}) {
  const liste = entrees instanceof Set ? entrees : new Set(entrees);
  const caracteres = [...(texte || '')];
  const tronque = caracteres.length > LONGUEUR_MAX;
  const corps = caracteres.slice(0, LONGUEUR_MAX).join('');
  const comptes = new Map();
  const mots = [...corps.matchAll(MOT)].map(m => {
    const mot = m[0].toLowerCase();
    const lettres = [...mot];
    const base = { texte: m[0], debut: m.index, fin: m.index + m[0].length };
    if (!/^[a-z]$/.test(lettres[0])) return { ...base, reconnu: false, raison: 'debut' };
    const cle = lettres.length <= 2 ? mot : lettres.slice(0, 3).join('');
    if (!liste.has(cle)) return { ...base, reconnu: false, raison: 'inconnu' };
    const deja = comptes.get(cle) || 0;
    comptes.set(cle, deja + 1);
    if (deja >= MAX_PAR_ENTREE) return { ...base, reconnu: false, raison: 'max2', entree: cle };
    return { ...base, reconnu: true, raison: 'reconnu', entree: cle };
  });
  const n = mots.length, r = mots.filter(m => m.reconnu).length;
  const seuil = Math.ceil(n / 4);
  const verdict = n >= 3 && r >= seuil ? 'bonne' : n >= 2 ? 'mauvaise' : 'aucun';
  const gain = verdict === 'bonne' ? (cadeau ? GAINS.bonneCadeau : GAINS.bonne) : GAINS[verdict];
  return { mots, n, r, seuil, verdict, gain, tronque, longueur: Math.min(caracteres.length, LONGUEUR_MAX) };
}

// Nombre de bonnes lettres pour passer de l'amitié donnée à 80 (photo possible).
export function lettresPour80(amitie, cadeau) {
  const a = Math.max(-128, Math.min(127, Math.trunc(Number(amitie) || 0)));
  if (a >= OBJECTIF_PHOTO) return 0;
  return Math.ceil((OBJECTIF_PHOTO - a) / (cadeau ? GAINS.bonneCadeau : GAINS.bonne));
}
