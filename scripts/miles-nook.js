// Succès Miles Nook de New Horizons (écran Succès, onglet Miles Nook).
//
// Lit, sans le modifier : sources/sheet/acnh.json (onglet « Achievements » du tableur ACNH, mises à jour 2.0 et 3.0
// comprises). Les tâches Miles Nook+ (quotidiennes, au hasard) n'y sont pas : elles ne sont pas listées.
// Écrit data/nh/miles-nook.json.
//
// Recoupé avec Nookipedia (page Nook Miles) : mêmes paliers et mêmes Miles, sauf « Writing a Cookbook? » où Nookipedia
// donne 20 au premier palier ; le tableur (10) est confirmé par les notes de la mise à jour 2.0.
// Noms, objectifs, descriptions et titres de passeport français : wiki Animal Crossing Fandom FR (CC BY-SA), voir plus bas.
// Titres anglais gardés à côté (affichés quand le wiki n'a pas le titre français).
// Conditions : traduites en français par Nook Dex (« conditionFr »), l'anglais du tableur est gardé (« condition »).
//
// Lancer avec : npm run donnees:miles-nook
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const SOURCE = path.join(RACINE, 'sources', 'sheet', 'acnh.json');
const SORTIE = path.join(RACINE, 'data', 'nh', 'miles-nook.json');

// Catégories internes du jeu (colonne « Internal Category ») : nom français et pictogramme.
const CATEGORIES = {
  Event: ['Grandes étapes', '🎉'], Fish: ['Pêche', '🎣'], Insect: ['Insectes', '🦋'], Seafood: ['Plongée', '🤿'],
  DIY: ['Bricolage', '🔨'], Cooking: ['Cuisine', '🍳'], HHA: ['Outils, roches et fossiles', '⛏️'], Plant: ['Plantes', '🌷'],
  Vegetable: ['Potager', '🥕'], Communication: ['Habitants et visiteurs', '💬'], Smartphone: ['NookPhone', '📱'],
  Money: ['Clochettes', '💰'], Negative: ['Mésaventures', '😵'], LandMaking: ['Île et décors', '🏝️'],
  Hotel: ['Hôtel', '🏨'], MyDesign: ['Motifs et tenues', '🎨'],
};

// Données françaises : scripts/miles-nook-fr.tsv, export de la page « Miles Nook » du wiki Animal Crossing Fandom FR
// (animalcrossing.fandom.com/fr/wiki/Miles_Nook, CC BY-SA) : nom, objectif, description (texte de Tom Nook), et pour
// chaque palier « nombre|miles|titre primaire|titre secondaire ». « ? » = vide sur le wiki (titre anglais affiché).
// Les descriptions de « Retour à la terre » et « Les fruits de la mer », inversées sur le wiki, y sont déjà corrigées.
// Chaque ligne est rattachée à un succès par ses paliers et ses Miles (scripts/lib/associer-miles.js), pas par son nom ;
// en cas de chiffres différents, le tableur fait foi (écarts affichés ci-dessous au lancement).
const { lireFandom, associer } = require('./lib/associer-miles');
const FANDOM = lireFandom(fs.readFileSync(path.join(__dirname, 'miles-nook-fr.tsv'), 'utf8'));

// Conditions en français, par numéro du tableur : traduites par Nook Dex à partir de la colonne « Achievement Criteria »
// (et de Nookipedia pour les trois succès de la 3.0, sans condition dans le tableur). Les nombres de chaque palier
// sont affichés à part : la condition ne décrit que l'action.
const CONDITIONS_FR = {
  1: "S'installer sur l'île et rejoindre le programme Miles Nook",
  2: 'Attraper des poissons',
  3: "Enregistrer des espèces de poissons différentes dans l'encyclopédie",
  4: 'Parler à chacun de tes habitants dans la même journée (compté en jours)',
  5: 'Attraper des insectes',
  6: "Enregistrer des espèces d'insectes différentes dans l'encyclopédie",
  7: 'Apprendre des recettes de bricolage',
  8: 'Attraper des créatures marines en plongée',
  9: "Enregistrer des espèces de créatures marines différentes dans l'encyclopédie",
  10: "Fabriquer des outils à l'établi",
  11: "Fabriquer des meubles à l'établi",
  12: "Personnaliser des meubles ou des outils à l'établi",
  13: 'Récupérer du bois en tapant sur les arbres',
  14: 'Apprendre des recettes de cuisine',
  15: 'Cuisiner des plats',
  16: 'Casser des outils à force de les utiliser',
  17: 'Taper un rocher à la pelle et en tirer les 8 matériaux',
  18: 'Déterrer ton premier fossile',
  19: 'Faire expertiser des fossiles par Thibou',
  20: 'Déterrer ton premier gyroïde',
  21: 'Toucher des gyroïdes différents',
  22: 'Vendre des mauvaises herbes',
  23: 'Planter des graines de fleurs (replanter des fleurs ne compte pas)',
  24: 'Arroser des fleurs',
  25: "Planter des arbres (planter un fruit ou replanter un arbre ne compte pas)",
  26: 'Vendre des fruits',
  27: 'Planter chaque sorte de fruit : cerise, orange, poire, pêche, pomme et noix de coco',
  28: 'Planter des arbustes (replanter un arbuste ne compte pas)',
  29: 'Planter des pousses de légumes (replanter ne compte pas)',
  30: 'Récolter des légumes',
  31: 'Vendre des coquillages',
  32: 'Déterrer des palourdes',
  33: 'Pêcher des déchets (canettes, pneus, bottes)',
  34: "Pêcher des poissons d'affilée sans en laisser filer un seul",
  35: 'Agrandir ta maison',
  36: "Obtenir le rang S à l'Académie des Joyeux Décorateurs",
  37: 'Placer des meubles dans ta maison',
  38: 'Ranger des objets dans le stockage de ta maison',
  39: "Changer l'extérieur de ta maison",
  40: 'Rendre service aux habitants (par exemple rapporter un objet perdu)',
  41: 'Apprendre des gestes',
  42: "Prendre ta première photo avec l'appli Appareil photo du NookPhone (la capture d'écran ne compte pas)",
  43: 'Modifier ton passeport pour la première fois',
  44: 'Ouvrir ton NookPhone 10 fois',
  45: 'Ouvrir ton NookPhone 1 000 fois',
  46: 'Commander dans le catalogue Nook Shopping',
  47: 'Ajouter des meubles différents à ton catalogue',
  48: 'Réussir des tâches Miles Nook+',
  49: 'Acheter un objet dans une boutique pour la première fois',
  50: 'Vendre un objet dans une boutique pour la première fois',
  51: "Payer tes frais d'installation avec des Miles Nook",
  52: 'Dépenser des clochettes dans les boutiques',
  53: 'Acheter des navets pour la première fois',
  54: 'Gagner des clochettes en revendant des navets',
  55: 'Rembourser ton premier prêt immobilier en clochettes',
  56: "Écrire ton premier message sur le panneau d'affichage",
  57: 'Envoyer des lettres',
  58: 'Attraper les puces d\'un habitant',
  59: 'Attraper ta première mue de cigale',
  60: "Attraper 5 guêpes d'affilée sans t'enfuir ni te faire piquer",
  61: 'Enterrer ta première graine de trappe',
  62: 'Te faire piquer par une guêpe pour la première fois',
  63: "T'évanouir pour la première fois à cause d'un scorpion ou d'une tarentule",
  64: 'Tomber dans une trappe pour la première fois',
  65: 'Donner une fausse œuvre d\'art au musée',
  66: "Faire tomber dans l'eau un cadeau abattu au lance-pierre, pour la première fois",
  67: 'Abattre des ballons au lance-pierre',
  68: 'Poser des clôtures',
  69: 'Faire des bonshommes de neige parfaits',
  70: 'Faire un vœu sur des étoiles filantes',
  71: "Placer des meubles à l'extérieur",
  72: "Changer le drapeau puis la mélodie de l'île pour la première fois",
  73: "Avec l'appli Remod'île : poser un chemin, modifier l'eau, puis construire ou détruire une falaise",
  74: "Aider Follet à retrouver les morceaux de son esprit",
  75: 'Aider Gulliver à réparer son communicateur',
  76: 'Assister aux concerts de Kéké',
  77: "Acheter à Rounard des œuvres d'art qui s'avèrent authentiques",
  78: 'Donner des pétoncles à Pascal',
  79: 'Partir en excursion avec Amiral',
  80: 'Prendre un café chez Robusto (compté en jours)',
  81: "Participer à l'échauffement collectif (compté en jours)",
  82: "Décorer des chambres de l'hôtel",
  83: "Accompagner à l'hôtel des touristes perdus",
  84: 'Déposer les objets de bricolage demandés dans la boîte du ponton',
  85: 'Devenir très ami avec des habitants',
  86: "Assister à l'anniversaire d'habitants",
  87: 'Jouer le jour de ton anniversaire',
  88: 'Participer à un tournoi de pêche à chaque saison',
  89: "Participer à un concours d'insectes à chaque saison",
  90: 'Participer à la fête du Nouvel An',
  91: 'Changer de tenue avec une armoire pour la première fois',
  92: "Créer ou modifier un motif avec l'appli Motifs pour la première fois",
  93: "Créer ou modifier un motif avec l'appli Motifs Pro pour la première fois",
  94: 'Déterrer des clochettes dans un point brillant pour la première fois',
  95: 'Trouver des meubles en secouant les arbres',
  96: "S'équiper de chaque outil en or : pelle, filet, canne à pêche, arrosoir, hache et lance-pierre",
  97: "Visiter l'île d'un autre joueur (les îles mystères ne comptent pas)",
  98: "Recevoir d'autres joueurs sur ton île",
  99: 'Jouer des jours différents',
};

// « Lad; Lass » → deux mots possibles (selon le personnage).
const mots = t => String(t || '').split(';').map(x => x.trim()).filter(Boolean);
const entier = (v, quoi) => { const n = Number(String(v).replace(/[\s,]/g, '')); if (!Number.isInteger(n)) throw new Error(`${quoi} : « ${v} » n'est pas un nombre`); return n; };

const achievements = JSON.parse(fs.readFileSync(SOURCE, 'utf8')).Achievements;
if (!Array.isArray(achievements) || !achievements.length) throw new Error("Onglet « Achievements » introuvable dans " + SOURCE);

// 1) Les succès, paliers et Miles du tableur (ils font foi).
const tableur = achievements.map(x => {
  const nb = entier(x['Num of Tiers'], x.Name);
  const paliers = [];
  for (let i = 1; i <= nb; i++) {
    paliers.push({
      objectif: entier(x[`Tier ${i}`], `${x.Name} palier ${i}`),
      miles: entier(x[`Tier ${i} Reward`], `${x.Name} Miles ${i}`),
      titres: [...mots(x[`Tier ${i} Modifier`]), ...mots(x[`Tier ${i} Noun`])],
    });
  }
  return { x, numero: x['#'], nomEn: x.Name, paliers };
});

// 2) Les lignes du wiki, rattachées par leurs paliers et leurs Miles.
const asso = associer(FANDOM.rangs, tableur);
if (asso.nonAssocies.length || asso.sansLigne.length) {
  throw new Error(`Wiki : lignes non associées ${asso.nonAssocies.map(r => `${r.ligne} ${r.nom}`).join(', ') || 'aucune'} ; `
    + `succès sans ligne ${asso.sansLigne.map(s => s.nomEn).join(', ') || 'aucun'}`);
}

// 3) Les succès complets.
const succes = tableur.map(({ x, numero, paliers }) => {
  const cat = CATEGORIES[x['Internal Category']];
  if (!cat) throw new Error(`Catégorie inconnue : ${x['Internal Category']} (${x.Name})`);
  const fr = asso.paires.get(numero);
  return {
    id: x['Internal Name'],
    numero,
    nomEn: x.Name,
    nomFr: fr.nom,
    ...(fr.objectif ? { objectifFr: fr.objectif } : {}),
    ...(fr.description ? { descriptionFr: fr.description } : {}),
    conditionFr: CONDITIONS_FR[numero] || (() => { throw new Error(`${x.Name} : condition en français manquante`); })(),
    condition: x['Achievement Criteria'] || '',
    categorie: x['Internal Category'],
    pictogramme: cat[1],
    version: x['Version Added'],
    paliers: paliers.map((p, i) => {
      const w = fr.paliers[i];
      // Titre français affiché seulement si le wiki donne les deux parties ; sinon (« ? ») le titre anglais reste.
      return {
        ...p,
        ...(w.primaire ? { titrePrimaireFr: w.primaire } : {}),
        ...(w.secondaire ? { titreSecondaireFr: w.secondaire } : {}),
        ...(w.primaire && w.secondaire ? { titresFr: [w.primaire, w.secondaire] } : {}),
      };
    }),
  };
});

const donnees = {
  _description: "Succès Miles Nook de New Horizons (sans les tâches Miles Nook+). Fabriqué par scripts/miles-nook.js : ne pas modifier à la main, sauf pour corriger un nom français (puis le reporter dans le script).",
  sources: [
    { nom: 'ACNH Data Spreadsheet, onglet Achievements (paliers, Miles, titres, version, identifiants internes)', url: 'https://tinyurl.com/acnh-sheet', licence: 'données communautaires, pas de licence indiquée' },
    { nom: 'Nookipedia, Nook Miles (recoupement des paliers et des Miles)', url: 'https://nookipedia.com/wiki/Nook_Miles', licence: 'CC BY-SA 4.0' },
    { nom: 'Wiki Animal Crossing Fandom, Miles Nook (noms, objectifs, descriptions et titres de passeport français)', url: 'https://animalcrossing.fandom.com/fr/wiki/Miles_Nook', licence: 'CC BY-SA' },
    { nom: 'nookmiles.carrd.co (ajouts de la 3.0)', url: 'https://nookmiles.carrd.co/', licence: 'site de fans' },
  ],
  categories: Object.fromEntries(Object.entries(CATEGORIES).map(([k, [nom, pictogramme]]) => [k, { nom, pictogramme }])),
  succes,
};
fs.writeFileSync(SORTIE, JSON.stringify(donnees, null, 1) + '\n');
const SAUT = '\n  ';
if (FANDOM.remarques.length) console.log('Remarques sur le wiki :' + SAUT + FANDOM.remarques.join(SAUT));
if (asso.ecarts.length) console.log('Chiffres différents entre le wiki et le tableur (le tableur est gardé) :' + SAUT + asso.ecarts.join(SAUT));
console.log(`${succes.length} succès, ${succes.reduce((s, x) => s + x.paliers.length, 0)} paliers → ${path.relative(RACINE, SORTIE)}`);
