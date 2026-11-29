// Succès Miles Nook de New Horizons (écran Succès, onglet Miles Nook).
//
// Lit, sans le modifier : sources/sheet/acnh.json (onglet « Achievements » du tableur ACNH, mises à jour 2.0 et 3.0
// comprises). Les tâches Miles Nook+ (quotidiennes, au hasard) n'y sont pas : elles ne sont pas listées.
// Écrit data/nh/miles-nook.json.
//
// Recoupé avec Nookipedia (page Nook Miles) : mêmes paliers et mêmes Miles, sauf « Writing a Cookbook? » où Nookipedia
// donne 20 au premier palier ; le tableur (10) est confirmé par les notes de la mise à jour 2.0.
// Noms français : millenium.org (liste des succès Miles Nook, déc. 2024, avant la 3.0). Quatre correspondances sont
// déduites (marquées non officielles) ; les trois succès de la 3.0 n'ont pas encore de nom français (nom anglais affiché).
// Titres de passeport : en anglais pour l'instant (aucune source française trouvée).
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

// Noms français (millenium.org/guide/361449.html), par numéro du tableur. « ? » devant = correspondance déduite.
const NOMS_FR = {1:'Miles de Bienvenue',2:'Pêcheur sachant pêcher',3:'Ichtyologue insulaire',4:'Dis Bonjour !',5:'Pas bêbête !',6:'Tout ce qui grouille',7:'Bricollection',8:'Le fin du fin des fonds',9:"La bosse de l'abysse",10:"Bricolage d'outillage",11:'Bricolage de meubles',12:'Déco perso',13:'Bûcherons bûcheur',14:'Les recettes du bonheur',15:'Délices de miles',16:'La casse ça paye',17:'Des cailloux à la pelle',18:'Fossiles, vrais miles',19:'Expertise de Fossiles',20:'Oh, un gyroïde !',21:'À la chasse aux gyroïdes',22:'Adieu la mauvaise herbe',23:'Flower Power',24:"L'arroseur arrosé",25:'Forestation',26:"Corne d'abondance",27:'Fruits pour tous les goûts',28:'La passion des pousses',29:'Retour à la terre',30:'Frais les légumes',31:'Les Fruits de la mer',32:'Pêche à la palourde',33:'Déchets pêchés',34:'Maître-pêcheur',35:'Maison de rêve',36:'Décorateur décoré',37:"De l'art de meubler",38:"Un peu d'ordre",39:'Déco à la chaîne',40:'Aider son prochain',41:'La tactique des mimiques',42:"Y'a pas photo",43:'Passeport en ordre',44:"?Accro à l'écran",45:'?Profane du Nookphone',46:'Amples emplettes',47:'Collectionnite',48:'Chaîne de Miles',49:"L'achat qui rapporte",50:'Seconde main',51:'Prêt payé !',52:'Perce-oseille',53:'Capitalisme vert',54:'Clochettisation des navets',55:"Crédit c'est fini !",56:"Avantages de l'affichage",57:"L'amitié n'attend pas",58:'Attrape-puces',59:'Souvenirs et mues',60:'Les belles guêpes !',61:'Je pense, donc je puits',62:'Des miles dard-dard',63:'Évanoui ? Oui, oui !',64:'Au fond du trou',65:'Faussaire de famille',66:'Trésor englouti',67:'Cadeaux du ciel',68:"L'allure de la clôture",69:'Artiste en neige',70:'Vœux pas pieux',71:'Terre meuble',72:"(Nom de ville) dans l'âme",73:"Remod'île",74:'Follement secret',75:'Au secours du naufragé',76:'GG, Kéké !',77:"?L'art en partage",78:'Paie ton pétoncle',79:'Larguez les amarres',80:'Un café et ça repart',81:'1, 2, 3, on se bouge !',85:'?Amitié florissante',86:"Fête d'anniversaire",87:'Joyeux anniversaire !',88:'Tournoi de pêche !',89:'Insectosafari',90:'Nouvel an, nouveaux miles',91:'Armoir à mode',92:'Changement de décor',93:'Pro des motifs',94:'Six pièces sous terre',95:'Mobilier perché',96:'Des outils en or',97:'Le bonjour aux voisins',98:'Promouvoir son île',99:'Labeur quotidien'};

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

const succes = achievements.map(x => {
  const nb = entier(x['Num of Tiers'], x.Name);
  const cat = CATEGORIES[x['Internal Category']];
  if (!cat) throw new Error(`Catégorie inconnue : ${x['Internal Category']} (${x.Name})`);
  const fr = NOMS_FR[x['#']] || null;
  const paliers = [];
  for (let i = 1; i <= nb; i++) {
    paliers.push({
      objectif: entier(x[`Tier ${i}`], `${x.Name} palier ${i}`),
      miles: entier(x[`Tier ${i} Reward`], `${x.Name} Miles ${i}`),
      titres: [...mots(x[`Tier ${i} Modifier`]), ...mots(x[`Tier ${i} Noun`])],
    });
  }
  return {
    id: x['Internal Name'],
    numero: x['#'],
    nomEn: x.Name,
    nomFr: fr ? fr.replace(/^\?/, '') : null,
    ...(fr && fr.startsWith('?') ? { nomFrNonOfficiel: true } : {}),
    conditionFr: CONDITIONS_FR[x['#']] || (() => { throw new Error(`${x.Name} : condition en français manquante`); })(),
    condition: x['Achievement Criteria'] || '',
    categorie: x['Internal Category'],
    pictogramme: cat[1],
    version: x['Version Added'],
    paliers,
  };
});

const donnees = {
  _description: "Succès Miles Nook de New Horizons (sans les tâches Miles Nook+). Fabriqué par scripts/miles-nook.js : ne pas modifier à la main, sauf pour corriger un nom français (puis le reporter dans le script).",
  sources: [
    { nom: 'ACNH Data Spreadsheet, onglet Achievements (paliers, Miles, titres, version, identifiants internes)', url: 'https://tinyurl.com/acnh-sheet', licence: 'données communautaires, pas de licence indiquée' },
    { nom: 'Nookipedia, Nook Miles (recoupement des paliers et des Miles)', url: 'https://nookipedia.com/wiki/Nook_Miles', licence: 'CC BY-SA 4.0' },
    { nom: 'millenium.org, liste des succès Miles Nook (noms français)', url: 'https://www.millenium.org/guide/361449.html', licence: 'contenu du site (noms officiels du jeu)' },
    { nom: 'nookmiles.carrd.co (ajouts de la 3.0)', url: 'https://nookmiles.carrd.co/', licence: 'site de fans' },
  ],
  categories: Object.fromEntries(Object.entries(CATEGORIES).map(([k, [nom, pictogramme]]) => [k, { nom, pictogramme }])),
  succes,
};
fs.writeFileSync(SORTIE, JSON.stringify(donnees, null, 1) + '\n');
console.log(`${succes.length} succès, ${succes.reduce((s, x) => s + x.paliers.length, 0)} paliers → ${path.relative(RACINE, SORTIE)}`);
