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
