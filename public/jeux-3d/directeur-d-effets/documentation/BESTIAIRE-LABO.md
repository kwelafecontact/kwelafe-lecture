# Bestiaire des insectes de La Réunion (labo du Directeur d'effets)

Statut : version 2.4, 57 insectes, non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad. Aucun moteur modifié. Atelier, pas un jeu : ni score, ni récompense, ni série, ni voix.

## Version 2.5 : les insectes ne traversent plus rien (23 décembre 2026)

Demande de KWélafé, comme pour les animaux, la basse-cour, le lagon, le potager et les fleurs : ce qui se touche ne se traverse pas.

- **Se poser** : avant d'arriver, l'insecte cherche sur son support une place où ses ailes, son corps et ses antennes tiennent (il tourne, se décale, fait le tour de la tige), avec de l'espace au-dessus pour repartir. Il arrive par un côté dégagé.
- **Posé ou en marche** : le corps se soulève ou se penche juste assez pour ne rien traverser ; devant un obstacle il s'arrête et tourne. Coincé, il se décale.
- **Pattes** : la cheville reste au-dessus de ce que touche le pied, le genou s'écarte si la patte passerait à travers une feuille, un pied ne se pose pas de l'autre côté d'un bord. La hanche du cafard était sous le sol : son corps est un peu plus haut.
- **Antennes** : celle qui rencontre une feuille ou la terre se lève et reste dessus.
- **Vol** : il contourne feuilles, troncs et murs ; un pas qui entrerait dans la matière glisse le long. Bloqué derrière un mur, il cherche par où passer.
- **Caméra** : elle n'entre plus dans un mur, un tronc ou une pierre.
- **Monarque africain** : ses ailes gauche et droite portaient des noms croisés dans le modèle, il les repliait sous lui, à travers la fleur. Il les referme maintenant au-dessus du dos.
- **Plantes** (refaites dans Blender, `outils/insectes-blender/supports.py`, `pied()` et `serrer()`) : liane patte poule, bois d'ortie, citronnier, letchi, palme et vigne marronne étaient des rameaux coupés suspendus en l'air ; leur tige descend maintenant jusque dans la terre. Les letchis se touchent sans entrer l'un dans l'autre, les folioles de la liane sont écartées.

Mesure `tests/contacts-insectes-browser.cjs` (57 insectes, tous leurs gestes, cinq secondes chacun ; un point compte quand il est passé à travers de plus de 2 % de la longueur du corps). `avant` se rejoue avec l'argument du même nom (`?contacts=0`) ; les plantes sont alors déjà les nouvelles.

| Passé à travers le décor | Avant | Après |
|---|---|---|
| Pattes, posé | 8,99 % | 0,44 % |
| Corps, posé | 0,34 % | 0,02 % |
| Ailes, posé | 0,86 % | 0,09 % |
| Antennes, posé | 0,56 % | 0,11 % |
| Corps, en vol | 0,05 % | 0,01 % |
| Ailes, en vol | 0,22 % | 0,17 % |
| Images de vol qui traversent une surface | 99 sur 26 469 | 8 sur 27 098 |
| Corps des larves et des jeunes | 0,76 % | moins de 0,01 % |

Reste : l'aile arrière d'une libellule dans la touffe de joncs, l'antenne très longue de la sauterelle quand elle saute, une patte de guêpe au bord d'une alvéole, les ailes en plein battement près d'une feuille, et des pattes repliées contre le ventre quand un coléoptère fait le mort. Le grillon qui s'enterre, la femelle qui pond ou perce entrent dans la terre ou la plante exprès. Le temps de calcul baisse : chaque pied cherche son appui dans une grille au lieu de regarder tous les triangles du support (`toucherVite`, même point trouvé sur les 864 essais comparés). La mesure des 57 insectes passe de sept minutes et demie à une minute seize sur la même machine, en rendu logiciel ; la fluidité sur iPhone et iPad n'est pas mesurée. `?contacts=0` coupe. `creer()` n'est changé que pour les ailes du monarque et la hauteur du cafard ; les copies des jeux restent en version 1.

## Version 2.4 : douze insectes de plus (23 décembre 2026)
- **Demande de KWélafé** : au moins dix de plus, la bébête coco d'abord. Bébête coco (*Oryctes rhinoceros*, mâle, femelle, larve), ton jacques (*Batocera rufomaculata*), bébête tortue (*Aspidimorpha quinquefasciata*), charançon *Cratopus sumptuosus* (vert ou cuivré), henotesia de Bourbon (*Heteropsis narcissus borbonica*), rhadama (*Junonia rhadama*, mâle et femelle), sphinx du liseron (*Agrius convolvuli*) et sa chenille, criquet arboricole (*Anacridium melanorhodon*), petite guêpe verte (*Trichrysis lusca*), mouche des fleurs (*Allograpta borbonica*), punaise rouge (*Dysdercus fasciatus*) et son jeune, demoiselle à queue bleue (*Ischnura senegalensis*, mâle et femelle).
- **Présence à La Réunion** : vérifiée une par une dans GBIF le 23 décembre 2026, plus les publications citées dans chaque fiche. Dix ont des photos prises dans l'île. **Bébête coco et petite guêpe verte : aucune photo libre de l'île**, modèles faits d'après des photos d'ailleurs ; la fiche le dit.
- **Noms péi** : bébête coco, ton jacques et bébête tortue sont attestés ; les neuf autres cases restent vides. « Mouche des fleurs », « punaise rouge » ou « petite guêpe verte » sont des noms descriptifs, pas des noms péi.
- **Outils** : `coleopteres3.py`, `papillons3.py`, `odonates3.py`, `sauteurs2.py`, `hymenopteres4.py`, `dipteres2.py`, `hemipteres2.py` ; `oryctes`, `locusta` et `sphinx` reçoivent des options, sans changer les modèles d'avant ; matière `verre` dans `kwi.py` (bord clair de la bébête tortue) ; dernières fausses pattes des chenilles mieux attachées ; plante `patate` dans `supports.py`. Rangés dans les fichiers existants, aucun fichier de plus.
- **Code** : quinze gestes nouveaux ; `allure` et `pas` dans une fiche règlent le vol et la marche d'une seule espèce ; `PROCHE` donne à une famille nouvelle les mouvements d'une famille connue.
- **Sources qui se contredisent** : larve de la bébête coco (7 à 8 mois de cycle selon la FDGDON, deux ans selon l'ONF) ; ton jacques, origine Inde ou Madagascar, larve de six mois à deux ans. Les deux versions sont écrites.
- **À confirmer** : statut (indigène ou introduit) de sept espèces ; presque tous les battements, vitesses et envergures sont des repères ; le bleu du rhadama et le métal de la guêpe verte sont approchés.

## Version 2.3 : la guêpe maçonne (23 décembre 2026)
- **Un insecte de plus** : *Sceliphron fuscum*, noire, ailes ambrées, taille fine comme un fil, 22 mm (femelle). Modèle `outils/insectes-blender/hymenopteres3.py`, dans `modeles/hymenopteres.glb` ; les 18 modèles d'avant sont identiques. Famille de mouvement `maconne` : au repos, les ailes sont couchées sur le dos et ne se plient pas en long comme celles de la guêpe jaune. Support `nid-boue` dans `supports.py`.
- **Présence à La Réunion** : Bordage 1912 (observée sur l'île), Madl 2014, et deux photos iNaturalist (R. Lupoli, La Possession, 2022 ; J.-J. Argoud, Dos d'Âne, 2002). GBIF, consulté le 23 décembre 2026 : cinq données pour l'île, dont deux avec photo. Aucun nom péi trouvé : la ligne reste vide.
- **Gestes sourcés** (Bordage 1912) : rouler une boulette de boue, bâtir la tête en bas, endormir une araignée, dormir à l'abri avec d'autres, s'arrêter quand il pleut. Battements d'ailes et envergure : repères.
- Son nid, du premier au dernier jour, est dans « La chaîne de la vie » (`KWFX-ECOSYSTEME.md`).

## Version 2.2 : lot D, grillon, sauterelle, criquet, cigale, punaise et cétoine (22 décembre 2026)
- **Six insectes de plus** : grillon à deux taches (*Gryllus bimaculatus*, mâle et femelle), sauterelle à tête en pointe (*Ruspolia differens*, verte et brune), criquet migrateur (*Locusta migratoria*, brun et vert), cigale (*Fractuosella breoni*), punaise verte (*Nezara viridula*, verte ou à collier, avec les petits et le jeune), cétoine des fleurs (*Oxycetonia versicolor*, rouge et noire). Et le **mâle du phasme épineux**, qui manquait.
- **Présence à La Réunion** : vérifiée espèce par espèce (GBIF, observations avec photos, et publications citées dans chaque fiche).
- **Outils** : `sauteurs.py`, `hemipteres.py`, cétoine paramétrée dans `coleopteres2.py`, mâle dans `phasmes.py`, plantes `fougere` et `graminee` dans `supports.py` ; un seul fichier de plus, `modeles/sauteurs.glb`. Correction dans `kwi.py` : un modèle réduit gardait une hauteur de corps fausse après le premier niveau de détail.
- **Code** : saut balistique (`sauter`), ailes de devant qui se frottent (`b.chant`, `b.frotte`), ailes en toit de la cigale, rostre qui descend, 25 gestes nouveaux ; `formes` dans `MODELES` pour les espèces à deux couleurs ; `pour` sur un geste réservé à un sexe.
- **Chant** : bouton « Écouter son chant », seulement chez le grillon mâle et la sauterelle, seulement après un toucher. `sons/chants.mp3` est fabriqué par `outils/insectes-sons/regler.py` à partir de deux bruitages ElevenLabs, ramenés aux mesures publiées : 5,7 kHz et quatre coups d'archet par strophe pour le grillon (trois à cinq selon Doherty 1985), 14 kHz et 160 coups par seconde pour la sauterelle. Ce ne sont pas des enregistrements. La durée des coups et des pauses est un repère. Le chant se tait quand le geste finit, quand la page est cachée ou quand le labo sort de l'écran. Mesuré sur le fichier, pas écouté. La cigale reste muette : aucune description de son chant n'a été trouvée.

### Limites du lot D
- **Grillon endémique *Creolandreva* : non fait.** Aucune photo n'a pu être ouverte (celles du Muséum sont derrière un contrôle anti-robot, laissé tel quel). Sans photos, pas de modèle.
- Cigale : trois photos libres seulement (une femelle vivante, un mâle de collection), complétées par la description de Boulard 1988 ; tous ses gestes sont des repères.
- Statut (indigène ou introduit) du grillon, de la sauterelle, du criquet, de la punaise et de la cétoine : à confirmer, l'INPN n'a pas pu être consulté.
- Aucun nom péi n'a été trouvé pour ces insectes : la case reste vide, rien n'est inventé.

## Version 2.1 : quinze insectes de plus (22 décembre 2026)
- **Lot A** : bébête l'argent (vole élytres presque fermés), chipèque pardon brune et verte, rhinocéros de Bourbon mâle et femelle, mouche charbon, mouche bleue et ses larves, voilier des citronniers et sa chenille.
- **Lot B** : phasme du palmiste rouge (jeune et adulte), phasme épineux (peut abandonner une patte), sphinx tête de mort et sa chenille.
- **Lot C** : *Trithemis annulata haematina*, *Diplacodes lefebvrii*, *Ceriagrion glabrum* (mâles et femelles), *Zygonyx torridus*, *Neptis dumetorum*.
- **Outils** : `papillons2.py`, `chenilles.py`, `coleopteres2.py`, `hymenopteres2.py`, `odonates2.py`, `phasmes.py` ; mantes et phasmes sont rangés dans `marcheurs.glb`, le reste dans les fichiers de famille et `papillons-2.glb`. Plantes ajoutées : palme de palmiste rouge, vigne marronne, letchis, citronnier.
- **Code** : familles `sphinx`, `tenthrede`, `cetoine`, `mante` (pattes ravisseuses repliées, `b.frappe`), `phasme` (`pattePerdue`) dans `kwelafe-insectes.js` ; 35 gestes nouveaux dans `insectes-vie.js` ; `decorStade`, `perchesStade`, `fratrie` dans les fiches ; l'œil se dégage tout seul quand une feuille cache l'insecte.
- **Ce qui ne ressemble pas encore ou reste incertain** : rhinocéros modelé d'après une seule photo libre de l'espèce, complétée par d'autres *Oryctes* ; mâle du phasme épineux non modelé (fait depuis, en 2.2) ; taches blanches de la bébête l'argent plus régulières que sur certaines photos ; bandes sombres des ailes de *Diplacodes* discrètes ; une partie des photos de la mante verte ne vient pas de La Réunion ; tailles, battements et vitesses sans mesure publiée, donc « repère ». Aucun son ajouté : le cri du sphinx est montré sans bruit.

## Version 2 (22 décembre 2026)
Les 23 premiers insectes sont refaits dans Blender par `outils/insectes-blender/` (`python3 fabriquer.py <famille|tout> <dossier>`, puis `../bestiaire-blender/alleger.cjs`). Les `.blend` sont gardés dans `blend/`, un GLB par famille dans `jeux/bestiaire-labo/modeles/`, trois niveaux de détail par insecte.

- **Modèles** : corps en segments, poils, yeux, antennes propres à la famille, six pattes articulées avec pied et griffes, quatre ailes (deux et deux balanciers pour les mouches et moustiques), dessus et dessous différents, nervures, transparence. Toutes les couleurs sont peintes : aucune photo n'est recopiée. Tailles réelles, 1 unité = 1 cm.
- **Vraies poses** : au repos chaque insecte est sur sa plante, un mur, un fruit, une pierre ou son nid, pieds au contact (cinématique inverse, pied planté pendant la marche). Vanesse, salamide, danaïde et monarque se tiennent sur quatre pattes : chez ces papillons, les deux de devant sont réduites et repliées.
- **Comportements** (`insectes-vie.js`) : faim, fatigue, peur, curiosité, arbre de comportement de `KwFX_UNREAL`, au moins six gestes par espèce dont un à lui seul ici, réactions à la personne, à l'heure, à la chaleur, à la pluie et au vent.
- **Stades** : chenille du papillon la pâture, ver blanc du hanneton, œuf, larve et nymphe du moustique tigre.
- **Labo** (`index.html`, `labo.js`) : décoller, se poser, marcher, se nettoyer, au repos, vie libre ; dessus, côté, face, dessous, silhouette ; comparaison de deux insectes à la même échelle ; mâle ou femelle ; stades ; rival, groupe (instances et boids de KwFX Perf) ; fiche pour l'école ; photos et vidéos observées avec auteurs et licences (`references.json`). Pour une espèce protégée ou menacée, aucun lieu n'est donné et le lien mène à la fiche.
- **Ancien modèle** : `?blender=0`. `creer()` rend tout de suite l'ancien modèle puis le nouveau le remplace (`b.pret`). Il faut un importmap « three » dans la page ; sans lui, l'ancien modèle reste, sans erreur.
- **Jeux** : les copies de Paille-en-queue et de Koup la kann restent en version 1 (`outils/synchroniser-bestiaire.cjs` refuse d'écraser sans `--forcer`). Pêche de rivière appelle le module du labo et garde l'ancien modèle.

### Limites
- Vidéos : aucune vidéo libre de l'espèce exacte de La Réunion pour la plupart ; les gestes ont été réglés sur des espèces voisines, puis marqués « repère ».
- Salamide : aucune photo libre, modèle fait d'après des planches et des descriptions, reflet nacré non rendu.
- Comparaison aux photos faite à l'œil sur captures, pas mesurée. Fluidité sur tablette non mesurée.
- La fiche de chaque insecte dit dans « À faire valider » ce qu'un entomologiste doit relire avant un usage à l'école.

Test : `python3 tests/bestiaire-labo-browser.py` (modèles, pieds posés, décollage, retour au support, stades, comparaison, ancien modèle, mise en page, section du Directeur).

# Historique : version 1 (12 au 21 décembre 2026)

Statut : version 1.0, non Stable. Mesuré dans Chromium (rendu logiciel SwiftShader) seulement, non testé sur iPhone/iPad. Aucun moteur modifié. Ce n'est pas un jeu : aucune règle de jeu, aucune récompense.

## Ce qui est implémenté
- 23 espèces fabriquées par le code (`jeux/bestiaire-labo/kwelafe-bestiaire.js`, données dans `bestiaire-donnees.js`) : 8 papillons (papillon la pâture mâle et femelle, vanesse de Bourbon, salamide d'Augustine, danaïde de Goudot, monarque africain, eurema, azuré porte-queue), 5 libellules et demoiselles, guêpe jaune, abeille, 2 moustiques, 2 mouches, hanneton, coccinelle, cafard, fourmi.
- Corps de révolution, ailes à contour courbe avec texture dessinée (taches, bordures, nervures, transparence), antennes, 6 pattes.
- Vol : battements à la fréquence réelle de la fiche. Au-delà de 14 battements montrés par seconde, l'œil ne les suit plus : le modèle montre un flou de mouvement (ailes fantômes) au lieu de les mimer. Boutons de temps : Auto, Réel, 1/4, 1/10, 1/30, 1/100.
- Comportements propres à chaque famille : papillon qui monte à chaque battement et plane, libellule en patrouille avec demi-tours et vol stationnaire, guêpe en zigzag, moustique lent et hésitant, mouche par saccades, coccinelle et hanneton qui marchent puis ouvrent les élytres et s'envolent.
- Marche des marcheurs et pattes au sol : cinématique inverse à deux segments, allure en trépied alterné.
- Fiche par espèce : chaque valeur est marquée `source` (publiée) ou `repère` (estimation à valider), plus une liste « À valider » et les sources.
- Références visuelles : illustrations de KWélafé quand elles existent, et photos libres cherchées dans le navigateur par `iakwfx/references.js` (Wikimedia Commons, iNaturalist). Copie fidèle seulement si la licence le permet, sinon relevé seul.

## Utiliser un insecte dans un jeu
```js
import * as THREE from '../commun/three.module.js';
import { creer } from '../bestiaire-labo/kwelafe-bestiaire.js';   // même instance de three
const b = creer('abeille', { graine: 3, echelle: 1 });             // 1 unité = 1 cm
b.zone = { cx: 0, cz: 0, r: 200, ymin: 30, ymax: 160 };            // où il peut aller
scene.add(b.objet);
// chaque image : b.maj(dt)
```
`b.regler({ ralenti: 'auto' | 0.25, etat: 'vol' | 'pose' })`. Brancher KwFX Perf (instancing, LOD) avant d'en mettre des dizaines dans une scène.

## Limites connues, à dire honnêtement
- Les modèles sont construits d'après les descriptions publiées (morphologie, couleurs). La bascule sur des photos de référence se fait dans le navigateur de la personne : le poste de travail de développement n'a pas pu télécharger d'images (Wikimedia a répondu 429). Les modèles n'ont donc pas été comparés photo par photo ici. À faire à l'ouverture, espèce par espèce.
- « Bébête l'argent » : n'est pas le poisson d'argent (précisé par KWélafé le 12 déc.) ; le lépisme est supprimé, l'espèce réelle reste à identifier.
- Désaccord de sources : couleur des taches de bordure de la femelle du papillon la pâture (blanche selon Wikipédia, jaune selon Futura et l'UICN). Signalé dans la fiche.
- Fréquence de battement du moustique : sources divergentes (environ 480 à plus de 800 Hz). Valeur marquée `repère`.
- Les 23 espèces ne sont pas « tous les insectes de l'île » : environ 28 papillons, 17 à 24 libellules, 12 moustiques, 9 à 10 mouches des fruits existent. Lot suivant : ajouter les espèces manquantes, les coléoptères et les punaises.
- Pas de vrai décollage ni de pose sur une plante, pas d'interaction entre insectes.

## Test
`python3 tests/bestiaire-labo-browser.py` : 23 espèces construites et animées, flou et ralenti, marche, mise en page (paysage et portrait), section et boutons du Directeur.

## Lot 1b : modèles recalés sur des photos et planches libres (12 décembre 2026)
- Papillon la pâture : plages turquoise du mâle et taches crème de la femelle, d'après une planche Iconographia Zoologica (domaine public).
- Anax empereur : couleurs confirmées sur une photo de Commons (abdomen bleu, thorax vert).
- Guêpe jaune : ailes ambrées, corps orangé, pattes longues et orangées (photo CC BY-SA de Tapas Kumar Halder).
- Moustique tigre : taches blanches sur les flancs de l'abdomen, dos noir (photo CDC, domaine public). Limite : les anneaux blancs des pattes ne sont pas encore dessinés.
- Mouche domestique : yeux rouge sombre, thorax gris rayé, abdomen orangé (photo GFDL de Muhammad Mahdi Karim).
- Limites : comparaison à l'œil sur captures d'écran (images non téléchargeables ici), 18 espèces restent à comparer, iNaturalist bloque le navigateur par vérification anti-robot.

## Lot 1c : papillons et coléoptères recalés (12 décembre 2026)
- Vanesse de Bourbon : brun, bande orange en biais, points blancs à l'apex, bord orange et ocelles rouges (photo prise à La Réunion, Jason Berger, CC BY 4.0).
- Danaïde de Goudot : brun chaud sombre vers le corps, quelques points blancs, rangée de taches crème au bord de l'aile arrière (spécimen É. Hue et J. Kergourlay, CC BY-SA 4.0).
- Monarque africain : orange chaud, apex noir à bande blanche, bords noirs à points blancs, taches noires de l'aile arrière (photo Jee et Rani Nature Photography, CC BY-SA 4.0).
- Eurema : jaune vif, bordure sombre seulement à l'apex de l'aile avant (spécimen NSG group, CC0).
- Azuré porte-queue : dessus bleu-violet gris, bord brun-gris (spécimens MHNT de Commons).
- Coccinelle : 3 points par élytre plus un point commun, taches crème aux coins avant du thorax (photo CC BY-SA 3.0).
- Salamide : seule la planche de Boisduval 1833 (domaine public) existe. Elle montre le dessous, brun et crème (feuille morte), qui n'est pas modélisé : seul le dessus nacré l'est.
- Hanneton de la canne : aucune photo libre trouvée, modèle inchangé, à valider.
- Limites : comparaison à l'œil sur captures d'écran, ailes arrière encore trop étroites pour la vanesse, dessous des ailes non modélisé.

## Lot 1d (12 décembre 2026)
Vanesse et salamide : ailes arrière élargies d'après la photo de Jason Berger. Abeille : thorax doré, abdomen orangé (photo Didier Descouens, CC BY-SA 4.0). Moustique commun : bandes plus discrètes (genre Culex, photo Alvesgaspar, CC BY-SA 3.0, Culex pipiens). Mouche des fruits : tête orangée, thorax sombre, abdomen orangé (photo Daniel Feliciano, CC BY-SA 4.0, Ceratitis capitata). Comparaison à l'œil sur captures. Reste à comparer : demoiselles, cafard, fourmi, lépisme. Non testé sur iPhone/iPad.

Lépisme supprimé (12 déc.) : 23 espèces. Reste à comparer : demoiselles, cafard, fourmi.
## Lot 1e (12 décembre 2026)
Cafard : élytres acajou rougeâtre, pronotum plus clair à tache rousse, antennes plus longues, d'après la photo de Gary Alpert (CC BY 2.5, Periplaneta americana). Demoiselles : aucune photo libre de Pseudagrion punctum ni de Coenagriocnemis reuniensis sur Commons, modèles inchangés, à valider. Fourmi : brun roux au lieu de brun très sombre, d'après la photo de Penarc (CC BY-SA 4.0, Linepithema humile ; espèce signalée seulement, pas forcément la fourmi la plus courante). Comparaison à l'œil. Non testé sur iPhone/iPad.

## Lot 2a : mouvements (12 décembre 2026)
Marche : tangage latéral et petite montée à chaque pas (démarche en tripode), seulement quand l'insecte avance. Vol : inclinaison dans les virages d'après la vitesse de lacet mesurée, nez qui plonge à l'accélération et se relève au freinage, zigzag du moustique, trajectoires en arcs de l'abeille, descente amortie à l'atterrissage. Réglages choisis d'après le comportement connu de ces insectes, sans mesure sur des vidéos : à valider à l'œil. Test : 23 espèces × vol et marche, 300 pas, sans erreur. Non testé sur iPhone/iPad.

## Lot 2b : passe sur les visuels (12 décembre 2026)
Abeille : abdomen orangé à fines bandes sombres, bout sombre réduit (il était presque entièrement noir). Hanneton : pattes brun foncé et plus fines (elles étaient de gros blocs noirs). Contrôle sur captures des 23 espèces, à l'œil. Non testé sur iPhone/iPad.

## Lot 2c : relecture des 23 captures (12 décembre 2026)
Relecture espèce par espèce des captures. Corrections : cafard au corps plus épais et aux pattes plus courtes (moins « araignée »), azuré plus bleu-violet (`depart`, `base`). Constat sans correction faute de photo libre : ailes des papillons de la pâture, de la danaïde et de la monarque un peu étroites, dessous de la salamide non modélisé, arrière de l'abeille encore trop sombre, mouches (domestique, des fruits) aux proportions approximatives, demoiselles inchangées. Comparaison faite à l'œil sur captures Chromium (rendu logiciel), non testé sur iPhone/iPad.

## Lot 2d : papillon la pâture d'après les photos de KWélafé (12 décembre 2026)
Sept photos fournies par KWélafé (mâle noir à plages turquoise, femelle brune à plages bleu pâle, dessous brun à taches blanches). Mâle : bande de six cases sur l'aile avant, grande plage et rangée de sept taches sur l'arrière-aile, turquoise plus vif ; femelle : bleu pâle (et non crème), quatre taches avant, huit taches de bordure ; arrière-aile élargie, bord festonné et lobe arrondi (plus de longue queue). Le dessous des ailes n'est pas modélisé. Comparaison à l'œil sur captures Chromium, non testé sur iPhone/iPad.

## Lot 2e : danaïdes d'après les photos de KWélafé (12 décembre 2026)
Cinq photos fournies (dessus, dessous et vue de profil), qui montrent le monarque américain Danaus plexippus, pas une espèce de La Réunion : elles ont servi pour la forme et la structure seulement. Arrière-aile plus large et presque ronde (monarque africain et danaïde de Goudot), aile avant un peu plus large, bords noirs plus épais à doubles rangées de points blancs, veines fines. La couleur et les taches du monarque africain (Danaus chrysippus) restent celles relevées sur la photo de Commons. Dessous des ailes (jaune à veines brunes sur les photos) non modélisé. Comparaison à l'œil sur captures Chromium, non testé sur iPhone/iPad.

## Rendu : Studio, Plein air, Macro (21 décembre 2026)
Le labo charge KwFX Chaîne (sixième lot « réalisme »). Section « Rendu » :

- **Plein air** (par défaut quand la chaîne est là) : ciel calculé, soleil de l'heure choisie (matin, midi, après-midi, soir), sol en mousse, ombres en cascade dont la portée suit le zoom (cinq fois la distance de la caméra à l'insecte), ombres de contact dont le rayon suit aussi le zoom, anti-crénelage temporel en profil haut.
- **Macro** : profil ciné, avec la mise au point sur l'insecte et l'arrière-plan adouci.
- **Studio** : le rendu d'avant, fond uni et grille de 1 m, pour mesurer.

`?chaine=0` garde le labo d'avant ; `?rendu=studio` ou `?rendu=macro` choisit le rendu à l'ouverture. Le module `kwelafe-bestiaire.js` et les données ne sont pas modifiés : la chaîne change la lumière et l'image, pas les modèles. L'insecte projette son ombre mais n'en reçoit pas sur lui-même. Test : `tests/kwfx-chaine-browser.cjs`. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.
