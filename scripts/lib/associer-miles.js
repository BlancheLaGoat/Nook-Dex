// Association des lignes du wiki Animal Crossing FR (page « Miles Nook », exportée en TSV) aux succès du tableur ACNH.
// On n'utilise pas les noms (le français n'est pas une traduction mot à mot) : une ligne va au succès qui a le même
// nombre de paliers, les mêmes Miles et les mêmes objectifs ; à égalité, au plus proche dans l'ordre de la liste.
// Utilisé par scripts/miles-nook.js, testé par tests/miles-nook.test.js.

// « ? » = vide sur le wiki.
const valeur = t => {
  const v = String(t ?? '').trim();
  return v === '' || v === '?' ? null : v;
};
const nombre = t => (t != null && /^\d+$/.test(String(t).replace(/[\s  ,]/g, '')) ? Number(String(t).replace(/[\s  ,]/g, '')) : null);

// Lit le TSV : nom_fr, objectif_fr, description_fr, paliers « nombre|miles|titre primaire|titre secondaire ; … ».
// Une case marquée « (? sur le wiki) » compte comme « ? » (vide sur le wiki : le titre anglais sera affiché) ; c'est
// signalé dans « remarques ».
function lireFandom(texte) {
  const lignes = texte.replace(/^﻿/, '').split(/\r?\n/);
  const remarques = [];
  const rangs = [];
  lignes.slice(1).forEach((l, k) => {
    if (!l.trim()) return;
    const [nom, objectif, description, paliers = ''] = l.split('\t');
    const ligne = k + 1;
    // Note de travail en tête de description (« [ATTENTION : … — la bonne est celle-ci] ») : retirée, le texte est gardé.
    const desc = String(description ?? '').replace(/^\s*\[ATTENTION[^\]]*\]\s*/, '');
    if (desc !== String(description ?? '')) remarques.push(`ligne ${ligne} (${nom}) : note « [ATTENTION…] » retirée de la description (texte gardé tel quel)`);
    rangs.push({
      ligne,
      nom: valeur(nom),
      objectif: valeur(objectif),
      description: valeur(desc),
      paliers: paliers.split(' ; ').filter(p => p.trim()).map(p => {
        const [n, m, prim, sec] = p.split('|').map(x => {
          const brut = String(x ?? '').trim();
          if (/\(\? sur le wiki\)\s*$/.test(brut)) {
            remarques.push(`ligne ${ligne} (${nom}) : « ${brut} » compté comme « ? » (titre anglais affiché)`);
            return null;
          }
          return valeur(brut);
        });
        return { nombre: n, miles: nombre(m), primaire: prim, secondaire: sec };
      }),
    });
  });
  return { rangs, remarques };
}

// Ressemblance entre une ligne du wiki et un succès du tableur (null = impossible : pas le même nombre de paliers,
// ou ni les Miles ni les objectifs connus ne collent).
function ressemblance(rang, succes) {
  if (rang.paliers.length !== succes.paliers.length) return null;
  let milesConnus = 0, milesEgaux = 0, nombresConnus = 0, nombresEgaux = 0;
  rang.paliers.forEach((p, i) => {
    const s = succes.paliers[i];
    if (p.miles != null) { milesConnus++; if (p.miles === s.miles) milesEgaux++; }
    const n = nombre(p.nombre);
    if (n != null) { nombresConnus++; if (n === s.objectif) nombresEgaux++; }
  });
  const okMiles = milesConnus > 0 && milesEgaux === milesConnus;
  const okNombres = nombresConnus > 0 && nombresEgaux === nombresConnus;
  if (!okMiles && !okNombres) return null;
  return (okMiles ? 2 : 0) + (okNombres ? 2 : 0) + (milesEgaux + nombresEgaux) / 100;
}

// succesListe : [{ numero, nomEn, paliers: [{ objectif, miles }] }] dans l'ordre du jeu.
// Renvoie { paires: Map(numero → rang), nonAssocies: [rang], sansLigne: [succès], ecarts: [texte] }.
function associer(rangs, succesListe) {
  const paires = new Map();
  const libres = new Set(succesListe.map(s => s.numero));
  const nonAssocies = [];
  // 1) Le wiki suit l'ordre du jeu : la ligne k va au succès k si ses paliers et ses Miles sont compatibles. Indispensable
  //    pour les nombreux succès à un seul palier (objectif 1, 300 Miles) que les chiffres seuls ne distinguent pas.
  const pris = new Set();
  rangs.forEach((r, k) => {
    const s = succesListe[k];
    if (s && ressemblance(r, s) != null) { paires.set(s.numero, r); libres.delete(s.numero); pris.add(k); }
  });
  // 2) Les autres lignes : les plus sûres d'abord (Miles et objectifs identiques), puis les autres.
  const candidats = rangs.map((r, k) => {
    const notes = succesListe.map((s, j) => ({ s, j, note: ressemblance(r, s) })).filter(x => x.note != null);
    return { r, k, notes };
  }).filter(c => !pris.has(c.k));
  const meilleure = c => Math.max(-1, ...c.notes.filter(x => libres.has(x.s.numero)).map(x => x.note));
  const restants = [...candidats];
  while (restants.length) {
    restants.sort((a, b) => meilleure(b) - meilleure(a) || a.k - b.k);
    const c = restants.shift();
    const possibles = c.notes.filter(x => libres.has(x.s.numero));
    if (!possibles.length) { nonAssocies.push(c.r); continue; }
    const top = Math.max(...possibles.map(x => x.note));
    const choix = possibles.filter(x => x.note === top).sort((a, b) => Math.abs(a.j - c.k) - Math.abs(b.j - c.k))[0];
    paires.set(choix.s.numero, c.r);
    libres.delete(choix.s.numero);
  }
  const ecarts = [];
  for (const s of succesListe) {
    const r = paires.get(s.numero);
    if (!r) continue;
    r.paliers.forEach((p, i) => {
      const t = s.paliers[i];
      const n = nombre(p.nombre);
      if (n != null && n !== t.objectif) ecarts.push(`${s.nomEn} / ${r.nom}, palier ${i + 1} : objectif wiki ${n}, tableur ${t.objectif}`);
      if (p.miles != null && p.miles !== t.miles) ecarts.push(`${s.nomEn} / ${r.nom}, palier ${i + 1} : Miles wiki ${p.miles}, tableur ${t.miles}`);
    });
  }
  const sansLigne = succesListe.filter(s => !paires.has(s.numero));
  return { paires, nonAssocies, sansLigne, ecarts };
}

module.exports = { lireFandom, associer, ressemblance };
