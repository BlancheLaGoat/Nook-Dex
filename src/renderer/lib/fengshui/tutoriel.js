// Feng shui : textes du tutoriel (page « Comment ça marche ? » et bulles du premier lancement du simulateur).
// Chaque phrase reprend une règle du moteur (lib/fengshui/<jeu>.js), avec les mêmes sources ; ce qui y est
// « à vérifier » l'est aussi ici (aVerifier: true). Les effets des couleurs viennent du moteur (REGLES[jeu].effets).
// Testé par tests/fengshui-tutoriel.test.js.

export const CREDITS = [
  { nom: 'Décompilation ac-decomp (ACreTeam)', licence: 'Règles GameCube vérifiées dans la décompilation ac-decomp (ACreTeam), domaine public (CC0)', url: 'https://github.com/ACreTeam/ac-decomp' },
  { nom: 'Décompilation acww-decomp (banatic)', licence: 'Règles Wild World vérifiées dans la décompilation acww-decomp (banatic), domaine public (CC0)', url: 'https://github.com/banatic/acww-decomp' },
  { nom: 'Nookipedia, « Fêng shui »', licence: 'texte sous licence CC BY-SA', url: 'https://nookipedia.com/wiki/F%C3%AAng_shui' },
  { nom: 'Wiki Animal Crossing FR (Fandom), « Feng Shui »', licence: 'texte sous licence CC BY-SA', url: 'https://animalcrossing.fandom.com/fr/wiki/Feng_Shui' },
  { nom: 'gamerjournalist.com', licence: 'source secondaire, pour New Horizons (toutes les pièces, 1 500 points au maximum)', url: 'https://gamerjournalist.com' },
];

// schema : la pièce dessinée en exemple (mêmes zones que le simulateur).
export const SECTIONS = {
  gc: {
    titre: 'Animal Crossing (GameCube)',
    schema: { largeur: 6, profondeur: 6, orange: true },
    principe: [
      'Toutes les pièces de la maison comptent : la pièce principale, l’étage et le sous-sol sont additionnés. Un objet d’une couleur feng shui rapporte de la chance s’il est entièrement dans la zone de sa couleur, une seule fois, quelle que soit sa taille.',
      'Jaune à l’ouest : +4 argent. Rouge à l’est : +4 objets. Orange au nord et vert au sud : +2 argent et +2 objets. Porte-bonheur, n’importe où : +4 argent et +4 objets.',
      'Règles vérifiées dans le code du jeu (décompilation ac-decomp).',
    ],
    pieges: [
      { texte: 'Un meuble à cheval sur deux zones ne rapporte rien du tout.' },
      { texte: 'Un objet qui a une face, dans une zone, collé au mur qu’il regarde, fait perdre 10 de chance argent et 2,5 de chance objets, même s’il n’a pas de couleur feng shui.' },
      { texte: 'La chance objets du feng shui s’arrête à 20 pour toute la maison : 5 objets rouges ou porte-bonheur suffisent. Avec la prédiction de Katrina, le jeu la borne entre −30 et 50 ; l’argent ne descend pas sous −80.' },
      { texte: 'Dans la petite pièce (4 × 4), la zone n’a qu’une rangée pour les objets d’une case, deux pour les plus grands.' },
    ],
    astuces: [
      'Les porte-bonheur comptent où qu’ils soient : garde-les pour le milieu de la pièce, qui n’a pas de zone.',
      'Un grand meuble ne rapporte pas plus qu’un petit : pour remplir les zones, préfère les petits objets.',
      'Tourne les objets qui ont une face vers l’intérieur de la pièce (la flèche du simulateur montre où ils regardent).',
    ],
    // Effets d'après le code du jeu, sur la chance lue par le jeu (A = argent, O = objets) : feng shui de toute la
    // maison + prédiction de Katrina, puis bornes (argent −80 au moins, objets entre −30 et 50).
    effets: [
      { couleur: 'red', texte: 'Tom Nook : objets rares à O + 5 % et peu courants à 35 % si O ≥ 0 ; sinon rares à 5 % et peu courants à O + 35 %.' },
      { couleur: 'red', texte: 'Rounard sous sa tente : objet de Rounard à 50 + O % (entre 50 et 70). Ballons : la chance d’en voir un monte de O / 50 × 2,5 % de plus à chaque passage raté.' },
      { couleur: 'yellow', texte: 'Points brillants : 30 000 clochettes à 2 × A / 40 %, 10 000 à 10 × A / 40 %, sinon 1 000. Sac de clochettes enterré dans un point brillant : arbre à argent à 50 + A / 2 %.' },
      { couleur: 'yellow', texte: 'Rocher à clochettes : 386 + 0,6 × A images pour le taper (A compté jusqu’à 100). Récompenses des villageois : plus grosses quand A monte (jusqu’à × 8).' },
      { couleur: 'special', texte: 'Prédiction de Katrina : « chance argent » +100 argent (points brillants à 30 000 et arbre à argent à coup sûr), « chance objets » +30 objets, « malchance » −50 argent et −30 objets.' },
    ],
  },
  ww: {
    titre: 'Wild World',
    schema: { largeur: 6, profondeur: 6 },
    principe: [
      'Jaune dans les 2 colonnes ouest, rouge dans les 2 colonnes est, vert dans les 2 rangées sud. Un meuble entièrement dans la zone compte 1 par couleur qui correspond : rouge/noir = 1 rouge, rouge/rouge = 2 rouges.',
      'Les 5 pièces de la maison sont additionnées pour la chance. Dans chaque pièce, chaque couleur comptée rapporte 100 points HHA.',
      'Règles vérifiées dans le code du jeu (décompilation acww-decomp).',
    ],
    pieges: [
      { texte: 'Un meuble ne compte que s’il tient entièrement dans la zone de sa couleur.' },
      { texte: 'Un meuble qui a une face, posé contre un mur et tourné vers lui, enlève 100 points HHA (mais pas de chance).' },
      { texte: 'Le jeu garde chaque total de la maison sur un octet : au-delà de 255, il repart à 0.' },
      { texte: 'Les objets qui ne sont pas des meubles (outils, vêtements…) ne comptent pas, et chacun posé au sol enlève 1 point HHA.', aVerifier: true },
    ],
    astuces: [
      'Le jaune compte double pour l’argent : prix plus bas chez les villageois (−3 par jaune), récompenses plus grosses (+4 par jaune) et arbre à argent plus probable.',
      'Le rouge et le vert font tirer plus souvent le groupe d’objets le plus rare chez Tom Nook et des objets rares chez Rounard.',
      'Les cases des coins du sud sont à la fois jaunes (ou rouges) et vertes : un objet jaune/vert y compte pour les deux couleurs.',
    ],
    // Effets d'après le code du jeu (totaux de toute la maison ; J = jaune, R = rouge, V = vert).
    effets: [
      { couleur: 'yellow', texte: 'Objets que les villageois te vendent : − 3 × J clochettes ; ce qu’ils t’offrent pour les tiens : + 3 × J ; leurs récompenses en clochettes : + 4 × J.' },
      { couleur: 'yellow', texte: 'Rocher à clochettes : + J × 960 / 4096 images pour le taper. Arbre à argent (sac enterré avec la pelle dorée) : + J / 25 % de chances.' },
      { couleur: 'red', texte: 'Tom Nook : le groupe d’objets le plus rare passe de 10 % à 10 + (R + V) / 10 %. Rounard : chaque objet après le 1er est rare avec 50 % + (R + V) / 10.' },
      { couleur: 'green', texte: 'Le vert compte comme le rouge (Tom Nook, Rounard). Rounard, 1er objet : rare avec 50 % + (J + R + V) / 10.' },
    ],
  },
  cf: {
    titre: 'Let’s Go to the City',
    schema: { largeur: 6, profondeur: 6 },
    principe: [
      'Chaque objet a deux couleurs, et chacune compte : un objet jaune/jaune à l’ouest donne 2 jaunes, un objet rouge/noir à l’est donne 1 rouge.',
      'Seule la pièce principale donne de la chance. Chaque objet bien placé rapporte aussi 100 points HRA.',
    ],
    pieges: [
      { texte: 'Si une seule case de l’objet est hors des zones feng shui, il ne compte pas.' },
      { texte: 'Il faut qu’au moins une couleur de l’objet corresponde à une zone qu’il occupe.' },
      { texte: 'Les autres pièces ne donnent pas de chance ; pour leur bonus HRA, on ne sait pas.', aVerifier: true },
    ],
    astuces: [
      'À partir de 73 jaunes, le rocher à clochettes donne un 8e sac.',
      'Les dessus de table comptent : un objet posé sur une table est compté sur la case de la table.',
      'Les vêtements, chapeaux, accessoires et fleurs comptent aussi, et les objets en double comptent chacun.',
    ],
  },
  nl: {
    titre: 'New Leaf',
    schema: { largeur: 6, profondeur: 6 },
    principe: [
      'Dans la pièce principale (4 × 4, 6 × 6 ou 8 × 8), jaune à l’ouest, rouge à l’est, vert au sud.',
      'Chaque objet bien placé rapporte 300 points à l’Académie de Happy Home.',
    ],
    pieges: [
      { texte: 'Objet bicolore : rouge/noir rapporte 1 point, rouge/rouge 2 points (wiki FR, sans précision du jeu).', aVerifier: true },
      { texte: 'Un objet de plusieurs cases doit tenir entièrement dans la zone (règle de Wild World, non précisée pour New Leaf).', aVerifier: true },
      { texte: 'L’effet du vert : « argent et objets » dans le tableau de Nookipedia, mais les effets listés ne parlent que d’objets.', aVerifier: true },
    ],
    astuces: [
      'Le jaune fait baisser les prix chez les villageois et chez Rounard : pratique avant un gros achat.',
      'Les meubles personnalisables changent de couleurs : choisis celles de ta variante dans le simulateur.',
      'Essaie « ✨ Remplir automatiquement » : il range les objets de la pièce pour en placer le plus possible.',
    ],
  },
  nh: {
    titre: 'New Horizons',
    schema: { largeur: 8, profondeur: 6 },
    principe: [
      'Un objet jaune à 2 cases ou moins du mur ouest, rouge près du mur est, vert près du mur sud : chaque mur ainsi validé rapporte 500 points HHA.',
      'Toutes les pièces comptent, avec 1 500 points au maximum par pièce (source secondaire : gamerjournalist.com).',
    ],
    pieges: [
      { texte: 'Dans New Horizons, le feng shui ne change pas la chance : il ne rapporte que des points HHA.' },
      { texte: 'Les objets muraux comptent aussi, mais il n’y a pas de mur au sud : on les accroche aux murs nord, ouest ou est.' },
      { texte: 'Un objet compte s’il a au moins une case dans la bande de 2 cases le long du mur.', aVerifier: true },
    ],
    astuces: [
      'Un seul objet de la bonne couleur suffit pour valider un mur : inutile d’en mettre plus.',
      'Un objet mural rouge accroché au mur est suffit à le valider, sans prendre de place au sol.',
      'Dans un coin du haut, un objet mural est sur le mur ouest ou est : le bouton « Accrocher au mur nord » le déplace.',
    ],
  },
};

// Bulles du premier lancement du simulateur (cible : partie de l'écran mise en avant).
export const BULLES = [
  { cible: '.fs-plan', titre: 'Ta pièce', texte: 'Les couleurs montrent les zones : jaune à l’ouest, rouge à l’est, vert au sud. Les cases coupées en deux comptent pour les deux couleurs.' },
  { cible: '.fs-catalogue', titre: 'Pose des objets', texte: 'Cherche un objet plus bas et touche « + Poser » : il arrive dans la pièce.' },
  { cible: '.fs-gauche', titre: 'Déplace et vérifie', texte: 'Fais glisser un objet à la souris ou au doigt. Entouré en vert, il compte ; en rouge, il ne compte pas : touche-le pour savoir pourquoi.' },
  { cible: '.fs-resultats', titre: 'Le résultat', texte: 'Les points, le bonus et ce que ça change s’affichent ici en direct. Un « ? » signale une règle pas encore sûre.' },
];

export const CLE_BULLES = 'nookdex-fengshui-bulles-vues';
export function bullesDejaVues(stockage) {
  try { return !!(stockage && stockage.getItem(CLE_BULLES)); } catch { return false; }
}
export function marquerBullesVues(stockage) {
  try { if (stockage) stockage.setItem(CLE_BULLES, '1'); } catch { /* stockage indisponible : les bulles reviendront */ }
}
