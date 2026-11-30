// « Outils dorés » : comment obtenir chaque outil doré, jeu par jeu (écran vues/outils-or.js).
// Sources : Nookipedia (article « Golden tool », « Trading game », pages des objets de la GameCube ;
// noms français des personnages : rubrique « Names in other languages » de leur page).
// Un outil obtenu est une coche ordinaire du profil (elements["outils-or:<id>"].obtenu) : elle est enregistrée
// et synchronisée comme les autres coches, sans champ de profil en plus.
// Ce fichier ne fait que des données et des calculs (pas d'affichage) : il est testé par tests/outils-or.test.js.

export const CATEGORIE = 'outils-or';

export const OUTILS = [
  { id: 'pelle', nom: 'Pelle dorée', icone: '⛏️' },
  { id: 'hache', nom: 'Hache dorée', icone: '🪓' },
  { id: 'filet', nom: 'Filet doré', icone: '🦋' },
  { id: 'canne', nom: 'Canne à pêche dorée', icone: '🎣' },
  { id: 'lance-pierre', nom: 'Lance-pierre doré', icone: '🎈' },
  { id: 'arrosoir', nom: 'Arrosoir doré', icone: '🚿' },
];

// Pour chaque jeu et chaque outil : comment l'obtenir (« comment »), ce qu'il a de plus (« plus ») et
// « verifier » quand une partie de l'info n'est pas sûre. Un outil qui n'existe pas dans le jeu a « absent ».
const TORTIMER_FILET = "Attrape tous les insectes du jeu : Tortimer t'attend ensuite devant ta maison pour te l'offrir.";
const TORTIMER_CANNE = "Attrape tous les poissons du jeu : Tortimer t'attend ensuite devant ta maison pour te l'offrir.";
const PELLE_ENTERREE = 'Enterre une pelle normale, attends 1 journée et déterre-la : elle est devenue une pelle dorée.';
const ARBRE_ARGENT = 'En enterrant des clochettes avec elle, un arbre à argent peut pousser : 3 sacs de 30 000 clochettes.';
const BALLON = n => `Abats ${n} ballons en tout : un ballon doré passe ensuite. Abats-le pour récupérer le lance-pierre doré.`;
const TROIS_BILLES = 'Il tire 3 billes à la fois.';
const ARROSE_9 = "Il arrose 9 cases d'un coup (un carré de 3 × 3 devant toi).";
const RECETTE_NH = outil => `Fabrication : 1 ${outil} + 1 pépite d'or.`;

export const PAR_JEU = {
  gc: {
    pelle: {
      comment: "Enterre une pelle normale dans un endroit du sol qui brille : un arbre doré pousse à la place. Une fois l'arbre adulte, secoue-le : la pelle dorée tombe.",
      plus: 'Elle déterre parfois 100 clochettes au hasard.',
    },
    hache: {
      comment: 'Garde une ville parfaite 15 jours de suite, puis va au puits aux souhaits : Larzac, son esprit, te la donne.',
      plus: 'Elle ne casse jamais (une hache normale casse au bout de 72 coups).',
    },
    filet: { comment: "Attrape tous les insectes du jeu : le lendemain, Tortimer t'attend devant ta maison pour te l'offrir.", plus: 'Il attrape sur une zone plus large.' },
    canne: { comment: "Attrape tous les poissons du jeu : le lendemain, Tortimer t'attend devant ta maison pour te l'offrir.", plus: 'Son leurre est meilleur.' },
    'lance-pierre': { absent: "Le lance-pierre n'existe pas dans ce jeu : il arrive dans Wild World." },
    arrosoir: { absent: "L'arrosoir doré n'existe pas dans ce jeu : il arrive dans Wild World, avec les roses dorées." },
  },
  ww: {
    pelle: { comment: PELLE_ENTERREE, plus: ARBRE_ARGENT },
    hache: {
      comment: "Suis la chaîne d'échanges avec les visiteurs : chacun te donne un objet pour le suivant. Une étape ne peut avancer que le jour où le bon personnage est en ville.",
      etapes: [
        'Achète une graine de navet rouge à Porcella (la vendeuse de navets du dimanche), plante-la et récolte le navet rouge.',
        'Donne le navet rouge à Morsicus (le morse affamé) : il te donne un turban… ou autre chose, au hasard.',
        "Donne le turban à Sarah (la chamelle des tapis) : elle te donne un siège de massage… ou autre chose, au hasard.",
        'Donne le siège de massage à Tortimer : il te donne un pétoncle.',
        "Donne le pétoncle à Pascal (la loutre). Il te demande si tu as fait tomber une hache dorée ou argentée : choisis la dorée (la première réponse) pour la recevoir. Si tu choisis l'argentée, il repose la question.",
      ],
      plus: "Elle ne casse jamais. Si Morsicus ou Sarah te donnent le mauvais objet, recommence depuis Porcella. Le siège de massage peut ensuite être recommandé au catalogue : pratique pour refaire la fin de la chaîne.",
    },
    filet: { comment: TORTIMER_FILET, plus: null },
    canne: { comment: TORTIMER_CANNE, plus: null },
    'lance-pierre': { comment: BALLON(14), plus: TROIS_BILLES },
    arrosoir: {
      comment: "Garde une ville parfaite 15 jours de suite : Opélie ou Élisabec te le donne à la mairie. Suis ta série dans l'écran « Ville parfaite et arrosoir en or ».",
      plus: 'Il sert à obtenir les roses dorées (avec une rose noire, voir « Fleurs hybrides »).',
    },
  },
  cf: {
    pelle: { comment: PELLE_ENTERREE, plus: ARBRE_ARGENT },
    hache: {
      comment: "Jette une hache normale dans la fontaine de la place : Shivava, la fée de la fontaine, peut te rendre une hache dorée (ou argentée). C'est une question de chance : recommence avec une autre hache si besoin.",
      plus: 'Elle ne casse jamais.',
    },
    filet: { comment: TORTIMER_FILET, plus: null },
    canne: { comment: TORTIMER_CANNE, plus: null },
    'lance-pierre': { comment: BALLON(14), plus: TROIS_BILLES },
    arrosoir: { comment: 'Garde une ville parfaite 15 jours de suite : Opélie ou Élisabec te le donne à la mairie.', plus: ARROSE_9 },
  },
  nl: {
    pelle: { comment: "Achète 50 sacs d'engrais à la jardinerie : Racine te donne alors la pelle dorée.", plus: `${ARBRE_ARGENT} Enterrer de l'engrais en même temps augmente les chances.` },
    hache: { comment: 'Achète 50 jeunes arbres ou jeunes cèdres à la jardinerie : Racine te donne alors la hache dorée.', plus: 'Elle laisse parfois des souches aux motifs spéciaux.' },
    filet: { comment: "Attrape tous les insectes du jeu, puis participe à un concours d'insectes : Djarod te l'offre.", plus: null },
    canne: { comment: "Attrape tous les poissons du jeu, puis participe à un concours de pêche : Castor te l'offre.", plus: null },
    'lance-pierre': { comment: BALLON(16), plus: TROIS_BILLES },
    arrosoir: { comment: 'Garde une ville parfaite 15 jours de suite : Marie te le donne à la mairie.', plus: ARROSE_9 },
  },
  nh: {
    pelle: { comment: "Aide Gulliver 30 fois en tout (le réveiller sur la plage et retrouver les pièces de son communicateur) : il t'envoie la recette par la poste.", plus: `Elle casse au bout de 200 coups (2 fois plus qu'une pelle normale). ${RECETTE_NH('pelle')}` },
    hache: { comment: 'Casse 100 haches en tout : tu apprends la recette tout seul.', plus: `Elle casse au bout de 200 coups (2 fois plus qu'une hache normale). ${RECETTE_NH('hache')}` },
    filet: { comment: "Donne tous les insectes au musée : le musée t'envoie la recette par la poste.", plus: `Il casse au bout de 90 prises (3 fois plus qu'un filet normal). ${RECETTE_NH('filet')}` },
    canne: { comment: "Donne tous les poissons au musée : le musée t'envoie la recette par la poste.", plus: `Elle casse au bout de 90 prises (3 fois plus qu'une canne normale). ${RECETTE_NH('canne à pêche')}` },
    'lance-pierre': { comment: 'Abats 300 ballons en tout : un ballon doré passe ensuite. Il contient la recette.', plus: `Il casse au bout de 60 tirs (3 fois plus qu'un lance-pierre normal). Il ne tire qu'une bille. ${RECETTE_NH('lance-pierre')}` },
    arrosoir: { comment: 'Fais monter ton île à 5 étoiles : Marie te donne la recette au bureau des résidents.', plus: `Il casse au bout de 180 arrosages (3 fois plus qu'un arrosoir normal). ${RECETTE_NH('arrosoir')}` },
  },
};

// Les outils d'un jeu, dans l'ordre d'OUTILS, avec leur fiche (ceux qui n'existent pas dans le jeu à la fin).
export function outilsDuJeu(jeuId) {
  const fiches = PAR_JEU[jeuId] || {};
  const liste = OUTILS.filter(o => fiches[o.id]).map(o => ({ ...o, ...fiches[o.id] }));
  return [...liste.filter(o => !o.absent), ...liste.filter(o => o.absent)];
}

export function estObtenu(profil, id) {
  const st = profil && profil.elements && profil.elements[`${CATEGORIE}:${id}`];
  return !!(st && st.obtenu);
}

export function compterObtenus(profil, jeuId) {
  const outils = outilsDuJeu(jeuId).filter(o => !o.absent);
  return { obtenus: outils.filter(o => estObtenu(profil, o.id)).length, total: outils.length };
}
