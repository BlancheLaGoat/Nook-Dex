# Feng shui : ce qui reste à vérifier

Le simulateur n'invente aucune règle. Quand les sources manquent ou se contredisent, il garde la lecture la plus
probable, la marque « à vérifier » (dans les données du moteur, dans les résultats et dans le tutoriel) et la liste ici.
Quand le code du jeu est public, c'est **le code qui fait foi**.

Sources :
- **Décompilation acww-decomp** (banatic, CC0) : https://github.com/banatic/acww-decomp — règles Wild World (`clean/main/room_score.c` et fichiers d'effets).
- **Décompilation ac-decomp** (ACreTeam, CC0) : https://github.com/ACreTeam/ac-decomp — règles GameCube
  (`src/game/m_huusui_room_ovl.c`, `include/m_huusui_room.h`, table `src/game/m_huusui_room_ovl_data.inc`), commit 986dce2.
- **Nookipedia**, « Fêng shui » (source principale pour les autres jeux, CC BY-SA) : https://nookipedia.com/wiki/F%C3%AAng_shui
- **Ancienne page Nookipedia** « Feng Shui » : la chance ne vaut que pour la première pièce de la maison (contredit par le code pour la GameCube).
- **Wiki Animal Crossing FR** (Fandom), « Feng Shui » (CC BY-SA) : texte fourni à la main (la page renvoie une erreur 402).
- **gamerjournalist.com** (source secondaire) : New Horizons, toutes les pièces, 1 500 pts au maximum par pièce.
- Couleurs, tailles et pose des objets : tableurs de la communauté ; GameCube : couleur et « face » tirées de la table du jeu (voir `scripts/fengshui.js`).

Règles du moteur : `src/renderer/lib/fengshui/` (un fichier par jeu). Tests : `tests/fengshui.test.js`.

## Résolu grâce au code du jeu

### GameCube (ac-decomp, `m_huusui_room_ovl.c`)

| Point | Avant | Ce que dit le code |
|---|---|---|
| Points par objet ou par case | Par case (lecture de Nookipedia) | **Par objet** : les autres cases d'un meuble sont réservées (pas des meubles), le calcul est fait une fois par meuble. |
| Barème (argent / objets, valeurs finales) | 4, 4, 2, 2, 4 « points » | Jaune ouest 4 / 0 ; rouge est 0 / 4 ; orange nord 2 / 2 ; vert sud 2 / 2 ; porte-bonheur n'importe où 4 / 4. La chance objets est comptée en double (8, 4…), **plafonnée à 40 puis divisée par 2** (arrondie au-dessus) : 20 au plus. Argent sans plafond. |
| Minimums −80 / −30 (Nookipedia) | Appliqués au feng shui | **Pas dans le calcul du feng shui** (aucun minimum) : ils sont appliqués là où le jeu lit la chance (voir « Bornes de la chance »). |
| Pièces | Première pièce seulement | **Toutes** : pièce principale + étage + sous-sol, additionnés avant le plafond. |
| Zone orange | Déduite, à vérifier | **Confirmée** : 2 rangées au nord (`mHsRm_WALL_NTH`). |
| Taille des zones | 2 rangées partout | 2 rangées dans les pièces moyenne, grande, l'étage et le sous-sol ; **petite pièce : 1 rangée pour un objet d'une case, 2 pour les plus grands** (le commentaire du `.h` dit l'inverse ; le code fait foi). Toutes les cases de l'objet dans la zone ; un coin compte pour les deux murs. |
| Tourné vers le mur | Collé au mur, à vérifier | −10 argent et −5 objets bruts (−2,5) si l'objet a une **face** (table du jeu), est **entièrement dans une zone** (même sans couleur), **collé au mur** (1re rangée ou colonne ; au moins 2 cases contre le mur pour un objet de plusieurs cases) et **tourné vers ce mur** (rotation du jeu : 0 sud, 1 est, 2 nord, 3 ouest). |
| Objets sur une table | Comptés comme la case de la table, à vérifier | **Comptés**, avec leur propre case (couche secondaire). |
| Couleurs et faces | Tableur (157 objets colorés) | **Table du jeu** : 190 entrées colorées, 203 avec une face. 157 sont aussi colorées dans le tableur (toutes reliées à nos objets, dont 5 modèles de poissons). Les 33 autres : 10 entrées reliées à **9 objets** (table nénuphar, bonsaï aubépine, Mario Bros, Super Mario Bros, Legend of Zelda — 2 entrées pour le même objet —, 4 ballons) et **23 objets « dummy »** de la version japonaise (kadomatsu, daruma, chat porte-bonheur…), absents de la version européenne. Nous avons donc **166 objets colorés** (157 + 9). Un nom peut avoir une entrée « dummy » avant la vraie (« spring medal » : 0x3058 dummy, 0x32A8 porte-bonheur) : le script garde la vraie. |
| Bornes de la chance (m_private.c) | Absentes du calcul du feng shui | Là où le jeu **lit** la chance (`mPr_GetMoneyPower` / `mPr_GetGoodsPower`) : argent **−80 au moins** (pas de maximum), objets **entre −30 et 50**. |
| Prédiction de Katrina (destiny) | Contradiction de Nookipedia | Ajoutée **avant** les bornes : « chance argent » +100 argent, « chance objets » +30 objets, « malchance » −50 argent et −30 objets. Nookipedia ne se contredisait pas : la malchance enlève, les deux autres ajoutent. Les autres prédictions ne touchent pas la chance. |
| Effets | Textes de Nookipedia | Formules du jeu, sur la chance lue : Tom Nook (`m_shop.c`) objets ≥ 0 → rares objets + 5 %, peu courants 35 % ; < 0 → rares 5 %, peu courants objets + 35 % ; Rounard sous sa tente (`ac_event_manager.c`) objet de Rounard à 50 + objets % (50 à 70), sinon la liste la plus probable ; ballons (`m_fuusen.c`) + objets / 50 × 2,5 % à chaque passage raté ; points brillants (`m_name_table.c`) 30 000 clochettes à 2 × argent / 40 %, 10 000 à 10 × argent / 40 % ; arbre à argent (`bg_item_common.c_inc`) 50 + argent / 2 % ; rocher à clochettes 386 + 0,6 × argent images (argent jusqu'à 100 ; −100 avec « chance argent », bug du jeu) ; récompenses des villageois (`ac_quest_talk_init.c`) × (100 + taux) / 100. Avec « chance argent », points brillants à 30 000 et arbre à argent à coup sûr. |

### Wild World (acww-decomp, `room_score.c` et fichiers d'effets)

Décompilation acww-decomp (banatic, CC0, version coréenne ; même logique attendue que la version européenne) :
https://github.com/banatic/acww-decomp — `clean/main/room_score.c`, `fox_shop.c`, `item_group_order.c`,
`villager_talk_approach.c`, `villager_talk_part.c`, `villager_talk_object.c`, `tile_requests.c`.

| Point | Avant | Ce que dit le code |
|---|---|---|
| Zones (`RoomScore_CountFengShui`) | Schémas de Nookipedia | Jaune = 2 colonnes ouest (toute la hauteur), vert = 2 rangées sud (toute la largeur), rouge = 2 colonnes est ; un coin est dans les deux zones ; bornes = taille réelle de la pièce (`RoomScore_Bounds`). |
| Objets bicolores (`count_inside`) | Wiki FR, à vérifier | **Confirmé** : un meuble entièrement dans la zone compte +1 si sa couleur A correspond et +1 si sa couleur B correspond (rouge/noir = 1, rouge/rouge = 2). Seuls les **meubles** comptent ; les deux couches (objets sur les tables) aussi. Chaque couleur d'une pièce est comptée à 255 au plus. |
| Pièces | Pièce principale seulement | **Les 5 pièces** sont additionnées pour la chance (`RoomScore_CountHouseFengShui`). Bizarrerie du jeu : chaque total est un **octet** et repart à 0 après 255 (signalé dans le simulateur). |
| Bonus HHA (`RoomScore_FengShuiBonus`) | 100 par objet bien placé | **100 par couleur comptée** dans la pièce : 100 × (jaune + rouge + vert) ; un objet jaune/jaune rapporte 200. |
| Tourné vers le mur (`RoomScore_WallPenalty`) | Absent | Pas de malus de chance, mais **−100 HHA** par meuble qui a le drapeau de face (FlagBit4 ; colonne « Facing Wall HRA Deduction » du tableur), posé sur un bord et tourné vers lui (bord gauche + côté 3, droit + 1, haut + 2, bas + 0). Les objets qui ne sont pas des meubles, posés au sol : **−1 HHA** chacun. |
| Effet du jaune | +10 clochettes par point (Nookipedia) | Prix des objets vendus par les villageois **− 3 × jaune** ; ce qu'ils offrent pour tes objets **+ 3 × jaune** ; récompenses en clochettes **+ 4 × jaune** (500 + 4 × jaune) ; rocher à clochettes **+ jaune × 960 / 4096 images** (150 de base) ; arbre à argent (sac de clochettes enterré avec la pelle dorée, une fois par jour) **+ jaune / 25 %** de chances (clochettes / 1000 + jaune / 25, 100 % au plus ; `tile_requests.c`, `TileRequests_BagCodes`). |
| Effets du rouge et du vert | Rouge = objets, vert à vérifier | Le vert compte comme le rouge : t = (rouge + vert) / 10 ; chez Tom Nook, le groupe d'objets le plus rare est tiré à **10 + t %** et le plus courant à **60 − t %** (`item_group_order.c`) ; chez Rounard, chaque objet après le 1er est rare avec **50 % + (rouge + vert) / 10**. |
| Rounard, 1er objet | Absent | Rare avec **50 % + (jaune + rouge + vert) / 10** (`fox_shop.c`). |
| Couleurs des objets | Tableur | La table `FurnitureAlways.color_a / color_b` est lue dans les fichiers de données de la cartouche, **absents de la décompilation** : on garde le tableur (« Color 1 », « Color 2 »). |

## Contradictions entre les sources

| Jeu | Point | Ce que disent les sources | Ce que fait le simulateur |
|---|---|---|---|
| New Leaf | Effet du vert | Tableau de Nookipedia : « argent et objets ». Effets listés (Nookipedia et wiki FR) : seulement des objets. | Objets. |

## Informations absentes des sources

| Jeu | Point | Ce que fait le simulateur |
|---|---|---|
| GameCube | Bonus HRA du feng shui | Aucun (absent du calcul du feng shui du jeu ; le calcul HRA n'a pas été lu). |
| New Leaf | Objets bicolores | Appliqué (wiki FR, sans précision de jeu). |
| New Leaf | Objets de plusieurs cases | Doivent tenir entièrement dans la zone (règle de Wild World). |
| City Folk, New Leaf | Bonus HHA dans les autres pièces que la principale | Calculé, mais signalé « à vérifier » ; pas de chance dans ces pièces. |
| Wild World | Objets « qui ne sont pas des meubles » (−1 HHA au sol) | Outils, vêtements, disques et papeterie d'après Nook Dex ; la liste exacte du jeu (`ItemCode_IsKind1`) est à vérifier. |
| Wild World | Meuble de plusieurs cases contre un mur | Le jeu teste sa case d'ancrage, dont la place est dans une table de la cartouche ; le simulateur teste une case quelconque sur le bord. |
| Wild World | Vêtements, photos, disques K.K. | Pas de couleur dans le tableur : posables, mais ne comptent pas. |
| City Folk | Outils | Pas de couleur dans le tableur : ne comptent pas. |
| New Horizons | Toutes les pièces, 1 500 pts maximum par pièce | Appliqué (source secondaire). |
| New Horizons | « À 2 cases ou moins du mur » | L'objet compte si au moins une de ses cases est dans la bande de 2 cases. |
| New Horizons | Objets de plafond | Ne comptent pas (près d'aucun mur). |
| New Horizons | Objets muraux | Accrochés aux murs nord, ouest ou est seulement : pas de mur au sud (choix validé). Dans un coin du haut, mur ouest ou est par défaut, mur nord au choix. |
| New Leaf, New Horizons | Objets posés sur une table | Comptent comme la case de la table (règle de City Folk). |
