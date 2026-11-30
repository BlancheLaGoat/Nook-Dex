// Écran « Feng shui » (tous les jeux) : une pièce vue de dessus avec ses zones, des objets à poser, déplacer
// (souris ou doigt), tourner et enlever, et le résultat du moteur en direct (lib/fengshui/index.js).
// Les pièces sont enregistrées dans le profil, une coche par pièce (voir lib/fengshui/simulateur.js).
import { h, vider, image } from '../lib/dom.js';
import { etat, donneesCategorie, planifierSauvegarde, surChangement } from '../lib/etat.js';
import { calculer, calculerMaison, grilleZones, REGLES, NOMS_COULEURS, empreinte, DESTINS } from '../lib/fengshui/index.js';
import {
  construireCatalogue, estUtile, pairesDe, taillesPiece, bornerPieceNh, NH_MIN, NH_MAX, peutPoser, poserSur, deplacer,
  premierePlaceLibre, versMoteur, remplirAuto, nouvellePiece, nouvelUid, elementDePiece, listerPieces, CATEGORIE,
  murDeObjet, peutChoisirMurNord, peutAjouterPiece, MAX_PIECES,
} from '../lib/fengshui/simulateur.js';
import { lancerBulles, premiereVisite } from './fengshui-aide.js';

const CATEGORIES_POSABLES = ['meubles', 'tapis', 'gyroides', 'fossiles', 'art', 'outils', 'vetements', 'kk', 'photos', 'posters', 'poissons'];
const JEUX_PIECE_PRINCIPALE = ['gc', 'ww', 'cf', 'nl'];
// Jeux où les objets posés sur une table comptent avec certitude (Nookipedia pour City Folk, code du jeu pour la GameCube et Wild World).
const JEUX_TABLE_VERIFIEE = ['cf', 'gc', 'ww'];
const MAX_LISTE = 60;
const AUTRES_COULEURS = { white: 'blanc', black: 'noir', gray: 'gris', brown: 'marron', beige: 'beige', blue: 'bleu', aqua: 'turquoise', pink: 'rose', purple: 'violet', colorful: 'multicolore', neutral: 'neutre' };
const sansAccents = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const nomCouleur = c => NOMS_COULEURS[c] || AUTRES_COULEURS[c] || c;
const texteCouleurs = paire => paire.map(nomCouleur).join(' + ');
// Nombre signé, à la française : « +4 », « −2,5 », « 0 ».
const signe = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${String(Math.abs(n)).replace('.', ',')}`;

// Choix gardés le temps de la session (pièce affichée par jeu, recherche).
const choix = { piece: {}, recherche: '', utiles: true, catalogue: false, destin: 'aucune' };

// Flèche « ↓ » tournée vers le mur où l'objet mural est accroché.
const ROTATION_MUR = { sud: 0, ouest: 90, nord: 180, est: 270 };

const pastilleCouleur = c => h('span', { class: `fs-pastille fs-${c}`, title: nomCouleur(c) });

// ouvrirAide : affiche la page « Comment ça marche ? ».
export async function afficherFengShui(conteneur, jeu, ouvrirAide) {
  const regle = REGLES[jeu.id];
  const categories = CATEGORIES_POSABLES.filter(c => jeu.categories.some(x => x.id === c));
  const [fengshui, ...listes] = await Promise.all([donneesCategorie(jeu.id, 'fengshui'), ...categories.map(c => donneesCategorie(jeu.id, c))]);
  const catalogue = construireCatalogue(fengshui, Object.fromEntries(categories.map((c, i) => [c, listes[i]])));
  const fiches = Object.fromEntries(catalogue.map(f => [f.cle, f]));

  let selection = null;
  let message = '';
  let minuterieMessage = null;
  let courante = null;
  let retirerBulles = null;
  const bulles = () => { if (retirerBulles) retirerBulles(); retirerBulles = lancerBulles(conteneur); };

  // ---------------------------------------------------------------- Pièces enregistrées
  const piecesDuJeu = () => listerPieces(etat.profil).filter(p => p.jeu === jeu.id);
  function charger() {
    const liste = piecesDuJeu();
    courante = liste.find(p => p.id === choix.piece[jeu.id]) || liste[0] || null;
    if (!courante) { courante = nouvellePiece(jeu.id); enregistrer(); }
    choix.piece[jeu.id] = courante.id;
  }
  function enregistrer() {
    const k = `${CATEGORIE}:${courante.id}`;
    etat.profil.elements[k] = elementDePiece(courante, (etat.profil.elements[k] || {}).le || aujourdhui());
    planifierSauvegarde();
  }
  // Un objet dont la fiche a disparu (données mises à jour) n'est pas affiché, mais reste dans la pièce enregistrée.
  const objetsConnus = () => courante.objets.filter(o => fiches[o.cle]);

  function montrer(texte) {
    message = texte;
    clearTimeout(minuterieMessage);
    minuterieMessage = setTimeout(() => { message = ''; const z = conteneur.querySelector('.fs-message'); if (z) z.textContent = ''; }, 7000);
    const z = conteneur.querySelector('.fs-message');
    if (z) z.textContent = texte;
  }
  // Pastille « ? » : explication au survol, et au toucher dans la zone de message.
  const marqueVerif = textes => (textes && textes.length
    ? h('button', { class: 'fs-verif', type: 'button', title: `À vérifier : ${textes.join(' ')}`, 'aria-label': 'À vérifier',
      onclick: e => { e.stopPropagation(); montrer(`À vérifier : ${textes.join(' ')}`); } }, '?')
    : null);

  // ---------------------------------------------------------------- Actions
  const modifier = (f, garderSelection = true) => { f(); enregistrer(); if (!garderSelection) selection = null; dessiner(); };

  function poser(f) {
    const o = { uid: nouvelUid(), cle: f.cle, x: 0, y: 0, rotation: 0, couleurs: pairesDe(f)[0] };
    const place = premierePlaceLibre(courante.piece, objetsConnus(), fiches, o, jeu.id);
    if (!place) { montrer('Plus de place dans la pièce pour cet objet.'); return; }
    modifier(() => { courante.objets.push(poserSur(objetsConnus(), fiches, place)); selection = place.uid; });
    montrer(`${f.nom} est posé : fais-le glisser à sa place.`);
  }

  function deplacerVers(uid, x, y) {
    const o = courante.objets.find(p => p.uid === uid);
    if (!o) return;
    // Ce qui est posé sur l'objet (s'il est une table) bouge avec lui : on le laisse de côté pour la vérification.
    const autres = objetsConnus().filter(p => p.sur !== uid);
    const cand = poserSur(autres, fiches, { ...o, x, y });
    const verif = peutPoser(courante.piece, autres, fiches, cand, jeu.id);
    if (!verif.ok) { montrer(verif.raison); dessiner(); return; }
    modifier(() => { courante.objets = deplacer(courante.objets, uid, x, y).map(p => (p.uid === uid ? cand : p)); });
  }

  function tourner(uid) {
    const o = courante.objets.find(p => p.uid === uid);
    const cand = { ...o, rotation: ((o.rotation || 0) + 90) % 360 };
    const verif = peutPoser(courante.piece, objetsConnus(), fiches, cand, jeu.id);
    if (!verif.ok) { montrer(`Impossible de le tourner ici : ${verif.raison}`); return; }
    modifier(() => { courante.objets = courante.objets.map(p => (p.uid === uid ? cand : p)); });
  }

  const enlever = uid => modifier(() => { courante.objets = courante.objets.filter(p => p.uid !== uid && p.sur !== uid); }, false);

  function changerPiece(modifs) {
    const nouvelle = { ...courante.piece, ...modifs };
    const tient = o => !fiches[o.cle] || peutPoser(nouvelle, [], fiches, { ...o, sur: undefined }, jeu.id).ok;
    const dehors = courante.objets.filter(o => !tient(o)).length;
    modifier(() => { courante.piece = nouvelle; courante.objets = courante.objets.filter(tient); });
    if (dehors) montrer(`${dehors} objet${dehors > 1 ? 's' : ''} ne tenai${dehors > 1 ? 'ent' : 't'} plus dans la pièce : enlevé${dehors > 1 ? 's' : ''}.`);
  }

  // ---------------------------------------------------------------- Plan de la pièce
  function plan(res) {
    const { largeur: L, profondeur: P } = courante.piece;
    // GameCube : dans la petite pièce, la zone n'a qu'une rangée pour les objets d'une case (dessinée ainsi).
    const bande = regle.bande ? regle.bande(courante.piece) : undefined;
    const zones = grilleZones(courante.piece, { orange: !!regle.orange, bande });
    const grille = h('div', { class: 'fs-grille', style: { aspectRatio: `${L} / ${P}`, gridTemplateColumns: `repeat(${L}, 1fr)`, gridTemplateRows: `repeat(${P}, 1fr)` } },
      zones.flatMap(ligne => ligne.map(z => h('div', { class: `fs-case${z.length ? ` fs-z-${[...z].sort().join('-')}` : ''}` }))));
    const parId = Object.fromEntries(res.objets.map(r => [r.id, r]));
    // Les tables d'abord, ce qui est posé dessus ensuite (au-dessus).
    for (const o of [...objetsConnus()].sort((a, b) => Number(!!a.sur) - Number(!!b.sur))) {
      const f = fiches[o.cle];
      const r = parId[o.uid] || { compte: false, raison: '', aVerifier: [] };
      const { l, p } = empreinte({ taille: f.t, rotation: o.rotation });
      const verifs = [...(r.aVerifier || []), ...(o.sur && !JEUX_TABLE_VERIFIEE.includes(jeu.id) ? ['Objet posé sur une table : compté comme la case de la table (règle de City Folk).'] : [])];
      const el = h('div', {
        class: `fs-objet ${r.compte ? 'ok' : 'ko'}${o.uid === selection ? ' choisi' : ''}${f.mural ? ' mural' : ''}${o.sur ? ' sur' : ''}`,
        style: { left: `${(o.x / L) * 100}%`, top: `${(o.y / P) * 100}%`, width: `${(l / L) * 100}%`, height: `${(p / P) * 100}%` },
        title: `${f.nom} : ${r.raison}${verifs.length ? `\nÀ vérifier : ${verifs.join(' ')}` : ''}`,
        dataset: { uid: o.uid },
      },
      image(f.image, f.nom, 'fs-image'),
      h('span', { class: 'fs-fleche', style: { transform: `rotate(${f.mural ? ROTATION_MUR[murDeObjet(courante.piece, o, jeu.id)] : o.rotation || 0}deg)` }, 'aria-hidden': 'true' }, '↓'),
      verifs.length ? h('span', { class: 'fs-verif-mini', 'aria-hidden': 'true' }, '?') : null);
      brancherGlisser(el, o, grille);
      grille.append(el);
    }
    const etiquette = (cls, t) => h('div', { class: `fs-cardinal ${cls}` }, t);
    return h('div', { class: 'fs-plan' },
      etiquette('n', 'Nord'),
      h('div', { class: 'fs-plan-milieu' }, etiquette('o', 'O'), grille, etiquette('e', 'E')),
      etiquette('s', 'Sud'),
      bande === 1 ? h('p', { class: 'aide fs-note-zone' }, 'Petite pièce : la zone a 1 rangée pour les objets d’une case (dessinée), 2 rangées pour les plus grands.') : null);
  }

  // Glisser-déposer à la souris ou au doigt (Pointer Events). Un appui sans mouvement = choisir l'objet.
  function brancherGlisser(el, o, grille) {
    el.addEventListener('pointerdown', e => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
      const depart = { x: e.clientX, y: e.clientY };
      let glisse = false;
      const bouger = ev => {
        const dx = ev.clientX - depart.x, dy = ev.clientY - depart.y;
        if (!glisse && Math.hypot(dx, dy) < 6) return;
        glisse = true;
        el.classList.add('glisse');
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      const finir = ev => {
        el.removeEventListener('pointermove', bouger);
        el.removeEventListener('pointerup', finir);
        el.removeEventListener('pointercancel', finir);
        if (!glisse) { selection = o.uid === selection ? null : o.uid; dessiner(); return; }
        selection = o.uid;
        const tailleCase = grille.getBoundingClientRect().width / courante.piece.largeur;
        const x = Math.round(o.x + (ev.clientX - depart.x) / tailleCase);
        const y = Math.round(o.y + (ev.clientY - depart.y) / tailleCase);
        if (ev.type === 'pointercancel' || (x === o.x && y === o.y)) { dessiner(); return; }
        deplacerVers(o.uid, x, y);
      };
      el.addEventListener('pointermove', bouger);
      el.addEventListener('pointerup', finir);
      el.addEventListener('pointercancel', finir);
    });
  }

  // ---------------------------------------------------------------- Objet choisi
  function outilObjet(res) {
    const o = selection && courante.objets.find(p => p.uid === selection);
    if (!o || !fiches[o.cle]) return h('p', { class: 'aide fs-outil vide' }, 'Touche un objet pour voir pourquoi il compte ou non. Fais-le glisser pour le déplacer.');
    const f = fiches[o.cle];
    const r = res.objets.find(x => x.id === o.uid) || {};
    const paires = pairesDe(f);
    return h('div', { class: `fs-outil ${r.compte ? 'ok' : 'ko'}` },
      h('div', { class: 'fs-outil-titre' }, image(f.image, '', 'fs-vignette'),
        h('div', {}, h('strong', {}, f.nom), h('div', { class: 'aide' }, `${f.t || '1x1'}${f.mural ? ' · mural' : ''}${f.table ? ' · table' : ''}${o.sur ? ' · posé sur une table' : ''}`))),
      h('p', { class: 'fs-raison' }, r.compte ? '✔ ' : '✖ ', r.raison || ''),
      (r.aVerifier || []).length ? h('p', { class: 'note verifier' }, '? À vérifier : ', r.aVerifier.join(' ')) : null,
      paires.length > 1 ? h('label', { class: 'fs-variante' }, 'Couleurs de ta variante : ',
        h('select', { onchange: e => modifier(() => { courante.objets = courante.objets.map(p => (p.uid === o.uid ? { ...p, couleurs: paires[Number(e.target.value)] } : p)); }) },
          paires.map((pa, i) => h('option', { value: i, selected: JSON.stringify(pa) === JSON.stringify(o.couleurs) }, texteCouleurs(pa))))) : null,
      f.mural ? h('p', { class: 'aide' }, `Accroché au mur ${murDeObjet(courante.piece, o, jeu.id)}.`) : null,
      h('div', { class: 'fs-outil-boutons' },
        f.mural ? null : h('button', { class: 'bouton petit', onclick: () => tourner(o.uid) }, '↻ Tourner'),
        f.mural && peutChoisirMurNord(courante.piece, o, fiches) ? h('button', { class: 'bouton petit', onclick: () => modifier(() => {
          courante.objets = courante.objets.map(p => (p.uid === o.uid ? { ...p, mur: murDeObjet(courante.piece, o, jeu.id) === 'nord' ? undefined : 'nord' } : p));
        }) }, murDeObjet(courante.piece, o, jeu.id) === 'nord' ? `Accrocher au mur ${murDeObjet(courante.piece, { ...o, mur: undefined }, jeu.id)}` : 'Accrocher au mur nord') : null,
        h('button', { class: 'bouton petit', onclick: () => enlever(o.uid) }, '🗑 Enlever'),
        h('button', { class: 'bouton petit', onclick: () => { selection = null; dessiner(); } }, 'Fermer')));
  }

  // ---------------------------------------------------------------- Toute la maison (GameCube, Wild World)
  // Les pièces enregistrées de ce jeu cochées « Compter dans la maison » sont additionnées, comme le fait le jeu.
  function blocMaison() {
    if (!regle.toutesLesPieces) return null;
    const comptees = piecesDuJeu().filter(p => p.piece.maison !== false);
    const m = calculerMaison(jeu.id, comptees.map(p => ({ piece: p.piece, objets: versMoteur(p.piece, p.objets.filter(o => fiches[o.cle]), fiches, jeu.id) })),
      { destin: choix.destin });
    const lignes = [h('h3', {}, 'Toute la maison'),
      h('p', { class: 'aide' }, `${m.pieces} pièce${m.pieces > 1 ? 's' : ''} comptée${m.pieces > 1 ? 's' : ''} : ${comptees.map(p => p.nom).join(', ') || 'aucune'}.`)];
    if (courante.piece.maison === false) lignes.push(h('p', { class: 'note' }, 'Cette pièce n’est pas comptée dans la maison.'));
    if (regle.maxPieces && m.pieces > regle.maxPieces) lignes.push(h('p', { class: 'note verifier' }, `La maison n’a que ${regle.maxPieces} pièces dans ce jeu : décoche « Compter dans la maison » sur les pièces en trop (variantes).`));
    if (jeu.id === 'gc') {
      lignes.push(h('p', {}, `Feng shui : argent ${signe(m.argent)} · objets ${signe(m.objets)}`, h('span', { class: 'aide' }, ' (20 au maximum)')));
      if (m.objetsBrut > 40) lignes.push(h('p', { class: 'aide' }, `La chance objets du feng shui est plafonnée : ${String(m.objetsBrut / 2).replace('.', ',')} avant le plafond.`));
      // Prédiction de Katrina : ajoutée avant les bornes du jeu (m_private.c).
      lignes.push(h('label', { class: 'fs-destin' }, 'Prédiction de Katrina : ',
        h('select', { onchange: e => { choix.destin = e.target.value; dessiner(); } },
          DESTINS.map(([v, t]) => h('option', { value: v, selected: v === m.destin }, t)))));
      lignes.push(h('p', {}, h('strong', {}, `Chance lue par le jeu : argent ${signe(m.lue.argent)} · objets ${signe(m.lue.objets)}`)),
        h('p', { class: 'aide' }, 'Avec la prédiction de Katrina, puis les bornes du jeu : argent −80 au moins, objets entre −30 et 50.'),
        h('h3', {}, 'Ce que ça change (toute la maison)'),
        h('ul', { class: 'fs-effets' }, m.effets.map(e => h('li', { title: `Source : ${e.source} (ac-decomp)` }, pastilleCouleur(e.couleur), ' ', e.texte))));
    }
    if (jeu.id === 'ww') {
      lignes.push(h('div', { class: 'fs-points' }, regle.couleurs.map(c => h('span', { class: 'fs-point' }, pastilleCouleur(c), ` ${nomCouleur(c)} : `, h('strong', {}, String(m.totaux[c]))))));
      // QUIRK du jeu : chaque total de la maison est un octet, il repart à 0 après 255.
      for (const c of m.debordement) {
        lignes.push(h('p', { class: 'note verifier' }, `⚠ ${nomCouleur(c)} : ${m.sommes[c]} au total, mais le jeu garde ce nombre sur un octet : au-delà de 255, il repart à 0. Le jeu compte donc ${m.totaux[c]}.`));
      }
      lignes.push(h('h3', {}, 'Ce que ça change (toute la maison)'),
        h('ul', { class: 'fs-effets' }, m.effets.filter(e => e.texte).map(e => h('li', { title: `Source : ${e.source} (acww-decomp)` }, pastilleCouleur(e.couleur), ' ', e.texte))));
    }
    return h('div', { class: 'fs-maison' }, lignes);
  }

  // ---------------------------------------------------------------- Résultats
  function resultats(res) {
    const blocs = [h('h2', {}, 'Résultat')];
    if (jeu.id === 'nh') {
      const n = Object.values(res.murs).filter(Boolean).length;
      blocs.push(
        h('p', { class: 'fs-grand' }, `${n} / 3 murs validés`),
        h('ul', { class: 'fs-murs' }, [['ouest', 'yellow'], ['est', 'red'], ['sud', 'green']].map(([mur, c]) =>
          h('li', { class: res.murs[mur] ? 'ok' : '' }, pastilleCouleur(c), ` Mur ${mur} (${nomCouleur(c)}) : ${res.murs[mur] ? 'validé ✔' : 'pas encore'}`))),
        h('p', {}, h('strong', {}, `Bonus HHA : ${res.hha.points} pts`), ' ', h('span', { class: 'aide' }, '(500 / 1 000 / 1 500)'), ' ', marqueVerif(res.hha.aVerifier)),
        h('p', { class: 'aide' }, 'Dans New Horizons, le feng shui ne change pas la chance : il ne rapporte que des points HHA.'));
    } else {
      blocs.push(h('div', { class: 'fs-points' }, regle.couleurs.map(c => h('span', { class: 'fs-point' }, pastilleCouleur(c), ` ${nomCouleur(c)} : `, h('strong', {}, String(res.points[c] || 0))))));
      blocs.push(h('p', {}, h('strong', {}, res.hha.points === null ? 'Bonus HRA : non indiqué pour ce jeu' : `Bonus HHA : ${res.hha.points} pts`),
        res.hha.points !== null ? h('span', { class: 'aide' }, ` (${res.hha.detail})`) : null, ' ', marqueVerif(res.hha.aVerifier)));
      if (!res.chance) blocs.push(h('p', { class: 'note' }, 'Pièce secondaire : pas de chance (seule la pièce principale compte).'));
      else if (jeu.id === 'gc') blocs.push(h('p', {}, `Cette pièce : argent ${signe(res.chance.argent)} · objets ${signe(res.chance.objetsBrut / 2)}`));
      else if (jeu.id === 'cf') blocs.push(h('p', {}, `Rocher à clochettes : ${res.chance.huitiemeSac ? '8e sac débloqué ✔' : `8e sac à partir de 73 jaunes (encore ${73 - (res.points.yellow || 0)})`}`));
      const maison = blocMaison();
      if (maison) blocs.push(maison);
      if (res.effets.length) {
        blocs.push(h('h3', {}, 'Ce que ça change'), h('ul', { class: 'fs-effets' }, res.effets.map(e => h('li', {}, pastilleCouleur(e.couleur), ' ', e.texte, ' ',
          e.aVerifier ? marqueVerif(['les sources ne sont pas d’accord sur cet effet, ou une seule le donne (voir « Règles à vérifier »).']) : null))));
      }
    }
    blocs.push(h('details', { class: 'fs-regles' }, h('summary', {}, `Règles à vérifier (${regle.aVerifier.length})`),
      h('ul', {}, regle.aVerifier.map(t => h('li', {}, t))),
      h('p', { class: 'aide' }, 'Sources : ', regle.sources.map((s, i) => [i ? ' · ' : '',
        h('a', { href: s.url, onclick: e => { e.preventDefault(); window.nook.ouvrirLien(s.url); } }, s.nom)]))));
    return h('div', { class: 'fs-resultats carte' }, blocs);
  }

  // ---------------------------------------------------------------- Barre de la pièce
  function barre() {
    const liste = piecesDuJeu();
    const p = courante.piece;
    const tailles = taillesPiece(jeu.id);
    const plage = Array.from({ length: NH_MAX - NH_MIN + 1 }, (_, i) => NH_MIN + i);
    return h('div', { class: 'fs-barres' },
      h('div', { class: 'fs-barre' },
        h('label', {}, 'Pièce : ', h('select', { onchange: e => { choix.piece[jeu.id] = e.target.value; selection = null; charger(); dessiner(); } },
          liste.map(x => h('option', { value: x.id, selected: x.id === courante.id }, x.nom)))),
        h('input', { class: 'fs-nom', type: 'text', value: courante.nom, maxlength: 40, 'aria-label': 'Nom de la pièce',
          onchange: e => modifier(() => { courante.nom = e.target.value.trim() || 'Ma pièce'; }) }),
        h('button', { class: 'bouton petit', onclick: () => {
          if (!peutAjouterPiece(etat.profil)) { montrer(`Tu as déjà ${MAX_PIECES} pièces enregistrées dans ce profil : supprimes-en une pour en créer une nouvelle.`); return; }
          courante = nouvellePiece(jeu.id, `Pièce ${liste.length + 1}`); choix.piece[jeu.id] = courante.id; selection = null; enregistrer(); dessiner();
        } }, '+ Nouvelle pièce'),
        liste.length > 1 ? h('button', { class: 'bouton petit', onclick: () => {
          if (!window.confirm(`Supprimer la pièce « ${courante.nom} » ?`)) return;
          delete etat.profil.elements[`${CATEGORIE}:${courante.id}`];
          planifierSauvegarde(); choix.piece[jeu.id] = null; selection = null; charger(); dessiner();
        } }, 'Supprimer') : null),
      h('div', { class: 'fs-barre' },
        tailles
          ? h('label', {}, 'Taille : ', h('select', { onchange: e => changerPiece({ largeur: Number(e.target.value), profondeur: Number(e.target.value) }) },
            tailles.map(n => h('option', { value: n, selected: p.largeur === n }, `${n} × ${n}`))))
          : h('span', { class: 'fs-taille-nh' }, 'Taille : ',
            h('select', { 'aria-label': 'Largeur (ouest-est)', onchange: e => changerPiece(bornerPieceNh({ ...p, largeur: e.target.value })) }, plage.map(n => h('option', { value: n, selected: p.largeur === n }, String(n)))),
            ' × ',
            h('select', { 'aria-label': 'Profondeur (nord-sud)', onchange: e => changerPiece(bornerPieceNh({ ...p, profondeur: e.target.value })) }, plage.map(n => h('option', { value: n, selected: p.profondeur === n }, String(n))))),
        regle.toutesLesPieces ? h('label', { class: 'fs-case-maison' }, h('input', { type: 'checkbox', checked: p.maison !== false,
          onchange: e => modifier(() => { courante.piece = { ...courante.piece, maison: e.target.checked }; }) }), ' Compter dans la maison') : null,
        JEUX_PIECE_PRINCIPALE.includes(jeu.id) && !regle.toutesLesPieces ? h('select', { 'aria-label': 'Pièce principale ou secondaire', onchange: e => modifier(() => { courante.piece = { ...courante.piece, principale: e.target.value === 'oui' }; }) },
          h('option', { value: 'oui', selected: p.principale }, 'Pièce principale'), h('option', { value: 'non', selected: !p.principale }, 'Pièce secondaire')) : null,
        h('button', { class: 'bouton petit principal', disabled: !objetsConnus().length, onclick: () => {
          modifier(() => { courante.objets = [...remplirAuto(jeu.id, courante.piece, objetsConnus(), fiches), ...courante.objets.filter(o => !fiches[o.cle])]; }, false);
          montrer('Disposition proposée avec les objets de la pièce. Tu peux encore les déplacer.');
        } }, '✨ Remplir automatiquement'),
        h('button', { class: 'bouton petit', disabled: !courante.objets.length, onclick: () => { if (window.confirm('Enlever tous les objets de la pièce ?')) modifier(() => { courante.objets = []; }, false); } }, 'Vider')));
  }

  // ---------------------------------------------------------------- Liste des objets
  function listeObjets() {
    const q = sansAccents(choix.recherche.trim());
    const filtres = catalogue.filter(f => (!choix.utiles || estUtile(jeu.id, f))
      && (!choix.catalogue || (etat.profil.elements[f.cle] || {}).obtenu)
      && (!q || sansAccents(f.nom).includes(q) || sansAccents(f.nomEn).includes(q)));
    const rafraichir = () => remplacer('.fs-catalogue', listeObjets());
    return h('div', { class: 'fs-catalogue carte' },
      h('h2', {}, 'Objets à poser'),
      h('div', { class: 'fs-filtres' },
        h('input', { type: 'search', placeholder: 'Chercher un objet…', value: choix.recherche, dataset: { cle: 'recherche' }, oninput: e => { choix.recherche = e.target.value; rafraichir(); } }),
        h('label', {}, h('input', { type: 'checkbox', checked: choix.utiles, onchange: e => { choix.utiles = e.target.checked; rafraichir(); } }), ' Utiles au feng shui seulement'),
        h('label', {}, h('input', { type: 'checkbox', checked: choix.catalogue, onchange: e => { choix.catalogue = e.target.checked; rafraichir(); } }), ' Depuis mon catalogue (objets cochés)')),
      h('p', { class: 'aide' }, filtres.length > MAX_LISTE ? `${filtres.length} objets : les ${MAX_LISTE} premiers sont affichés, précise ta recherche.` : `${filtres.length} objet${filtres.length > 1 ? 's' : ''}.`),
      h('div', { class: 'fs-liste' }, filtres.slice(0, MAX_LISTE).map(f => h('div', { class: 'fs-ligne' },
        image(f.image, '', 'fs-vignette'),
        h('div', { class: 'fs-ligne-texte' }, h('div', { class: 'fs-ligne-nom' }, f.nom),
          h('div', { class: 'aide' }, f.cs ? `${f.cs.length} variantes de couleurs` : texteCouleurs(f.c || []) || 'sans couleur', ` · ${f.t || '1x1'}`, f.mural ? ' · mural' : '')),
        h('span', { class: 'fs-ligne-pastilles' }, [...new Set(pairesDe(f).flat())].filter(c => regle.couleurs.includes(c)).map(pastilleCouleur)),
        h('button', { class: 'bouton petit', onclick: () => poser(f) }, '+ Poser')))));
  }

  // Remplace une partie de l'écran sans perdre la saisie en cours.
  function remplacer(sel, nouveau) {
    const ancien = conteneur.querySelector(sel);
    if (!ancien) return;
    const champ = ancien.contains(document.activeElement) ? document.activeElement : null;
    const position = champ && champ.selectionStart;
    ancien.replaceWith(nouveau);
    if (champ && champ.dataset.cle) {
      const c = nouveau.querySelector(`[data-cle="${champ.dataset.cle}"]`);
      if (c) { c.focus(); if (typeof position === 'number' && c.setSelectionRange) c.setSelectionRange(position, position); }
    }
  }

  // ---------------------------------------------------------------- Dessin
  function dessiner() {
    const defilement = conteneur.scrollTop;
    const res = calculer(jeu.id, courante.piece, versMoteur(courante.piece, objetsConnus(), fiches, jeu.id));
    const liste = conteneur.querySelector('.fs-catalogue') || listeObjets();
    vider(conteneur);
    conteneur.append(
      h('div', { class: 'fs-entete' }, h('h1', {}, '☯️ Feng shui'),
        h('div', { class: 'fs-entete-boutons' },
          h('button', { class: 'bouton petit', onclick: ouvrirAide }, '📖 Comment ça marche ?'),
          h('button', { class: 'bouton-icone fs-aide-bulles', title: 'Revoir le petit tutoriel', 'aria-label': 'Revoir le petit tutoriel', onclick: bulles }, '?'))),
      h('p', { class: 'aide' }, jeu.id === 'nh'
        ? 'Pose des objets jaunes près du mur ouest, rouges près du mur est et verts près du mur sud (à 2 cases ou moins) : chaque mur validé rapporte 500 points HHA.'
        : `Pose des objets jaunes à l'ouest, rouges à l'est et verts au sud${regle.orange ? ', orange au nord' : ''}. Un objet bien placé est entouré en vert, un objet qui ne compte pas en rouge.`),
      barre(),
      h('p', { class: 'fs-message', 'aria-live': 'polite' }, message),
      h('div', { class: 'fs-corps' }, h('div', { class: 'fs-gauche' }, plan(res), outilObjet(res)), resultats(res)),
      liste);
    conteneur.scrollTop = defilement;
  }

  charger();
  dessiner();
  if (premiereVisite()) bulles();
  const arreter = surChangement(raison => {
    if (['synchro', 'profil'].includes(raison)) { selection = null; charger(); dessiner(); }
  });
  return () => { arreter(); if (retirerBulles) retirerBulles(); };
}
