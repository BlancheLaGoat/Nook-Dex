# Amitié & photos (Wild World) — design court

## Pourquoi
Aider à obtenir les photos des villageois de Wild World avec des règles lues dans le code du jeu (désassemblage de la
ROM européenne ADMP), sans rien inventer : chaque règle garde son niveau de certitude (certain / probable / communauté).

## Ce qui est fait
1. Page « Amitié & photos » (menu Outils, Wild World seulement) : guide, « Vérifier ma lettre », calculateur,
   lecture de la sauvegarde.
2. Notation d'une lettre, reproduite comme le code du jeu :
   - chargement : chaque entrée coupée à 3 caractères, casse gardée (« Xmas » → « Xma ») ; une entrée qui contient une
     majuscule est morte (jamais reconnue, bug du jeu) ; espaces en trop nettoyés ;
   - notation : 128 premiers caractères du corps (1 octet par caractère dans le jeu), mise en minuscules, découpe en
     mots (espaces, retours à la ligne, ponctuation) ; mot reconnu si ses 3 premiers caractères sont une entrée
     (entrée de 2 lettres : mot exact) ; premier caractère hors a-z → jamais reconnu ; une même entrée compte au plus
     2 fois par lettre ; N ≥ 3 et R ≥ ceil(N/4) → bonne (+3, +5 avec objet) ; N ≥ 2 → mauvaise (−3) ; sinon 0.
3. Calculateur : amitié actuelle (0 par défaut) + cadeau → lettres pour 80 (0 → 80 avec cadeau = 16).
4. Sauvegarde (offsets de Leaflet, schema.js, MIT) : villageois à 0x8A3C + v × 0x700, identifiant à +0x6CB (0xFF =
   vide), 8 souvenirs de 0x68 octets à +0x0 ; joueur du souvenir : u16 à +0xA (0 = vide) comparé à l'identifiant du
   joueur (+0x2280) ; amitié s8 à +0x54 ; drapeaux u16 à +0x64, bit 0x10 = photo donnée (Leaflet l'appelle « Gave you
   a gift »). Noms : liste de Leaflet (identifiant → nom anglais), nom français via data/ww/photos.json.

## Approches
- Retenue : module de calcul pur (lib/lettres-ww.js) + données générées (scripts/amitie-ww.js → data/ww/amitie.json)
  + une vue, comme le magasin de Nook. Testable, et DE/IT/ES = une liste de plus.
- Écartées : listes codées en dur dans la vue (pas testable, pas extensible) ; lecture des .txt au lancement
  (format de saisie, pas de données de l'appli).

## Non-objectifs
Pas de modification de la sauvegarde ; pas de commit (fait par l'utilisatrice) ; pas de DE/IT/ES pour l'instant.

## Choix faits par le constructeur (à vérifier)
- Ponctuation = tout caractère de ponctuation Unicode ; les chiffres et symboles restent dans le mot.
- Mise en minuscules par toLowerCase (la table exacte du jeu n'est pas fournie).
