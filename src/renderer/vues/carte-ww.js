// Carte de la ville (Wild World) : la ville vue de dessus, lue dans la sauvegarde. LECTURE SEULE : la sauvegarde n'est
// jamais modifiée, et la lecture n'est gardée que le temps de la session (rien dans le profil ni la synchro).
// Dessin fait par l'appli (couleurs par terrain, pictogrammes) : aucune image du jeu.
// Lecture dans lib/sauvegarde-ww.js (carteWW), cases dans lib/carte-ww.js, libellés dans data/ww/carte.json.
import { h, vider, notifier } from '../lib/dom.js';
import { donneesCategorie } from '../lib/etat.js';
import { carteWW } from '../lib/sauvegarde-ww.js';
import { caseCarte, COTE } from '../lib/carte-ww.js';

// Lecture partagée avec l'outil arrosoir (« Remplir depuis ma sauvegarde »), le temps de la session seulement.
export const sessionCarte = { carte: null };

const VIDE = 0xFFF1, FOSSILE = 0x1549;
const LIGNES = ['A', 'B', 'C', 'D'];
const nomAcre = i => `${LIGNES[Math.floor(i / 4)]}${(i % 4) + 1}`;
const MONDE = COTE + 32;   // la ville (64 cases) et sa bordure (une acre de 16 cases de chaque côté)

const TERRAIN = { '.': '#a9d48c', '=': '#ddd6c3', R: '#9f9a8e', '~': '#6db6e6', s: '#ecdba4', B: '#d8ac80', C: '#c48d5e' };
const BORDURE = { falaise: '#7d8f5c', mer: '#4a8fc6', vide: '#cfcfcf' };
const COULEURS_FLEURS = {
  rouge: '#e53935', blanc: '#fafafa', jaune: '#fdd835', rose: '#f48fb1', mauve: '#9c6fd6', noir: '#2d2d2d',
  orange: '#fb8c00', bleu: '#42a5f5', 'rose-doree': '#d4af37', echelle: '#b9c9f5', rafflesia: '#8b2e1e',
};
const NOMS_COULEURS = { 'rose-doree': 'Rose dorée', echelle: 'Échelle de Jacob', rafflesia: 'Rafflesia' };
const FRUITS = { pecher: '#f6a5b9', pommier: '#d32f2f', oranger: '#fb8c00', poirier: '#c0ca33', cerisier: '#ad1457', 'arbre-a-argent': '#d4af37' };
const EMOJIS_BATIMENTS = [[/^Maison d’un villageois/, '🏡'], [/^Maison|^Villa/, '🏠'], [/^Mairie/, '🏛️'], [/^Musée/, '🦕'],
  [/^Portail/, '⛩️'], [/^Couture/, '🧵'], [/^Tente/, '⛺'], [/^Bateau/, '⛵'], [/^Voiture/, '🚗'], [/^Panneau|^Tableau/, '🪧'], [/^Boîte/, '📮']];

const FILTRES = [
  ['arbres', '🌳 Arbres'], ['fleurs', '🌷 Fleurs'], ['herbes', '🌿 Mauvaises herbes'],
  ['enterres', '🕳️ Objets enterrés'], ['fossiles', '🦴 Fossiles'], ['reste', '🏠 Le reste (bâtiments, rochers, objets…)'],
];

// Gardé le temps de la session.
const choix = { filtres: Object.fromEntries(FILTRES.map(([k]) => [k, true])), couleur: '' };

// Groupe de filtre d'une case : null pour une case vide.
function groupe(o, code, enterre) {
  if (!o || o.cat === 'vide' || o.cat === 'occupe') return null;
  if (code === FOSSILE) return 'fossiles';
  if (enterre) return 'enterres';
  if (['arbre', 'arbre-fruitier', 'cocotier', 'souche'].includes(o.cat)) return 'arbres';
  if (o.cat === 'fleur') return 'fleurs';
  if (o.cat === 'mauvaise-herbe' || o.cat === 'plante') return 'herbes';
  return 'reste';
}
const couleurFleur = o => o.couleur || o.espece;

// Pictogramme d'un objet dans la case (x, y) de côté t (pixels).
function dessinerObjet(ctx, o, code, enterre, x, y, t) {
  const cx = x + t / 2, cy = y + t / 2;
  const rond = (r, fond, trait) => {
    ctx.beginPath(); ctx.arc(cx, cy, r * t, 0, Math.PI * 2);
    if (fond) { ctx.fillStyle = fond; ctx.fill(); }
    if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = Math.max(1, t * 0.08); ctx.stroke(); }
  };
  const carre = (c, fond, trait) => {
    ctx.fillStyle = fond; ctx.fillRect(cx - c * t, cy - c * t, 2 * c * t, 2 * c * t);
    if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = Math.max(1, t * 0.08); ctx.strokeRect(cx - c * t, cy - c * t, 2 * c * t, 2 * c * t); }
  };
  if (enterre) {
    ctx.strokeStyle = code === FOSSILE ? '#b26a00' : '#6d4c41';
    ctx.lineWidth = Math.max(1.2, t * 0.14);
    ctx.beginPath();
    ctx.moveTo(x + t * 0.25, y + t * 0.25); ctx.lineTo(x + t * 0.75, y + t * 0.75);
    ctx.moveTo(x + t * 0.75, y + t * 0.25); ctx.lineTo(x + t * 0.25, y + t * 0.75);
    ctx.stroke();
    return;
  }
  const pousse = /\(pousse\)/.test(o.fr);
  switch (o.cat) {
    case 'arbre':
      if (o.essence === 'cedre') {
        const r = pousse ? 0.25 : 0.45;
        ctx.beginPath(); ctx.moveTo(cx, cy - r * t); ctx.lineTo(cx + r * t * 0.9, cy + r * t); ctx.lineTo(cx - r * t * 0.9, cy + r * t); ctx.closePath();
        ctx.fillStyle = '#1b5e20'; ctx.fill();
        if (o.special) { ctx.strokeStyle = '#f9a825'; ctx.lineWidth = Math.max(1, t * 0.08); ctx.stroke(); }
      } else rond(pousse ? 0.22 : 0.42, '#2e7d32', o.special ? '#f9a825' : null);
      break;
    case 'arbre-fruitier': {
      const f = FRUITS[o.essence] || '#ffffff';
      rond(pousse ? 0.22 : 0.42, '#43a047', pousse ? null : f);
      if (/\(avec /.test(o.fr)) { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(cx, cy, t * 0.16, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'cocotier':
      rond(pousse ? 0.22 : 0.42, '#7cb342', '#795548');
      if (/\(avec /.test(o.fr)) { ctx.fillStyle = '#795548'; ctx.beginPath(); ctx.arc(cx, cy, t * 0.14, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'souche': carre(0.22, '#8d6e63', '#5d4037'); break;
    case 'fleur': {
      const c = COULEURS_FLEURS[couleurFleur(o)] || '#ffffff';
      ctx.globalAlpha = o.etat === 'fanee' ? 0.45 : 1;
      rond(o.espece === 'rafflesia' ? 0.42 : 0.3, c, o.etat === 'arrosee' ? '#1e88e5' : '#5b4a3a');
      ctx.globalAlpha = 1;
      break;
    }
    case 'mauvaise-herbe':
      ctx.strokeStyle = '#558b2f'; ctx.lineWidth = Math.max(1.2, t * 0.12);
      ctx.beginPath();
      ctx.moveTo(x + t * 0.2, y + t * 0.3); ctx.lineTo(cx, y + t * 0.78); ctx.lineTo(x + t * 0.8, y + t * 0.3);
      ctx.moveTo(cx, y + t * 0.2); ctx.lineTo(cx, y + t * 0.78);
      ctx.stroke();
      break;
    case 'plante': rond(0.18, /Pissenlit/i.test(o.fr) ? '#fff176' : '#bcaaa4', '#827717'); break;
    case 'rocher':
      ctx.fillStyle = '#8f8f8f';
      ctx.beginPath(); ctx.ellipse(cx, cy + t * 0.05, t * 0.42, t * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      if (/clochettes/.test(o.fr)) { ctx.strokeStyle = '#f9a825'; ctx.lineWidth = Math.max(1, t * 0.1); ctx.stroke(); }
      break;
    case 'batiment': {
      carre(0.48, '#ffffffcc', '#6d4c41');
      const e = (EMOJIS_BATIMENTS.find(([r]) => r.test(o.fr)) || [null, '🏢'])[1];
      ctx.font = `${Math.round(t * 0.75)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e, cx, cy + t * 0.04);
      break;
    }
    case 'motif':
      carre(0.4, '#f8bbd0', '#ad1457');
      ctx.strokeStyle = '#ad1457'; ctx.lineWidth = Math.max(1, t * 0.06);
      ctx.beginPath(); ctx.moveTo(cx - t * 0.4, cy + t * 0.4); ctx.lineTo(cx + t * 0.4, cy - t * 0.4); ctx.stroke();
      break;
    case 'dechet': carre(0.22, '#37474f', null); break;
    case 'fossile': rond(0.26, '#ffcc80', '#b26a00'); break;
    case 'coquillage': rond(0.2, '#fff3e0', '#e57373'); break;
    case 'fruit': rond(0.2, '#ef5350', '#8d6e63'); break;
    case 'navet': rond(0.2, '#f3e5f5', '#8e24aa'); break;
    default:
      if (/clochettes$/.test(o.fr)) rond(0.24, '#f9c74f', '#b8860b');                 // sac de clochettes
      else if (code >= 0x1542 && code <= 0x1546) rond(0.18, '#a1887f', '#5d4037'); // glands
      else carre(0.24, '#7e57c2', '#4527a0');
  }
}

export async function afficherCarteWW(conteneur) {
  vider(conteneur);
  const [donnees, amitie] = await Promise.all([donneesCategorie('ww', 'carte'), donneesCategorie('ww', 'amitie')]);
  const nomsVillageois = new Map(((amitie && amitie.villageois) || []).map(v => [v.id, v.fr]));
  if (!donnees) { conteneur.append(h('p', { class: 'note' }, 'Les données de la carte sont introuvables.')); return () => {}; }
  // Un numéro absent de la liste (sauvegarde modifiée, objet oublié) reste visible : « objet inconnu ».
  const objet = code => donnees.objets[code] || { cat: 'objet', fr: `Objet inconnu (0x${code.toString(16)})`, src: 'nookdex' };

  const corps = h('div', {});
  const info = h('div', { class: 'cw-info' }, 'Survole ou touche une case pour voir ce qu’il y a dessus.');
  const canvas = h('canvas', { class: 'cw-canvas', 'aria-label': 'Carte de la ville' });
  const cadre = h('div', { class: 'cw-cadre' }, canvas,
    h('div', { class: 'cw-zoom' },
      h('button', { class: 'bouton', title: 'Zoomer', onclick: () => zoomer(1.4) }, '+'),
      h('button', { class: 'bouton', title: 'Dézoomer', onclick: () => zoomer(1 / 1.4) }, '−'),
      h('button', { class: 'bouton', title: 'Voir toute la ville', onclick: () => { ajuster(); dessinerCarte(); } }, '⤢')));
  const vue = { t: 8, tx: 0, ty: 0, l: 0, hCss: 0, selection: null };
  let observateur = null;

  // ---------- Dessin ----------
  // Vue de départ : la ville entière, avec un peu de sa bordure (4 cases de chaque côté).
  function ajuster() {
    const vu = COTE + 8, debut = 16 - 4;
    vue.t = Math.max(2, Math.min(vue.l / vu, vue.hCss / vu));
    vue.tx = (vue.l - vu * vue.t) / 2 - debut * vue.t; vue.ty = (vue.hCss - vu * vue.t) / 2 - debut * vue.t;
  }
  function dimensionner() {
    const l = cadre.clientWidth;
    if (!l) return;
    const hCss = Math.round(Math.min(l, Math.max(320, window.innerHeight * 0.7)));
    const nouveau = l !== vue.l || hCss !== vue.hCss;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.height = `${hCss}px`;
    canvas.width = Math.round(l * dpr); canvas.height = Math.round(hCss * dpr);
    const premier = !vue.l;
    vue.l = l; vue.hCss = hCss;
    if (premier || nouveau) ajuster();
    dessinerCarte();
  }

  function dessinerCarte() {
    const c = sessionCarte.carte;
    if (!c || !vue.l) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#e8e3d3'; ctx.fillRect(0, 0, vue.l, vue.hCss);
    const { t, tx, ty } = vue;
    const x0 = Math.max(0, Math.floor(-tx / t)), x1 = Math.min(MONDE - 1, Math.ceil((vue.l - tx) / t));
    const y0 = Math.max(0, Math.floor(-ty / t)), y1 = Math.min(MONDE - 1, Math.ceil((vue.hCss - ty) / t));
    // Terrain : 6 × 6 acres (ville et bordure).
    for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
      const a = donnees.acres[c.acres[(Y >> 4) * 6 + (X >> 4)]];
      ctx.fillStyle = !a ? BORDURE.vide : a.terrain ? TERRAIN[a.terrain[Y & 15][X & 15]] || TERRAIN['.'] : BORDURE[a.bordure];
      ctx.fillRect(tx + X * t, ty + Y * t, Math.ceil(t), Math.ceil(t));
    }
    // Quadrillage des cases quand on zoome, et bords des acres.
    if (t >= 14) {
      ctx.strokeStyle = 'rgba(0,0,0,0.07)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let X = x0; X <= x1 + 1; X++) { ctx.moveTo(tx + X * t, ty + y0 * t); ctx.lineTo(tx + X * t, ty + (y1 + 1) * t); }
      for (let Y = y0; Y <= y1 + 1; Y++) { ctx.moveTo(tx + x0 * t, ty + Y * t); ctx.lineTo(tx + (x1 + 1) * t, ty + Y * t); }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,50,30,0.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 1; k <= 5; k++) {
      ctx.moveTo(tx + k * 16 * t, ty + 16 * t); ctx.lineTo(tx + k * 16 * t, ty + 80 * t);
      ctx.moveTo(tx + 16 * t, ty + k * 16 * t); ctx.lineTo(tx + 80 * t, ty + k * 16 * t);
    }
    ctx.stroke();
    // Objets de la ville.
    for (let Y = Math.max(y0, 16); Y <= Math.min(y1, 79); Y++) for (let X = Math.max(x0, 16); X <= Math.min(x1, 79); X++) {
      const k = caseCarte(c, X - 16, Y - 16);
      if (k.code === VIDE) continue;
      const o = objet(k.code);
      const g = groupe(o, k.code, k.enterre);
      if (!g || !choix.filtres[g]) continue;
      if (g === 'fleurs' && choix.couleur && couleurFleur(o) !== choix.couleur) continue;
      dessinerObjet(ctx, o, k.code, k.enterre, tx + X * t, ty + Y * t, t);
    }
    // Noms des acres de la ville.
    if (t >= 4) {
      ctx.font = `600 ${Math.round(Math.min(18, Math.max(10, t * 1.1)))}px sans-serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      for (let i = 0; i < 16; i++) {
        const x = tx + (16 + (i % 4) * 16) * t + 4, y = ty + (16 + Math.floor(i / 4) * 16) * t + 3;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.strokeText(nomAcre(i), x, y);
        ctx.fillStyle = '#3f3b32'; ctx.fillText(nomAcre(i), x, y);
      }
    }
    if (vue.selection) {
      const [X, Y] = vue.selection;
      ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2;
      ctx.strokeRect(tx + X * t + 1, ty + Y * t + 1, t - 2, t - 2);
    }
  }

  // ---------- Ce qu'il y a sur une case ----------
  function decrire(X, Y) {
    const c = sessionCarte.carte;
    if (X < 0 || Y < 0 || X >= MONDE || Y >= MONDE) return null;
    const a = donnees.acres[c.acres[(Y >> 4) * 6 + (X >> 4)]];
    const dansVille = X >= 16 && X < 80 && Y >= 16 && Y < 80;
    if (!dansVille) return [h('strong', {}, 'Bordure'), ` · ${a ? a.fr : 'acre inconnue'}`];
    const k = caseCarte(c, X - 16, Y - 16);
    const terrain = a && a.terrain ? donnees.legende_terrain[a.terrain[k.y][k.x]] : null;
    const o = k.code === VIDE ? null : objet(k.code);
    let quoi;
    if (!o) quoi = 'rien';
    else if (o.cat === 'occupe') quoi = 'case occupée (partie d’un bâtiment ou d’un objet)';
    else if (o.maison_villageois) {
      const m = c.maisons && c.maisons[o.maison_villageois - 1];
      quoi = m ? `Maison de ${nomsVillageois.get(m.id) || `villageois n° ${m.id}`}` : o.fr;
    } else if (o.cat === 'motif') quoi = `${o.fr} de ${(c.joueurs[o.joueur - 1]) || `l’habitant ${o.joueur}`}`;
    else quoi = o.sansNom ? `${o.fr} (${o.en})` : o.fr;
    return [h('strong', {}, `Acre ${nomAcre(k.acre)}`), ` · case ${k.x + 1}, ${k.y + 1}`, a ? ` · ${a.fr}` : '',
      h('br'), terrain ? `${terrain.fr} : ` : '', h('strong', {}, quoi), k.enterre && o ? ' — enterré' : ''];
  }
  const caseSous = (px, py) => [Math.floor((px - vue.tx) / vue.t), Math.floor((py - vue.ty) / vue.t)];
  const montrer = (X, Y) => {
    const d = decrire(X, Y);
    vider(info);
    if (d) info.append(...d.filter(Boolean)); else info.append('Hors de la carte.');
  };

  // ---------- Zoom et déplacement (souris, doigt, pincement) ----------
  function zoomerEn(f, px, py) {
    const t = Math.max(2, Math.min(60, vue.t * f));
    vue.tx = px - (px - vue.tx) * (t / vue.t); vue.ty = py - (py - vue.ty) * (t / vue.t); vue.t = t;
    dessinerCarte();
  }
  function zoomer(f) { zoomerEn(f, vue.l / 2, vue.hCss / 2); }
  const pointeurs = new Map();
  let geste = null;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pointeurs.set(e.pointerId, pos(e));
    const [p] = [...pointeurs.values()];
    geste = pointeurs.size === 1 ? { depart: p, dernier: p, bouge: false } : { pincement: true };
  });
  canvas.addEventListener('pointermove', e => {
    const p = pos(e);
    if (!pointeurs.has(e.pointerId)) { if (sessionCarte.carte && e.pointerType === 'mouse') montrer(...caseSous(...p)); return; }
    const avant = pointeurs.get(e.pointerId);
    pointeurs.set(e.pointerId, p);
    if (pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()];
      const autre = a === p ? b : a;
      const d0 = Math.hypot(avant[0] - autre[0], avant[1] - autre[1]), d1 = Math.hypot(p[0] - autre[0], p[1] - autre[1]);
      if (d0 > 0) {
        vue.tx += (p[0] - avant[0]) / 2; vue.ty += (p[1] - avant[1]) / 2;
        zoomerEn(d1 / d0, (p[0] + autre[0]) / 2, (p[1] + autre[1]) / 2);
      }
      return;
    }
    if (!geste || geste.pincement) return;
    if (Math.hypot(p[0] - geste.depart[0], p[1] - geste.depart[1]) > 5) geste.bouge = true;
    if (geste.bouge) { vue.tx += p[0] - geste.dernier[0]; vue.ty += p[1] - geste.dernier[1]; geste.dernier = p; dessinerCarte(); }
  });
  const relacher = e => {
    if (!pointeurs.has(e.pointerId)) return;
    const p = pos(e);
    pointeurs.delete(e.pointerId);
    if (e.type === 'pointerup' && geste && !geste.pincement && !geste.bouge && sessionCarte.carte) {
      const [X, Y] = caseSous(...p);
      vue.selection = X >= 0 && Y >= 0 && X < MONDE && Y < MONDE ? [X, Y] : null;
      montrer(X, Y);
      dessinerCarte();
    }
    if (!pointeurs.size) geste = null;
  };
  canvas.addEventListener('pointerup', relacher);
  canvas.addEventListener('pointercancel', relacher);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomerEn(e.deltaY < 0 ? 1.15 : 1 / 1.15, ...pos(e)); }, { passive: false });

  // ---------- Filtres, légende, page ----------
  function compter() {
    const c = sessionCarte.carte, n = Object.fromEntries(FILTRES.map(([k]) => [k, 0])), couleurs = {};
    for (let i = 0; i < 4096; i++) {
      if (c.objets[i] === VIDE) continue;
      const o = objet(c.objets[i]);
      const g = groupe(o, c.objets[i], c.enterres[i]);
      if (!g) continue;
      n[g]++;
      if (g === 'fleurs') couleurs[couleurFleur(o)] = (couleurs[couleurFleur(o)] || 0) + 1;
    }
    return { n, couleurs };
  }

  function legende() {
    const echantillon = (code, enterre = false) => {
      const cv = h('canvas', { class: 'cw-picto', width: 40, height: 40 });
      const ctx = cv.getContext('2d');
      ctx.scale(2, 2);
      ctx.fillStyle = TERRAIN['.']; ctx.fillRect(0, 0, 20, 20);
      dessinerObjet(ctx, objet(code), code, enterre, 0, 0, 20);
      return cv;
    };
    const parNom = fr => Number(Object.keys(donnees.objets).find(k => donnees.objets[k].fr === fr));
    const elements = [
      ['Arbre', echantillon(0x29)], ['Pousse', echantillon(0x25)], ['Cèdre', echantillon(parNom('Cèdre'))],
      ['Arbre fruitier (point : fruits)', echantillon(parNom('Pommier (avec fruits)'))], ['Cocotier', echantillon(parNom('Cocotier (avec noix)'))],
      ['Souche', echantillon(parNom('Souche'))], ['Fleur', echantillon(0x00)], ['Fleur arrosée', echantillon(parNom('Tulipe rouge (arrosée)'))],
      ['Fleur fanée', echantillon(parNom('Tulipe rouge (fanée)'))], ['Mauvaise herbe', echantillon(0x21)],
      ['Rocher (cerclé : à clochettes)', echantillon(parNom('Rocher'))], ['Bâtiment', echantillon(0x5000)],
      ['Motif posé', echantillon(0xA7)], ['Objet posé', echantillon(0x3000)], ['Clochettes', echantillon(0x1492)],
      ['Gland', echantillon(0x1542)], ['Déchet', echantillon(0x1320)],
      ['Objet enterré', echantillon(0x3000, true)], ['Fossile enterré', echantillon(FOSSILE, true)],
    ];
    const terrains = Object.entries(TERRAIN).map(([k, coul]) => [donnees.legende_terrain[k].fr, h('span', { class: 'cw-pastille', style: { background: coul } })]);
    const bordures = [['Falaise', BORDURE.falaise], ['Mer', BORDURE.mer]].map(([n, coul]) => [n, h('span', { class: 'cw-pastille', style: { background: coul } })]);
    return h('details', { class: 'carte cw-legende' }, h('summary', {}, 'Légende'),
      h('h4', {}, 'Ce qu’il y a sur les cases'),
      h('div', { class: 'cw-legende-liste' }, elements.map(([n, el]) => h('span', { class: 'cw-legende-el' }, el, n))),
      h('h4', {}, 'Terrain'),
      h('div', { class: 'cw-legende-liste' }, [...terrains, ...bordures].map(([n, el]) => h('span', { class: 'cw-legende-el' }, el, n))));
  }

  function dessiner() {
    vider(corps);
    if (!sessionCarte.carte) {
      corps.append(h('div', { class: 'carte vw-vide' },
        h('p', {}, 'Ouvre ta sauvegarde (.sav ou .dsv) : Nook Dex dessine ta ville vue de dessus, avec ses arbres, ses fleurs, ses mauvaises herbes, ses objets enterrés et ses fossiles.'),
        h('p', { class: 'aide' }, 'Lecture seule : ta sauvegarde n’est jamais modifiée, et rien n’est gardé quand tu quittes Nook Dex.')));
      return;
    }
    const { n, couleurs } = compter();
    const filtres = h('div', { class: 'filtres statique cw-filtres' },
      FILTRES.map(([k, libelle]) => h('label', { class: 'interrupteur' },
        h('input', { type: 'checkbox', checked: choix.filtres[k], onchange: e => { choix.filtres[k] = e.target.checked; dessinerCarte(); } }),
        `${libelle} (${n[k]})`)),
      h('label', {}, 'Couleur des fleurs : ',
        h('select', { onchange: e => { choix.couleur = e.target.value; dessinerCarte(); } },
          h('option', { value: '' }, 'toutes'),
          Object.entries(couleurs).sort((a, b) => b[1] - a[1]).map(([cl, nb]) =>
            h('option', { value: cl, selected: cl === choix.couleur }, `${NOMS_COULEURS[cl] || cl} (${nb})`)))));
    corps.append(filtres, cadre, info, legende(),
      h('p', { class: 'aide' },
        'Glisse pour te déplacer, molette ou pincement pour zoomer. Survole une maison pour savoir quel villageois y habite. ',
        'Emplacements dans la sauvegarde et numéros des objets d’après Leaflet (oddnebula, licence MIT) ; dessin fait par Nook Dex.'));
    if (!observateur) {
      observateur = new ResizeObserver(() => dimensionner());
      observateur.observe(cadre);
    }
    requestAnimationFrame(dimensionner);
  }

  const ouvrir = async () => {
    try {
      const fichier = await window.nook.lireSauvegarde('Ouvrir ma sauvegarde Wild World (.sav ou .dsv)', 'ww');
      if (!fichier) return;
      sessionCarte.carte = carteWW(fichier.octets);
    } catch (e) { notifier(`Lecture impossible : ${e.message}`, 'erreur'); return; }
    vue.selection = null; vue.l = 0;
    notifier('Carte de la ville lue.');
    dessiner();
  };

  conteneur.append(
    h('div', { class: 'titre-page' }, h('h1', {}, '🗺️ Carte de la ville'), h('span', { class: 'sous-titre' }, 'Wild World : ta ville vue de dessus, lue dans ta sauvegarde')),
    h('p', {}, h('button', { class: 'bouton principal', onclick: ouvrir }, sessionCarte.carte ? 'Ouvrir une autre sauvegarde' : 'Ouvrir ma sauvegarde Wild World')),
    corps);
  dessiner();
  return () => { if (observateur) observateur.disconnect(); };
}
