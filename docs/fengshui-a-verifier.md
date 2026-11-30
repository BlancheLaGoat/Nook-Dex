# Feng shui : ce qui reste à vérifier

Le simulateur n'invente aucune règle. Quand les sources manquent ou se contredisent, il garde la lecture la plus
probable, la marque « à vérifier » (dans les données du moteur, dans les résultats et dans le tutoriel) et la liste ici.

Sources :
- **Nookipedia**, « Fêng shui » (source principale, CC BY-SA) : https://nookipedia.com/wiki/F%C3%AAng_shui
- **Ancienne page Nookipedia** « Feng Shui » : la chance ne vaut que pour la première pièce de la maison.
- **Wiki Animal Crossing FR** (Fandom), « Feng Shui » (CC BY-SA) : texte fourni à la main (la page renvoie une erreur 402).
- **gamerjournalist.com** (source secondaire) : New Horizons, toutes les pièces, 1 500 pts au maximum par pièce.
- Couleurs, tailles et pose des objets : tableurs de la communauté (voir `scripts/fengshui.js`).

Règles du moteur : `src/renderer/lib/fengshui/` (un fichier par jeu). Tests : `tests/fengshui.test.js`.

## Contradictions entre les sources

| Jeu | Point | Ce que disent les sources | Ce que fait le simulateur |
|---|---|---|---|
| GameCube | Katrina | Nookipedia dit qu'elle **enlève** 50 (argent) et 30 (objets), puis plus bas qu'elle en **ajoute** 100 et 30. | Non calculé. |
| Wild World | Effet du vert | Tableau de Nookipedia : « chance objets ». Texte : « comme le rouge et le jaune ». | Chance objets. |
| New Leaf | Effet du vert | Tableau de Nookipedia : « argent et objets ». Effets listés (Nookipedia et wiki FR) : seulement des objets. | Objets. |
| GameCube | Points par objet ou par case | Tableau : « 4 points » ; texte : « earns luck for each space that it occupies ». | Par case occupée. |

## Informations absentes des sources

| Jeu | Point | Ce que fait le simulateur |
|---|---|---|
| GameCube | Forme de la zone orange (pas de schéma) | 2 rangées au nord, coins partagés avec le jaune et le rouge (déduit de « comme le vert en bas »). |
| GameCube | « Tourné vers le mur » : l'objet doit-il être **collé au mur** qu'il regarde, ou suffit-il qu'il regarde un mur, même de loin ? | L'objet (qui a une face, d'après le tableur) doit être collé au mur qu'il regarde. |
| GameCube | Bonus HRA du feng shui | Aucun (non indiqué). |
| Wild World | Objets bicolores (rouge/noir = 1, rouge/rouge = 2) | Appliqué (wiki FR, sans précision de jeu). |
| New Leaf | Objets bicolores | Appliqué (wiki FR, sans précision de jeu). |
| New Leaf | Objets de plusieurs cases | Doivent tenir entièrement dans la zone (règle de Wild World). |
| Wild World, City Folk, New Leaf | Bonus HHA dans les autres pièces que la principale | Calculé, mais signalé « à vérifier » ; pas de chance dans ces pièces. |
| Wild World | Vêtements, photos, disques K.K. | Pas de couleur dans le tableur : posables, mais ne comptent pas. |
| City Folk | Outils | Pas de couleur dans le tableur : ne comptent pas. |
| New Horizons | Toutes les pièces, 1 500 pts maximum par pièce | Appliqué (source secondaire). |
| New Horizons | « À 2 cases ou moins du mur » | L'objet compte si au moins une de ses cases est dans la bande de 2 cases. |
| New Horizons | Objets de plafond | Ne comptent pas (près d'aucun mur). |
| New Horizons | Objets muraux | Accrochés aux murs nord, ouest ou est seulement : pas de mur au sud (choix validé). Dans un coin du haut, mur ouest ou est par défaut, mur nord au choix. |
| Tous sauf City Folk | Objets posés sur une table | Comptent comme la case de la table (règle de City Folk). |
