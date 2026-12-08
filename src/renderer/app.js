// Point d'entrée de l'interface : en-tête, menu, navigation entre les vues.
import { h, vider, notifier } from './lib/dom.js';
import {
  etat, jeuActif, maintenant, surChangement, signaler, chargerToutLeJeu, chargerRarete, chargerCodes, donneesChargees,
  enregistrerReglages, appliquerTheme, sauvegarderMaintenant, sauvegardeEnAttente, planifierSauvegarde,
} from './lib/etat.js';
import { progression } from './lib/filtres.js';
import { migrerProfil } from './lib/migrations.js';
import { afficherAccueil } from './vues/accueil.js';
import { afficherCollection } from './vues/collection.js';
import { fermerFiche } from './vues/fiche.js';
import { afficherCalendrier } from './vues/calendrier.js';
import { afficherEspeces } from './vues/especes.js';
import { afficherEvenements } from './vues/evenements.js';
import { afficherVille } from './vues/ville.js';
import { afficherAFaire } from './vues/a-faire.js';
import { afficherNavets } from './vues/navets.js';
import { afficherFleurs } from './vues/fleurs.js';
import { afficherNook } from './vues/nook.js';
import { afficherAmitieWW } from './vues/amitie-ww.js';
import { afficherVillageoisWW } from './vues/villageois-ww.js';
import { afficherCarteWW } from './vues/carte-ww.js';
import { afficherBadges } from './vues/badges.js';
import { afficherEvasionIle } from './vues/evasion-ile.js';
import { afficherMiles } from './vues/miles.js';
import { afficherOutilsOr } from './vues/outils-or.js';
import { afficherFengShui } from './vues/fengshui.js';
import { afficherAideFengShui } from './vues/fengshui-aide.js';
import { demarrerSynchro } from './vues/synchro.js';

// Jeux qui ont l'écran des navets (tous ont un prédicteur ; voir vues/navets.js).
const JEUX_NAVETS = ['nh', 'gc', 'nl', 'cf', 'ww'];
// Jeux qui ont l'outil des fleurs hybrides (New Horizons et New Leaf : génétique ; WW, CF : règles connues).
const JEUX_FLEURS = ['nh', 'nl', 'cf', 'ww'];
import { fenetreProfils, fenetreNouveauProfil, fenetreReglages, fenetreNouveautes } from './vues/fenetres.js';

const $ = id => document.getElementById(id);
let nettoyerVue = null;
let etatMaj = null;

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------
async function afficherVue(vue) {
  etat.vue = vue;
  if (nettoyerVue) { nettoyerVue(); nettoyerVue = null; }
  fermerFiche();
  const contenu = $('contenu');
  contenu.scrollTop = 0;
  dessinerMenu();
  const jeu = jeuActif();
  if (!jeu) return afficherBienvenue();
  if (vue.type === 'accueil') {
    nettoyerVue = afficherAccueil(contenu, jeu, id => afficherVue(['evenements', 'a-faire'].includes(id) ? { type: id } : { type: 'categorie', id }));
  } else if (vue.type === 'a-faire') {
    nettoyerVue = afficherAFaire(contenu, jeu, () => afficherVue({ type: 'badges' }));
  } else if (vue.type === 'fleurs') {
    if (!JEUX_FLEURS.includes(jeu.id)) return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherFleurs(contenu, jeu);
  } else if (vue.type === 'nook') {
    if (jeu.id !== 'ww') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherNook(contenu, jeu);
  } else if (vue.type === 'amitie-ww') {
    if (jeu.id !== 'ww') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherAmitieWW(contenu, () => afficherVue({ type: 'villageois-ww' }));
  } else if (vue.type === 'carte-ww') {
    if (jeu.id !== 'ww') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherCarteWW(contenu);
  } else if (vue.type === 'villageois-ww') {
    if (jeu.id !== 'ww') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherVillageoisWW(contenu, () => afficherVue({ type: 'amitie-ww' }));
  } else if (vue.type === 'badges') {
    if (jeu.id !== 'nl') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherBadges(contenu, jeu, id => afficherVue({ type: 'categorie', id }));
  } else if (vue.type === 'miles') {
    if (jeu.id !== 'nh') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherMiles(contenu, jeu);
  } else if (vue.type === 'evasion-ile') {
    if (jeu.id !== 'nl') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherEvasionIle(contenu, jeu);
  } else if (vue.type === 'fengshui') {
    nettoyerVue = await afficherFengShui(contenu, jeu, () => afficherVue({ type: 'fengshui-aide' }));
  } else if (vue.type === 'fengshui-aide') {
    nettoyerVue = afficherAideFengShui(contenu, jeu, () => afficherVue({ type: 'fengshui' }));
  } else if (vue.type === 'outils-or') {
    nettoyerVue = afficherOutilsOr(contenu, jeu);
  } else if (vue.type === 'navets') {
    if (!JEUX_NAVETS.includes(jeu.id)) return afficherVue({ type: 'accueil' });
    nettoyerVue = afficherNavets(contenu, jeu);
  } else if (vue.type === 'categorie') {
    const cat = jeu.categories.find(c => c.id === vue.id);
    if (!cat) return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherCollection(contenu, jeu, cat);
  } else if (vue.type === 'calendrier') {
    nettoyerVue = await afficherCalendrier(contenu, jeu);
  } else if (vue.type === 'evenements') {
    nettoyerVue = await afficherEvenements(contenu, jeu);
  } else if (vue.type === 'especes') {
    nettoyerVue = await afficherEspeces(contenu);
  } else if (vue.type === 'ville') {
    if (jeu.id !== 'ww') return afficherVue({ type: 'accueil' });
    nettoyerVue = await afficherVille(contenu, () => afficherVue({ type: 'carte-ww' }));
  }
}

function afficherBienvenue() {
  const contenu = vider($('contenu'));
  vider($('menu'));
  contenu.append(h('div', { class: 'bienvenue' },
    h('div', { class: 'grand' }, '🍃'),
    h('h1', {}, 'Bienvenue dans Nook Dex !'),
    h('p', {}, 'Pour commencer, crée un profil : il correspond à une partie dans un jeu (par exemple ton île de New Horizons). Tes coches y seront sauvegardées automatiquement.'),
    h('button', { class: 'bouton principal', onclick: () => fenetreNouveauProfil(p => choisirProfil(p.id)) }, '+ Créer mon premier profil'),
    etat.profils.length ? h('p', {}, h('button', { class: 'bouton', onclick: () => fenetreProfils(choisirProfil) }, 'Choisir un profil existant')) : null,
    h('p', { class: 'aide' }, 'Tu as déjà un fichier exporté ? ', h('button', { class: 'bouton petit', onclick: () => fenetreProfils(choisirProfil) }, 'Importer'))));
  dessinerEntete();
}

// ---------------------------------------------------------------------------
// Menu de gauche : catégories avec barres de progression
// ---------------------------------------------------------------------------
function dessinerMenu() {
  const menu = vider($('menu'));
  const jeu = jeuActif();
  if (!jeu) return;
  const lien = (actif, icone, nom, compte, surClic, barres = []) => h('button', { class: `menu-lien${actif ? ' actif' : ''}`, onclick: surClic },
    h('div', { class: 'menu-ligne' }, h('span', { class: 'menu-icone' }, icone), h('span', { class: 'menu-nom' }, nom), compte ? h('span', { class: 'menu-compte' }, compte) : null),
    barres);
  menu.append(
    h('div', { class: 'menu-titre' }, jeu.court),
    lien(etat.vue.type === 'accueil', '🏡', 'Tableau de bord', null, () => afficherVue({ type: 'accueil' })),
  );
  if (jeu.categories.some(c => c.type === 'creature')) {
    menu.append(lien(etat.vue.type === 'a-faire', '🎯', 'Que faire maintenant ?', null, () => afficherVue({ type: 'a-faire' })));
  }
  menu.append(h('div', { class: 'menu-titre' }, 'Collection'));
  for (const c of jeu.categories) {
    if (c.ext && !etat.profil.extensions.includes(c.ext)) continue;
    const p = progression(donneesChargees(jeu.id, c.id), etat.profil, c.id);
    const pc = (a, b) => `${b ? (a / b) * 100 : 0}%`;
    menu.append(lien(etat.vue.type === 'categorie' && etat.vue.id === c.id, c.icone, c.nom, `${p.obtenus}/${p.total}`,
      () => afficherVue({ type: 'categorie', id: c.id }),
      [h('div', { class: 'barre' }, h('div', { style: { width: pc(p.obtenus, p.total) } })),
        c.musee ? h('div', { class: 'barre musee' }, h('div', { style: { width: pc(p.musee, p.totalMusee) } })) : null]));
  }
  menu.append(
    h('div', { class: 'menu-titre' }, 'Outils'),
    lien(etat.vue.type === 'calendrier', '📅', 'Calendrier des créatures', null, () => afficherVue({ type: 'calendrier' })),
    lien(etat.vue.type === 'evenements', '📆', 'Événements et anniversaires', null, () => afficherVue({ type: 'evenements' })),
    lien(etat.vue.type === 'especes', '🔎', 'Par espèce (tous les jeux)', null, () => afficherVue({ type: 'especes' })),
    lien(['fengshui', 'fengshui-aide'].includes(etat.vue.type), '☯️', 'Feng shui', null, () => afficherVue({ type: 'fengshui' })),
    lien(etat.vue.type === 'outils-or', '✨', 'Outils dorés', null, () => afficherVue({ type: 'outils-or' })),
  );
  if (jeu.id === 'ww') menu.append(lien(etat.vue.type === 'carte-ww', '🗺️', 'Carte de la ville', null, () => afficherVue({ type: 'carte-ww' })));
  if (jeu.id === 'ww') menu.append(lien(etat.vue.type === 'ville', '🌳', 'Ville parfaite et arrosoir en or', null, () => afficherVue({ type: 'ville' })));
  if (JEUX_FLEURS.includes(jeu.id)) menu.append(lien(etat.vue.type === 'fleurs', '🌷', 'Fleurs hybrides', null, () => afficherVue({ type: 'fleurs' })));
  if (jeu.id === 'ww') menu.append(lien(etat.vue.type === 'nook', '🏪', 'Magasin de Nook et Doigts de fée', null, () => afficherVue({ type: 'nook' })));
  if (jeu.id === 'ww') menu.append(lien(etat.vue.type === 'villageois-ww', '🐾', 'Villageois', null, () => afficherVue({ type: 'villageois-ww' })));
  if (jeu.id === 'ww') menu.append(lien(etat.vue.type === 'amitie-ww', '💌', 'Amitié & photos', null, () => afficherVue({ type: 'amitie-ww' })));
  if (JEUX_NAVETS.includes(jeu.id)) menu.append(lien(etat.vue.type === 'navets', '🥬', 'Navets (prix de la semaine)', null, () => afficherVue({ type: 'navets' })));
  if (jeu.id === 'nl') menu.append(lien(etat.vue.type === 'badges', '🏆', 'Succès', null, () => afficherVue({ type: 'badges' })));
  if (jeu.id === 'nh') menu.append(lien(etat.vue.type === 'miles', '🏆', 'Succès', null, () => afficherVue({ type: 'miles' })));
  if (jeu.id === 'nl') menu.append(lien(etat.vue.type === 'evasion-ile', '🏝️', "Évasion de l'île déserte", null, () => afficherVue({ type: 'evasion-ile' })));
}

// Seule la ligne de la catégorie cochée change : on la redessine sans tout reconstruire.
let menuEnAttente = null;
function rafraichirMenuBientot() {
  clearTimeout(menuEnAttente);
  menuEnAttente = setTimeout(dessinerMenu, 60);
}

// ---------------------------------------------------------------------------
// En-tête : profil, horloge, thème
// ---------------------------------------------------------------------------
function dessinerEntete() {
  const bouton = vider($('choix-profil'));
  const jeu = jeuActif();
  if (etat.profil && jeu) bouton.append(h('span', { class: 'pastille-jeu' }, jeu.sigle), etat.profil.nom, ' ▾');
  else bouton.append('Choisir un profil ▾');
  dessinerHorloge();
  const sombre = document.documentElement.dataset.theme === 'sombre';
  $('bouton-theme').textContent = sombre ? '☀️' : '🌙';
  $('bouton-theme').title = sombre ? 'Passer au thème clair' : 'Passer au thème sombre';
}

function dessinerHorloge() {
  const d = maintenant();
  const simulee = !!etat.reglages.dateSimulee;
  const el = vider($('horloge'));
  el.classList.toggle('simulee', simulee);
  el.append(simulee ? '🕰️ ' : '🕒 ', d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' }), ' · ',
    d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), simulee ? ' (simulée)' : '');
  el.title = simulee ? 'Date simulée — clique pour la changer' : `Date et heure ${window.nook.plateforme === 'android' ? 'du téléphone' : 'du PC'} — clique pour simuler une autre date`;
}

// Toutes les 20 secondes : on met l'horloge à jour, et on prévient les vues quand l'heure change.
let derniereHeure = null;
function tic() {
  dessinerHorloge();
  const d = maintenant();
  const cleHeure = `${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
  if (derniereHeure !== null && cleHeure !== derniereHeure) signaler('heure');
  derniereHeure = cleHeure;
}

// ---------------------------------------------------------------------------
// Profils
// ---------------------------------------------------------------------------
async function choisirProfil(id) {
  await sauvegarderMaintenant();
  const p = await window.nook.lireProfil(id);
  if (!p) { notifier('Profil introuvable.', 'erreur'); return; }
  const jeu = etat.jeux.find(j => j.id === p.jeu);
  if (!jeu || !jeu.disponible) { notifier("Ce jeu n'est pas encore disponible dans cette version de Nook Dex.", 'erreur'); return; }
  etat.profil = p;
  if (migrerProfil(p)) planifierSauvegarde();   // coches d'entrées qui ont changé de catégorie (lib/migrations.js)
  etat.filtres = {};
  await chargerToutLeJeu(jeu);
  await chargerRarete(jeu.id);
  await chargerCodes(jeu.id);
  await enregistrerReglages({ profilActif: p.id });
  etat.profils = await window.nook.listerProfils();
  dessinerEntete();
  afficherVue({ type: 'accueil' });
}

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------
async function demarrer() {
  etat.reglages = { theme: 'systeme', profilActif: null, dateSimulee: null, ...(await window.nook.lireReglages()) };
  appliquerTheme();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { appliquerTheme(); dessinerEntete(); });
  etat.jeux = await window.nook.jeux();
  etat.profils = await window.nook.listerProfils();

  $('choix-profil').addEventListener('click', () => fenetreProfils(choisirProfil));
  $('horloge').addEventListener('click', () => fenetreReglages(etatMaj));
  $('bouton-reglages').addEventListener('click', () => fenetreReglages(etatMaj));
  $('bouton-theme').addEventListener('click', () => {
    const sombre = document.documentElement.dataset.theme === 'sombre';
    enregistrerReglages({ theme: sombre ? 'clair' : 'sombre' });
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      const r = document.getElementById('recherche');
      if (r) { e.preventDefault(); r.focus(); r.select(); }
    }
  });

  surChangement((raison, detail) => {
    if (raison === 'coche' || raison === 'coches') rafraichirMenuBientot();
    if (raison === 'reglages') { dessinerEntete(); tic(); }
    if (raison === 'erreur') notifier(detail, 'erreur');
    if (raison === 'profil-supprime') { dessinerEntete(); afficherBienvenue(); }
    // Synchro en ligne : des profils ont changé (sur cet appareil, l'écran se redessine si c'est le profil ouvert).
    if (raison === 'synchro') { dessinerEntete(); if (etat.profil && etat.vue) afficherVue(etat.vue); }
  });

  window.nook.surEtatMaj(m => {
    etatMaj = m;
    if (m.etat === 'prete') {
      notifier(window.nook.plateforme === 'android'
        ? `La version ${m.version} de Nook Dex est disponible : va dans les réglages (⚙️) pour la mettre à jour.`
        : `La version ${m.version} est prête : elle s'installera à la fermeture de Nook Dex.`);
    }
  });

  // À la fermeture : si une coche n'est pas encore enregistrée, on l'écrit tout de suite.
  window.addEventListener('beforeunload', () => {
    if (sauvegardeEnAttente() && etat.profil) window.nook.ecrireProfilSync(etat.profil);
  });
  // Sur téléphone, l'appli est souvent fermée sans « beforeunload » : on enregistre dès qu'elle passe en arrière-plan.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && sauvegardeEnAttente()) sauvegarderMaintenant();
  });

  setInterval(tic, 20000);
  tic();

  const choix = etat.profils.find(p => p.id === etat.reglages.profilActif) || etat.profils.find(p => (etat.jeux.find(j => j.id === p.jeu) || {}).disponible);
  if (choix) await choisirProfil(choix.id);
  else afficherBienvenue();
  await montrerNouveautesSiBesoin();
  demarrerSynchro();
}

// Après une mise à jour, la fenêtre « Quoi de neuf ? » s'ouvre une fois. Pas pour une toute
// nouvelle installation (aucun profil) : il n'y a rien de « nouveau » à présenter.
async function montrerNouveautesSiBesoin() {
  try {
    const { version } = await window.nook.infosApp();
    if (etat.reglages.derniereVersionVue === version) return;
    const dejaUtilisee = etat.profils.length > 0;
    await enregistrerReglages({ derniereVersionVue: version });
    if (dejaUtilisee) await fenetreNouveautes(version);
  } catch (e) { console.error(e); }
}

demarrer().catch(e => {
  console.error(e);
  vider($('contenu')).append(h('div', { class: 'vide' }, h('span', { class: 'grand' }, '😿'), `Un problème est survenu au démarrage : ${e.message}`));
});
