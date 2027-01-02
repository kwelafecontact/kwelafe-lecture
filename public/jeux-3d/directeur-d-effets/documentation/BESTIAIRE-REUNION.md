# Bestiaire de La Réunion : les animaux (22 décembre 2026)

**Les autres îles (24 décembre 2026).** `jeux/bestiaire-reunion/iles.html` range les animaux créés pour d'autres îles : dugong et 206 poissons de Mayotte, zébu de Madagascar, sterne fuligineuse et fou à pieds rouges des Éparses. Aucun animal modelé pour Maurice. Fiches `fiches-iles.js` (source ou repère). Sterne et fou refaits dans Blender d'après des photos libres (CC0, CC BY), avec leurs gestes ; petites mouchetures à l'épaule de la sterne. La basse-cour et les poissons du lagon sont deux parties du Bestiaire ; 17 bêtes de la basse-cour n'ont pas de photo de référence notée et restent à reprendre. Non Stable, mesuré dans Chromium seulement, non testé sur iPhone/iPad.

Labo `jeux/bestiaire-reunion/`, module `kwelafe-fx-bestiaire.js` (`KwFX_BESTIAIRE`, source `jeux/paille-en-queue/lib/commun/`, option `bestiaire` du Cœur, savoir inscrit par le module), section `#animaux` et labo « Bestiaire de La Réunion » du Directeur d'effets. Les 24 insectes de `jeux/bestiaire-labo/` ne sont pas modifiés : ils sont le deuxième onglet du même labo, et servent de proies à l'endormi.

**Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.** Outil de création et d'école, pas un jeu : aucun score, aucune récompense, aucune voix.

## Le lot 1

| Animal | Variantes | Statut | Ce que lui seul fait |
|---|---|---|---|
| Papangue (*Circus maillardi*) | mâle, femelle, jeune de l'année | endémique | la passe de proie en l'air, à deux |
| Endormi (*Furcifer pardalis*) | mâle, femelle, jeune | introduit, gardé pour sa place dans la culture péi | le tir de la langue |
| Tortue verte (*Chelonia mydas*) | femelle, mâle, petite tortue à l'émergence | indigène | brouter l'herbier |

## Le lot 2 : treize oiseaux (version 1.2)

Module `kwelafe-fx-bestiaire-oiseaux.js` (`KwFX_BESTIAIRE_OISEAUX`, option `bestiaire-oiseaux` du Cœur, à charger après `kwelafe-fx-bestiaire.js`), fiches `jeux/bestiaire-reunion/fiches-oiseaux.js`, décors `scenes-oiseaux.js`.

| Oiseau | Variantes | Statut | Décor | Ce qu'il montre de lui |
|---|---|---|---|---|
| Tec-tec (*Saxicola tectes*) | mâle, femelle | endémique | forêt | il vient voir la personne |
| Zoizo la vierge (*Terpsiphone bourbonnensis bourbonnensis*) | mâle, femelle | endémique | forêt | il gobe en plein vol |
| Tuit-tuit (*Lalage newtoni*) | mâle, femelle | endémique | forêt | l'affût actif, branche après branche |
| Merle péi (*Hypsipetes borbonicus*) | adulte | endémique | forêt | son miaulement |
| Zoizo blanc (*Zosterops borbonicus*) | forme grise, forme brune | endémique | forêt | il se pend la tête en bas |
| Zoizo vert (*Zosterops olivaceus*) | adulte | endémique | forêt | il sonde les fleurs |
| Hirondelle de Bourbon (*Phedina borbonica*) | adulte | indigène | falaise | les brins portés au nid |
| Salangane (*Aerodramus francicus*) | adulte | indigène | falaise | la grotte et le nid collé |
| Paille-en-queue (*Phaethon lepturus*) | adulte, jeune | indigène | falaise | le plongeon |
| Pétrel de Barau (*Pterodroma baraui*) | adulte | endémique | falaise | le vol sur les vagues |
| Timize (*Pseudobulweria aterrima*) | adulte | endémique | falaise | les cris depuis le sol |
| Butor (*Butorides striata*) | adulte, jeune | indigène | étang | l'affût et le harpon |
| Poule d'eau (*Gallinula chloropus pyrrhorrhoa*) | adulte, jeune | indigène | étang | la marche sur les plantes flottantes |

- « Timize » : pour la SEOR, c'est le pétrel noir de Bourbon.
- Vingt modèles faits dans Blender (`outils/bestiaire-blender/avifaune.py`, `gabarit.py`, `oiseau.py`, `gestes_oiseau.py`), environ cent dix os et 15 000 triangles au plus près. Trois décors et quatre proies, eux aussi dans Blender (`decor_oiseaux.py`). Reconstruire : `bash outils/bestiaire-blender/tout2.sh <sortie> <blend>`, `python3 decor_oiseaux.py <sortie> <blend>`, `node alleger.cjs <dossier>`.
- Mesures : SEOR, plans nationaux d'actions, AVONET. Quand deux sources se contredisent, la fiche donne les deux : le timize pèse 284,5 g en moyenne sur 78 adultes dans le plan 2021-2030, et 170 à 270 g pour la SEOR ; le modèle suit la première, qui repose sur plus d'oiseaux.
- **Les battements d'ailes de ces treize oiseaux sont calculés (Pennycuick 1996), aucun n'a été relevé sur vidéo.** Les vitesses de vol et les longueurs de saut sont des repères.
- Photos regardées : 16 à 24 par espèce, sept seulement pour le timize, toutes dans des documents publiés. Aucune n'est une texture.
- La falaise rapproche deux lieux réels : les pétrels de Barau nichent entre 2 200 et 2 800 m d'altitude, pas au-dessus de la mer. La fiche le dit.
- Voix : fabriquées avec ElevenLabs d'après les mots des sources (« tec tec », « oaou », miaulement), sans mesure d'enregistrement, contrairement au papangue. **Ne pas s'en servir pour apprendre à reconnaître un chant.** Le cri du butor et les éclaboussures viennent de la sonothèque.
- Seulement deux des formes de couleur du zoizo blanc sont modelées.

## Le lot 3 : lézards verts, chauves-souris, tangue (version 1.3)

Module `kwelafe-fx-bestiaire-terre.js` (`KwFX_BESTIAIRE_TERRE`, option `bestiaire-terre` du Cœur, à charger après `kwelafe-fx-bestiaire.js`), fiches `jeux/bestiaire-reunion/fiches-terre.js`, décors `scenes-terre.js`.

| Animal | Variantes | Statut | Décor | Ce qu'il montre de lui |
|---|---|---|---|---|
| Lézard vert de Bourbon (*Phelsuma borbonica*) | mâle, femelle, jeune | endémique | tronc moussu | il lèche la sève et l'eau des mousses |
| Lézard vert de Manapany (*Phelsuma inexpectata*) | mâle, femelle, jeune | endémique | vacoa du littoral | il prend le pollen des abeilles |
| Petit molosse (*Mormopterus francoismoutoui*) | adulte | endémique | fissure et lampadaire | la sortie en flux au crépuscule |
| Taphien (*Taphozous mauritianus*) | adulte | indigène | cocotier et lampadaire | il veille les yeux ouverts, plaqué au tronc |
| Roussette noire (*Pteropus niger*) | adulte, jeune | indigène | manguier | elle presse le fruit et recrache les fibres |
| Tangue (*Tenrec ecaudatus*) | mâle, femelle, jeune rayé | introduit | sous-bois | les petits en file derrière leur mère |

- Treize modèles et un décor faits dans Blender (`outils/bestiaire-blender/gecko.py`, `chiro.py`, `tangue.py`, `poils.py`, `decor_terre.py`). Reconstruire un animal : `python3 fabriquer.py <module> <variante> <sortie> [blend]`, le décor : `python3 decor_terre.py <sortie> <blend>`, puis `node alleger.cjs <dossier>`.
- Deux moteurs de plus. « Surface » : quatre pattes sur un tronc, une branche ou un sol, avec la pente et la courbure ; le pied à l'appui est un point fixe du support. Mesuré : moins de 1 % des images avec un pied à plus de 4 mm de son appui, 9,5 mm au plus. « Chiro » : départ en se laissant tomber, vol, retournement et accrochage tête en bas.
- Mesures : plan national d'actions des geckos verts 2020-2029, Goodman et al. 2008, Barataud et Giosa 2013, Bonaccorso 2019, Aguillon et al. 2023, plan de conservation de la Roussette noire (2010). Deux désaccords gardés dans les fiches : l'envergure du petit molosse (20 cm dans le guide de la DEAL, 26 à 29 cm pour une espèce voisine au même avant-bras ; le modèle suit l'avant-bras) et celle du taphien (de 18 à 30 cm selon les sources).
- **Battements d'ailes calculés (Pennycuick 1996), aucun relevé sur vidéo.** Aucune mesure trouvée pour la vitesse des lézards ni du tangue : repères.
- Le tangue et une partie des comportements du taphien et de la roussette sont décrits hors de La Réunion ou sur une espèce voisine : la fiche le dit à chaque fois.
- **Aucun lieu n'est donné** pour les geckos et les chauves-souris, ni dans les fiches ni dans les crédits de photos. Les décors sont inventés.
- Le petit molosse dort avec des dormeuses posées une fois dans la fissure (24, 44 ou 70 selon la densité du décor) : elles ne pensent pas, et ne sont plus là la nuit. En vrai, un gîte peut en compter environ 100 000.
- Le sonar est inaudible : dans le labo il est ralenti d'environ dix fois, et la fiche l'écrit.
- Dix-sept sons fabriqués avec ElevenLabs, mesurés et **pas écoutés**.

## Le lot 4 : la mer et la rivière (version 1.0 du module mer)

Module `kwelafe-fx-bestiaire-mer.js` (`KwFX_BESTIAIRE_MER`, option `bestiaire-mer` du Cœur, à charger après `kwelafe-fx-bestiaire.js`), fiches `jeux/bestiaire-reunion/fiches-mer.js`, décors `scenes-mer.js`.

| Animal | Variantes | Statut | Décor | Ce qu'il montre de lui |
|---|---|---|---|---|
| Baleine à bosse (*Megaptera novaeangliae*) | mère, baleineau, mâle chanteur | migrateur | le large | l'allaitement, le chant du mâle, la queue levée avant de sonder |
| Dauphin long bec (*Stenella longirostris*) | femelle, mâle, jeune | indigène | le large | le saut en vrille |
| Grand dauphin de l'Indo-Pacifique (*Tursiops aduncus*) | adulte, jeune | indigène | la côte sableuse | il fouille le sable, tête en bas |
| Tortue imbriquée (*Eretmochelys imbricata*) | jeune, adulte | indigène | le lagon | son bec étroit dans les fentes du corail |
| Bichique, cabot bouche ronde (*Sicyopterus lagocephalus*) | mâle, femelle, alevin | indigène | la rivière | il monte la cascade à la ventouse |
| Anguille marbrée (*Anguilla marmorata*) | adulte, jeune | indigène | la rivière | elle rampe sur la roche mouillée |
| Chevrette (*Macrobrachium australe*) | mâle, femelle grainée | indigène | la rivière | elle franchit la roche en marchant |

- Seize modèles et deux décors faits dans Blender (`outils/bestiaire-blender/cetace.py`, `imbriquee.py`, `poisson.py`, `chevrette.py`, `decor_mer.py`). Le mâle chanteur est le modèle de la mère, un peu plus petit. Le haut de la mer, le ciel, l'écume, la chute d'eau et le lit de la rivière sont calculés dans la page.
- Deux moteurs de plus. « Cétacé » : la queue bat de haut en bas, remontée pour souffler, sonde, sauts en chute libre, vrille dans l'axe du corps. « Rivière » : posé sur quatre appuis, il marche, rampe, nage par bonds ou grimpe ; hors de l'eau et sans appui, il retombe dans le bassin.
- **Battements de queue calculés** (nombre de Strouhal de 0,25, amplitude d'un cinquième de la longueur), aucun relevé sur vidéo. Aucune mesure trouvée pour la vitesse de l'anguille, de la chevrette, du bichique qui grimpe, ni pour la vitesse de la baleine au saut : repères.
- Mesures : plans directeurs de conservation de la baleine à bosse et des deux dauphins à La Réunion, poster des cétacés de Globice, Ratsimbazafindranahaka et al. 2022 (tétée, Madagascar), Fish et al. 2006 (vrille, hors de La Réunion), bilan des tortues imbriquées (CEDTM, HOME-RUN, 2023), fiches de la DEAL (2018), Teichert et al. 2013, ARDA, Office de l'eau. Désaccord gardé dans la fiche : l'altitude atteinte par la chevrette (300 m selon la DEAL, 600 m selon l'ARDA).
- La DEAL note le comportement de la chevrette « inconnu » : les pinces levées et l'aération des œufs viennent d'espèces voisines, comme l'anguille cachée le jour (anguille d'Europe). La fiche le dit.
- La baleine ne mange pas à La Réunion : le labo ne la montre jamais en train de se nourrir. Aucun lieu précis pour les espèces protégées. Le fond est plus proche que dans la réalité, et les groupes sont plus petits : quelques dauphins au lieu d'une soixantaine.
- Dix-huit sons fabriqués avec ElevenLabs, mesurés et **pas écoutés**. Le chant de la baleine et les sifflements sont inventés : ne pas s'en servir pour apprendre un chant ou reconnaître une espèce.

## Le rat, la souris et le chat haret (22 décembre 2026, module terre 1.1)

Trois animaux amenés par l'homme, ajoutés pour que les chasses de la chaîne de la vie soient complètes. Leur fiche le dit, sans en faire des méchants.

- **Modèles** : `outils/bestiaire-blender/mammifere.py`, deux gabarits (rongeur, chat), huit robes et âges : rat gris ardoise, beige et jeune ; souris adulte et jeune ; chat noir, tigré et chaton. Robes du rat, de la souris et du chat noir relevées sur des photos prises à La Réunion ; la robe tigrée est dessinée sans photo de l'île (repère). Aucune photo n'est recopiée.
- **Gestes du rat et de la souris** : manger dans leurs mains, toilette, se dresser, ronger, menace, bond, sommeil en boule.
- **Gestes du chat** : marche, approche ventre à terre, affût, bond, assis, toilette, feuler, s'étirer, sommeil en rond.
- **Moteur « surface » 1.1** : galop, bond, `marche.libre` (les pattes qu'un geste occupe suivent le geste, les autres restent au sol), `marche.deroule` (le talon se lève et l'épaule glisse : sans cela une patte presque droite ne couvre pas sa foulée). Rien ne change pour une fiche qui ne demande pas ces options.
- **Sources** : Parc national, plan de conservation du Pétrel de Barau, Handbook of the Mammals of the World (rat), Animal Diversity Web, McGregor et al. 2015 (chasses filmées en Australie). Arrivée du chat : 17e siècle selon le Parc national, fin du 17e selon l'AVE2M. Date d'arrivée de la souris : aucune source trouvée.
- **Repères** : vitesses de marche, toilette, s'étirer.
- **Sons** : bruitages déjà présents dans le Bestiaire, plus six voix ajoutées le 23 décembre 2026 (ElevenLabs, sept fichiers, découpés et réglés avec ffmpeg) : cri du rat coincé, petit cri de la souris qui prend peur, feulement, ronronnement pendant la toilette, miaulement de la mère, petits cris des chatons. Ce sont des sons fabriqués, mesurés et pas écoutés, jamais présentés comme des enregistrements ; le moment du miaulement et des chatons est un repère. `fiche.voix.en` accepte maintenant `'comportement:variante'` (la mère et les chatons n'ont pas la même voix).
- Le nouveau-né nu n'est pas modelé.

## Les requins, les raies et les araignées (23 décembre 2026)

Demande de KWélafé : compléter les labos existants. Les poissons du récif ont leur labo à eux (« Le lagon de La Réunion »), ils ne sont pas refaits ici.

**Requins et raies** (`kwelafe-fx-bestiaire-requins.js`, `fiches-requins.js`, neuf modèles de `outils/bestiaire-blender/requin.py`) : requin bouledogue et requin tigre (adulte et jeune), requin marteau halicorne, requin corail, raie aigle, raie pastenague, raie manta. Ils se servent du moteur de nage du lot 4, avec une différence : la queue d'un requin bat de gauche à droite, jamais de haut en bas. La raie aigle et la manta volent avec leurs ailes, la pastenague ondule du bord de son disque et se couvre de sable. Tailles à maturité, portées et nourriture : programmes CHARC et ECORECO-RUN, Soria et coll. 2019. Le ton reste doux : aucune attaque n'est montrée, et la fiche rappelle de regarder les drapeaux et les zones surveillées avant de se baigner. La plupart des gestes sont des repères, connus de l'espèce ailleurs : la fiche le dit.

**Araignées** (`kwelafe-fx-bestiaire-araignees.js`, `fiches-araignees.js`, `scenes-araignees.js`, six modèles de `araignee.py`) : babouk (femelle et mâle), bibe rouge, araignée cerf-volant, bibe verte, gobemouche gris. La grande bibe reste dans « La chaîne de la vie ».

- Moteur « araignee » : huit pattes de trois segments, calculées à chaque image. Un pied posé ne glisse pas ; deux pattes voisines ne se lèvent pas ensemble. Mesuré sur trois minutes de vie : le pied reste à moins de 1,5 mm de son appui, sauf 24 images sur 5 400 pour le babouk, qui court vite.
- `KwFX_BESTIAIRE_ARAIGNEES.toile({ R, rayons, tours, moyeu, graine })` : la toile en roue, fil par fil, dans l'ordre où l'araignée les pose (cadre, rayons, moyeu, puis la spirale qui colle, du bord vers le milieu).
- Le monde donne `plan` (le mur ou la toile), `fente`, `toile`, `nouvelleProie()` et `fil()` ; `scenes-araignees.js` montre un exemple complet.
- Liste des espèces : Cazanove 2022 (Bulletin de l'AsFrA n° 8). La bibe rouge ne vit qu'à La Réunion et elle est classée en danger : sa fiche et ses crédits ne donnent aucun lieu, un test le contrôle.
- Presque tous les gestes des araignées sont des repères : ils sont connus de leur famille ailleurs, pas décrits sur l'île. Le tissage est accéléré. L'origine de l'araignée cerf-volant et du gobemouche gris n'est pas connue, la fiche le dit. Le mâle de la bibe rouge, minuscule, n'est pas montré.
- Pas de son : ces animaux n'ont pas de voix.

## Cardinal, agame et grenouille (23 décembre 2026, modules terre 1.2 et oiseaux 1.1)

Demande de KWélafé : montrer en 3D trois animaux qui comptaient déjà dans la chaîne de la vie. Tous les trois ont été amenés par l'homme ; leur fiche le dit, sans en faire des méchants.

| Animal | Modèles | Ce qui le fait reconnaître |
|---|---|---|
| Cardinal (*Foudia madagascariensis*) | mâle rouge, femelle | trait noir autour de l'œil ; le mâle tisse, chante, picore |
| Agame arlequin (*Calotes versicolor*), appelé « caméléon » | mâle, femelle, jeune | gorge rouge du mâle en saison, crête, longue queue |
| Grenouille des Mascareignes (*Ptychadena mascareniensis*) | femelle, mâle, têtard | bande claire du dos, plis, museau pointu, deux sacs vocaux |

- Blender : `avifaune.py` (cardinal), `agame.py`, `grenouille.py`, `decor_jardin.py` (barrière et petit goyavier) ; `.blend` gardés. Trente photos prises à La Réunion regardées pour chacun, créditées, jamais copiées.
- **Moteur « saut »** (`KwFX_BESTIAIRE_TERRE`, `SAUT`) : la grenouille pousse, vole en chute libre (hauteur et durée calculées d'après la longueur du bond), amortit, entre dans l'eau, nage des deux jambes ensemble, flotte les yeux dehors. Le têtard ondule. `M.berge` : le coin de rive où elle revient.
- **Course de l'agame** : `sprint` dans la fiche (le temps d'appui diminue avec la vitesse, la foulée s'allonge).
- Décor « jardin des Bas » : manguier, barrière, quatre roches sur lesquelles on marche (`relief`, dessus relevé triangle par triangle, pente limitée), un coin de terre meuble, un petit goyavier. Berge fine à l'étang. Le sol y reçoit un grain calculé (`grenerSol`).
- Huit sons fabriqués avec ElevenLabs et dits fabriqués ; le chant de la grenouille et du cardinal ne servent pas à apprendre un vrai chant.
- Corrigé au passage : la capture d'un insecte par les chauves-souris ne se déclenchait plus (un commentaire avalait la fin de la ligne).
- Mesures (Chromium) : pied de l'agame à moins de 4 mm de son appui sauf 22 images sur 5 400 (17 mm au plus) ; grenouille, aucune. Contacts avec le sol et les pierres : 16 mm au plus.
- Repères : fréquence d'aile du cardinal (calculée), vitesse de nage du têtard, durée des gestes, couleurs. L'eau de l'étang s'éclaircit quand on suit la grenouille sous l'eau : c'est un choix d'image.

## Le merle Maurice (22 décembre 2026)

Quatorzième oiseau, ajouté pour le labo Plantes : *Pycnonotus jocosus*, bulbul orphée. Modelé dans Blender (`outils/bestiaire-blender/avifaune.py`, `merle_maurice`) d'après neuf photos prises à La Réunion, créditées dans `references.json`. Sa fiche dit qu'il a été introduit depuis l'île Maurice en 1972, qu'il est envahissant et qu'il menace le merle péi. Trois gestes de plus : manger des fruits sur l'arbre, manger les fruits tombés, emporter une graine plus loin (`monde.semer`). Il prend des oisillons, d'après la SEOR : la fiche le dit, le labo ne le montre pas. Il n'a pas de voix : aucun son n'a été fabriqué pour lui. Aile, queue et attitude de la huppe sont des repères à valider.

## Le corps

- Tout est modelé dans Blender 5.3 (`outils/bestiaire-blender/`, un script par espèce, `.blend` gardés dans `blend/`), le GLB est tiré du `.blend`, puis allégé (`alleger.cjs` : quantification et textures en webp). Reconstruire : `bash outils/bestiaire-blender/tout.sh <sortie> <blend>`, `python3 decor.py <sortie> <blend>`, `node alleger.cjs <dossier>`.
- Papangue : 117 os (épaule, coude, poignet, une rémige par os, queue en éventail, doigts et griffes), 16 gestes, plumage peint plume par plume. Endormi : 50 os (doigts en pince, queue enroulable, yeux indépendants, langue), 6 gestes. Tortue : 24 os, 12 gestes.
- Trois niveaux de détail dans le même fichier. Papangue : 14 976, 4 870 et 1 690 triangles. Poids : 0,6 à 2 Mo par fichier.
- **Mesures contre nombre d'or** : le nombre d'or a servi de point de départ, puis les mesures de baguage ont pris le dessus (tarse 8,5 et 8,9 cm, aile pliée, masses).
- **Aucune photo n'est une texture.** Tout est peint par le script. Les photos ont servi à observer ; auteurs, licences et liens dans `references.json` (visibles dans le labo). Les photos du busard de Madagascar n'ont servi que pour la forme des ailes.

## Les mouvements

Relevés et sources dans `mouvements.json`. Battement du papangue : 3,19 par seconde par le calcul de Pennycuick, 3,2 relevé image par image sur une espèce voisine (busard des roseaux, le dire). Pieds tenus par cinématique inverse (écart mesuré : 0,0 mm sur la branche). Endormi : le pied à l'appui est un point fixe de la branche, le corps avance, recule, repart. Tortue : la poussée vient de l'abaissée des nageoires, puis l'eau freine.

## La marche au sol du papangue (version 1.1)

Le plan de conservation de 2011 (SEOR) dit qu'il prend aussi de petites proies à la marche. Dans le labo il choisit une clairière, s'y pose, avance à petits pas, s'arrête, regarde, plaque la proie de la patte et la mange. Chaque pied à l'appui est un point fixe du sol ; le corps attend le pied resté derrière et suit la pente. Écart mesuré : 2 mm au plus sur douze marches. Foulée de 17 cm à 0,42 m/s, calculée par la similitude dynamique d'Alexander (1976) : la vitesse est un repère, aucune vidéo du papangue à pied n'a été trouvée ; l'allure a été observée sur des photos d'autres busards.

## La nuit de la ponte (version 1.1)

Bouton « Pondre sur la plage », ou `?animal=tortue-verte&decor=plage&etape=montee|cavite|puits|oeufs|rebouche|camoufle|retour`. Sept étapes : la montée (les deux nageoires avant ensemble, cinq poussées puis un arrêt pour respirer), la cavité, le puits creusé par les nageoires arrière, cent œufs par deux ou trois, le rebouchage, le camouflage, le retour. Le sable se creuse et garde la trace. « Voir dans le nid » ouvre le sol pour montrer le puits et les œufs. Si quelqu'un approche avant la ponte, elle repart sans pondre. En vrai la ponte dure environ une heure et demie (DORIS) ; ici environ sept minutes, avec moins de gestes.

Sources des chiffres : Ciccione et Bourjea 2006 (Saint-Leu : 100 œufs en moyenne, 53 jours d'incubation en été, plus de 80 en hiver), Al Kindi et al. 2003 (puits de 46 cm sur 21,7 cm), Jackson et Prange 1979 (elle ne respire pas en rampant). Repères : durée de chaque étape, longueur d'une poussée. La nageoire plantée glisse de 1,4 cm au plus en ligne droite, de 4,5 cm au plus pendant le demi-tour. La plage est inventée.

## La tête qui tournait toute seule (version 1.4, 23 décembre 2026)

Défaut vu par KWélafé sur le chat à l'affût (vidéo du 22 décembre) : la tête tournait sans fin sur elle-même. Il y avait trois causes.

1. **Le mouvement s'additionnait d'une image à l'autre.** three.js ne réécrit un os que si l'animation a changé sa valeur. Sur une pose fixe (affût, arrêt, sommeil), la rotation ajoutée par `finir()` (tête qui regarde, queue, doigts, pattes) s'ajoutait à celle de l'image précédente. Mesuré avant correction : au moins un os dérivait chez 29 animaux sur 33 ; la tête du chat à la chasse tournait à 263° par seconde. L'effet allait de moins de 3° (baleine, dauphin long bec) à un tour complet ; chez les tortues, l'os le plus touché était la paupière, recalculée ensuite, donc sans effet visible. Correction : `rendrePose` rend à chaque os la pose de l'animation seule avant `mixer.update`, puis `releverPose` la relève.
2. **La tête sautait d'une épaule à l'autre** quand la chose regardée passait dans le dos de l'oiseau, jusqu'à 125° en une image de 1/30 s. Elle reste maintenant du côté où elle est, et un coup de tête ne dépasse pas 12 radians par seconde (repère).
3. **Les oiseaux regardaient au hasard dans toutes les directions**, dos compris, plus d'une fois par seconde. `devant()` choisit un point devant l'animal (72° de chaque côté), par-dessus l'épaule une fois sur sept environ.

Test : `tests/bestiaire-tete-browser.cjs` (chaque comportement des 33 animaux, chaque os, chaque image).

## Ce qui se touche ne se traverse pas (23 décembre 2026)

Le module `KwFX_CONTACTS` (`documentation/KWFX-CONTACTS.md`) est chargé avant le Bestiaire. Chaque décor lui donne son sol, ses troncs et ses pierres (`contacts({ ... })` dans `scenes.js`) ; les moteurs du Bestiaire l'appellent quand `M.contacts` existe. Il corrige les pattes enfoncées, les têtes dans les troncs, les pierres traversées, les oiseaux superposés, les arbres qui flottaient, et ferme les coques que l'on voyait à travers. `?contacts=0` rend l'ancien comportement. Un nouvel animal n'a rien à déclarer : ses volumes sont relevés sur sa peau. Un nouveau décor doit passer par `contacts({ ... })`, et ses feuilles par `outils/feuillage/separer.cjs`.

## Les sons (version 1.1)

Dix-neuf bruitages ElevenLabs, gardés dans `outils/bestiaire-sons/` et rangés dans un seul fichier par `node outils/bestiaire-sons/ranger.cjs` (`jeux/bestiaire-reunion/sons/`). Cris, alarme, ailes et pas du papangue, langue et souffle de l'endormi, souffle, reptation, sable, œufs et broutage de la tortue, quatre ambiances. Le son part d'un toucher (« Mettre le son »). `KwFX_BESTIAIRE.sons({ base, monde, ambiance })` les branche dans un jeu. Les cris du papangue sont **fabriqués** : leur hauteur et leur durée ont été réglées sur des mesures d'enregistrements de la SEOR, aucun enregistrement n'est recopié. Niveaux mesurés, **pas écoutés**.

## Le comportement

Arbre de comportement de `KwFX_UNREAL`, avec faim, fatigue, peur et curiosité. Chaque comportement porte sa source ; quand aucune source ne le décrit pour l'espèce, il est marqué « repère » (s'abriter de la pluie et dormir la tête dans le dos pour le papangue, fuir pour l'endormi). L'animal réagit à la personne (approche, bruit), à l'heure, à la pluie et à l'orage (`KwFX_METEO`), et aux autres animaux (rival, partenaire, proie).

Le texte de la mission s'arrête au milieu de la phrase « L'animal réagit ». La suite a été comprise comme : à la personne, à l'heure, à la météo et aux autres animaux. À compléter si KWélafé avait écrit autre chose.

Dans le labo, la vie est accélérée (douze fois pour le papangue et l'endormi, quatre fois pour la tortue) pour qu'on voie tout en quelques minutes ; `?vie=1` rend le temps réel.

## S'en servir dans un jeu

```js
// kwelafe-fx-unreal.js puis kwelafe-fx-bestiaire.js, et les fiches (jeux/bestiaire-reunion/fiches.js)
const monde = KwFX_BESTIAIRE.monde({ THREE, hauteurSol: (x, z) => h, perches: [{ p: [x, y, z], axe: [1, 0, 0], rayon: .04 }], zone: { c: [0, 0], r: 40, h: 22 } });
const modele = await KwFX_BESTIAIRE.charger({ THREE, GLTFLoader, base: '../bestiaire-reunion/modeles/' }, 'papangue', 'male');
const oiseau = KwFX_BESTIAIRE.creer(modele, { monde, SkeletonUtils, graine: 3, position: [0, 12, 0] }); scene.add(oiseau.objet);
// à chaque image : monde.heure, monde.meteo = { pluie, vent, orage }, monde.visiteur = { p, v } ou null
monde.maj(dt, camera, hauteurDeLEcran);
oiseau.demander('chasse'); monde.bruit([x, y, z], 1);
```

Pour un oiseau du lot 2, charger aussi `kwelafe-fx-bestiaire-oiseaux.js` et `fiches-oiseaux.js`, puis donner au monde ce qui lui sert : `perches[].genre` (branche, corniche, mur, berge, terrier), `insecte`, `petite`, `poisson`, `terres`, `eau`, `nenuphars`, `paroi` pour une falaise (liste complète en tête du module). Un comportement impossible dans le décor s'arrête tout seul.

Pour un lézard, une chauve-souris ou le tangue, charger `kwelafe-fx-bestiaire-terre.js` et `fiches-terre.js`, puis donner au monde `support` (`KwFX_BESTIAIRE_TERRE.troncs([{ pts, r, parent }])` ou `.sol(hauteurSol)`), `lieux` pour les lézards, `gites`, `fruits`, `lampe` et `mare` pour les chauves-souris, `terrier`, `goyaves` et `petite` pour le tangue.

Pour le lot 4, charger `kwelafe-fx-bestiaire-mer.js` et `fiches-mer.js`, puis donner au monde `surface`, `vague`, `fond`, `banc` et `souffler` pour les cétacés, `coraux` pour la tortue imbriquée, et `niveau`, `hauteurSol`, `pentes`, `dalle`, `pierres`, `charogne` pour la rivière (`scenes-mer.js` montre un exemple complet).

Adresses du labo : `?animal=` suivi du nom court de la fiche (`papangue`, `endormi`, `tortue-verte`, `tectec`, `vierge`, `tuit-tuit`, `merle`, `oiseau-blanc`, `oiseau-vert`, `hirondelle`, `salangane`, `paille-en-queue`, `petrel-barau`, `timize`, `butor`, `poule-d-eau`, `lezard-bourbon`, `lezard-manapany`, `petit-molosse`, `taphien`, `roussette-noire`, `tangue`, `baleine-a-bosse`, `dauphin-long-bec`, `grand-dauphin`, `tortue-imbriquee`, `bichique`, `anguille-marbree`, `chevrette`, `requin-bouledogue`, `requin-tigre`, `requin-marteau`, `requin-corail`, `raie-aigle`, `raie-pastenague`, `raie-manta`, `babouk`, `bibe-rouge`, `cerf-volant`, `bibe-verte`, `gobemouche`), `&variante=`, `&q=0|1|2` (densité du décor), `&vie=1`. Pour les tests : `window.KwBestiaireLabo`.

## Silhouette

Note de `KwFX_OBJETS.comparer` contre trois photos de papangue sur ciel, pose et angle cherchés automatiquement (surface commune sur surface totale, très sévère pour des ailes fines) : 66, 54 et 49 sur 100. La superposition montre la même forme (V des ailes, main ouverte, tête petite), avec une aile du modèle un peu plus large que sur les photos. Ce n'est donc **pas** une preuve de fidélité : le jugement d'une personne qui connaît l'oiseau reste nécessaire. Mode « Silhouette » du labo fait pour cela. Endormi et tortue : pas de note, seulement contrôlés à l'œil contre les photos.

## Tests

- `node --test tests/kwfx-bestiaire.test.cjs` : fiches, sources, modèles, licences.
- `node tests/bestiaire-reunion-browser.cjs` : sept minutes de vie par animal, chasse, passe de proie, langue, marche au sol, ponte complète, dérangement, coupe, signal sonore, nuit, bruit, mise en page en paysage, portrait et téléphone, aucune erreur. Captures dans `tests/captures-bestiaire/`.
- `node tests/bestiaire-oiseaux-browser.cjs [espèce,espèce] [--vite]` : trois minutes de vie par oiseau, chaque comportement de la fiche joué à la demande, déplacement continu, pied à l'appui, jamais sous l'eau hors du plongeon, réaction à quelqu'un qui approche, mise en page.
- `node tests/bestiaire-terre-browser.cjs [espèce,espèce] [--vite]` : le même contrôle pour le lot 3, avec le pied à l'appui mesuré à chaque image.
- `node tests/bestiaire-mer-browser.cjs [espèce,espèce] [--vite]` : le même contrôle pour le lot 4.
- `node tests/bestiaire-mer-browser.cjs requin-tigre,raie-manta` : les requins et les raies ; `node tests/bestiaire-araignees-browser.cjs` : les araignées, l'appui de leurs pieds et la toile tissée dans l'ordre.
- `python3 tests/directeur-animaux-browser.py <paquet>` : le labo dans le Directeur.

## Ce qui n'est pas encore sûr

Chaque fiche du labo porte sa liste « Ce qui n'est pas encore sûr », et chaque valeur dit si elle est une source, un repère ou un calcul.

## Limites

- Rien n'est mesuré sur tablette : ni la fluidité, ni la mémoire, ni la chaleur. Réglage prévu : densité du décor plus basse sur écran tactile, trois niveaux de détail.
- Le papangue marche seulement dans une clairière ouverte.
- Les sons sont fabriqués et n'ont pas été écoutés par une personne.
- L'éclosion des petites tortues n'est pas montrée.
- Les décors sont inventés : pente des Hauts, jardin, lagon, forêt, falaise, étang, large, côte et rivière ne copient pas un lieu précis.
- Les gestes des lots 2, 3 et 4 ont été jugés à l'œil sur des captures, pas comparés à des vidéos.
- Dans l'artefact, les modèles partent compressés, en texte, par lots d'environ 9 Mo (`modeles/lots.json`) : ouvrir un premier animal charge son lot entier.

## Les ailes hors du corps (23 décembre 2026)

Demande de KWélafé, après la basse-cour : les ailes ne doivent pas traverser le corps. Mesuré avant : chez les 26 modèles d'oiseaux (papangue et avifaune), les plumes proches de l'épaule entraient dans le dos à chaque battement, de 49 à 90 % de la demi-largeur du corps, et l'aile fermée avait des plumes noyées dans le flanc.

- **En vol** : quand le bras recule, les tertiaires se rangent le long du dos au lieu de viser la colonne (`PO.aile`). Ensuite, chaque plume reçoit le plus petit déplacement qui la sort de la peau, du cou, de la culotte et du plan de l'autre aile, lissé dans le temps (`outils/bestiaire-blender/ailes.py`, `degager`).
- **Aile fermée** : le rangement est cherché une fois (`rangement`), la partie visible au plus près de la peau, puis il est le même dans tous les gestes et des deux côtés. L'aile suit le tronc d'un bloc.
- **Ébrouement et lissage** : le tronc ne se tord plus contre le croupion, c'est tout le corps qui tourne.
- **Ce qui n'est pas compté** : la base d'une plume (30 % de sa longueur, repère) et ce que couvre l'aile fermée. C'est planté sous le plumage et ne se voit pas ; chez le tec-tec et le tuit-tuit, un bord de plume caché s'enfonce ainsi de quelques millimètres. Deux contacts sont voulus : le bec dans les plumes quand l'oiseau se lisse, la tête dans le dos quand le papangue dort.
- **Refaire les gestes sans toucher aux couleurs** : `python3 regestes.py <nom> <sortie>` rouvre le `.blend` gardé, remplace les gestes et ressort le GLB ; ensuite `alleger.cjs`. Ne pas passer par `fabriquer.py` pour cela : la peinture du papangue a changé dans le script depuis, son plumage serait différent.
- **Mesurer** : `python3 outils/bestiaire-blender/ailes.py [noms] [--avant] [--detail]` sur les poses, `node tests/bestiaire-ailes-browser.cjs [espèces]` dans le labo en marche, décollage et atterrissage compris : au plus 1,1 % des points visibles d'une aile dans le tronc (le tuit-tuit endormi), 0 % chez huit espèces sur quinze ; la limite du test est 1,5 %.

Le corps n'est pas un vrai plumage souple : une plume repose dessus, elle ne s'y enfonce pas. Sur la poule d'eau, au dos très rond, les pointes des ailes dépassent donc un peu au-dessus du croupion. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad, à faire regarder par la SEOR.

## Sa propre page (23 décembre 2026)

Le Bestiaire n'est plus dans l'artefact du Directeur d'effets, qui était plein : il a le sien, « Bestiaire de La Réunion », avec quatre onglets (Animaux, Chaîne de la vie, Insectes, Sur l'île). Le quatrième est la promenade de la Simulation de l'île, case « Vie sauvage » ouverte : 62 vivants, leurs lieux calculés et leurs nids. Adresses : `#animaux`, `#vie`, `#insectes`, `#ile`, `#ile-nids`, `#ile-insectes`. Chaque animal garde son fichier, lu seulement quand on le regarde. L'application Studio et le site gardent le Bestiaire dans le Directeur.

## Finesse du corps (29 décembre 2026)

Demande de KWélafé : un physique et des détails plus précis. Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-bestiaire-finesse.js` (`KwFX_FINESSE` 1.0, option `bestiaire-finesse` du Cœur, à charger après `kwelafe-fx-bestiaire.js`). Il habille les 43 espèces sans toucher à leurs modèles Blender. `?finesse=0` coupe, `1` allégé (d'office sur écran tactile, 10 couches), `2` complet (22 couches).

- **Matière** : pelage ou duvet en couches (un seul appel de dessin, de près seulement, sans ombre portée), relief tiré de la carte de couleur (2048, le relief des modèles est en 1024), grain fin, brillance propre à l'écaille, la plume, la corne ou la peau, œil humide. Bec, truffe, pattes roses, moustaches et queue du rat restent nus. Les mèches plates des mammifères ne servent plus que de loin ; les piquants du tangue restent.
- **Physique** : respiration (mammifères 53,5 M^-0,26 par minute, Stahl 1967 ; oiseaux 17,2 M^-0,31, Lasiewski et Calder 1971, coefficient à revérifier dans l'article ; reptiles : repère), plus rapide avec la peur, plus lente au sommeil ; ressorts sur la queue, le bout des rémiges, la huppe et les oreilles (fréquences et amortis : repères), pliés par l'accélération et le vent, jamais par une vitesse constante ; plumage et pelage qui se mouillent, sèchent et s'ébrouent (durées : repères). Rien pour les cétacés, tortues, requins, poissons et araignées, sauf la matière.
- Règle : le module a son propre hasard. Puiser dans celui de l'animal changeait sa journée. À cette occasion, dans une journée tirée autrement, le paille-en-queue endormi a eu 6,7 % des points d'une aile dans le tronc : ce cas existe sans le module et reste à reprendre dans les gestes.
- Tests : `node tests/bestiaire-finesse-browser.cjs [espèces] [--leger]`.
- Version 1.1 (même jour) : la Basse-cour aussi (`habillerKour`, voir `documentation/KWFX-BASSE-COUR.md`) ; réglage `ras` pour un poil court (racine claire, brins réguliers).
- Chat remodelé dans Blender d'après trois photos libres regardées, jamais copiées (`references.json`) : corps, encolure, tête, museau, paupières, pupille en fente, pattes, poses assise, couchée et à l'affût. Le menton et les oreilles étaient modelés à l'envers et ne se voyaient pas, chez le rat et la souris aussi : corrigé (`vers()` dans `mammifere.py`). Règle : contrôler un modèle dans three.js, Blender montre les faces à l'envers. Les images 2D du chat faites avant (Fèrm Péi, « Toute la vie, vue de haut ») gardent l'ancien.
- Reste : l'écorce des troncs montre des taches pixelisées vue de très près (déjà là avant).
- Branché dans le labo du Bestiaire et la Basse-cour ; pas encore dans la Chaîne de la vie, l'île ni les jeux. Mesuré dans Chromium (rendu logiciel) seulement : coût sur PC et tablette non mesuré, réalisme jugé à l'œil sur captures.

## Le vrai squelette sous la peau (29 décembre 2026)

Demande de KWélafé : chaque animal a son squelette réel, sur lequel on pose la peau, puis le poil, la plume ou l'écaille. **Fait pour le chat haret, le rat, la souris, le tangue, les deux lézards verts, l'agame, l'endormi, la grenouille, le petit molosse, le taphien et la roussette noire** ; les autres animaux restent à faire, un par un.

- **Os** : 181 os modelés un par un et 26 cartilages de côtes (`outils/bestiaire-blender/os3d.py`, atelier de volumes réutilisable ; `os_chat.py`), longueurs d'après 37 chats passés au scanner (Poradowski et al. 2024), omoplate (PMC11275737), crâne (Ramos et al. 2021), pose debout d'après des radiographies (Macpherson et Ye 1998), nombre d'os d'après Reighard et Jennings 1901 (domaine public, planches regardées, jamais copiées). Mesurés hors tout, les os du modèle ont de 1 à 6 % de plus que la moyenne publiée, 9 % pour le bassin. Les petits os du carpe et du tarse sont groupés, ceux du genou (sésamoïdes) et de la gorge (hyoïde) manquent. Chaton : pattes à 84 %, repère.
- **Peau** : les pattes suivent les vraies articulations (épaule, coude, poignet, hanche, genou, talon) ; le chat gagne 3 cm au garrot, il était trop bas. Épaule et cuisse se fondent dans le tronc (`fondre` dans `mammifere.py`), le menton suit la mandibule. `python3 squelettes.py <variante> -` mesure les os qui sortent de la peau : 1,1 mm au pire, au bord extérieur des doigts.
- **Gestes relus sur les os** : assis, le genou arrière se pliait à l'envers ; en feulant, le dos était creux au lieu de rond ; à la toilette, le coude partait en l'air ; couché, les pattes avant étaient tordues. Corrigés.
- **Omoplate** : articulations `omo_G` et `omo_D` ; elle avance et recule avec la main, 17° au plus (repère).
- **Dans le labo** : « La peau », « Voir au travers », « Le squelette » (`B.squelette(o, id, variante)`, puis `a.montrerOs('os' | 'rayons' | 'peau', gltf)`) ; os chargés à la demande (`modeles/os/`), `?os=os`. Fiche « Son squelette » avec les sources.
- **Lézards verts, agame, endormi** (`os_lezard.py`, 248, 258 et 213 os et cartilages) : le bras, l'avant-bras, la cuisse et la jambe du modèle suivent la vraie longueur des os. Agame : 23 vertèbres devant le bassin, 55 à la queue et 18 paires de côtes, comptées sur l'espèce (Siebenrock 1895), pattes d'après deux spécimens mesurés. Lézards verts : **aucune mesure trouvée pour les deux espèces de l'île**, longueurs calculées d'après cinq autres *Phelsuma* (Hagey et al. 2017). Endormi : longueurs calculées d'après une espèce voisine, *Chamaeleo calyptratus* (Obady 2023, Higham et Jayne 2004) ; nombre de vertèbres en repère. Forme de chaque os dessinée d'après des planches et des images regardées, jamais copiées. Contrôle : au pire 0,9 mm d'un os hors de la peau (mâchoire de l'agame).
- **Grenouille** (`os_grenouille.py`, 111 os) : huit vertèbres dont la dernière soudée au sacrum (trait de sa famille), urostyle, longs ilions, avant-bras et jambe soudés, deux os de cheville allongés ; cuisse, jambe et pied dans les fourchettes publiées pour l'espèce (Rödel 2000). Orteils du modèle allongés. Bassin, urostyle et bras : repères. Le têtard n'a pas de vue « Le squelette » (`sansOs`) : son squelette est surtout en cartilage.
- **Chauves-souris** (`os_chiro.py`, 168 à 175 os) : les doigts 3, 4 et 5 ont maintenant leurs trois segments (articulations `f3c`, `f4c`, `f5c`), l'aile se ferme en pliant ses doigts et ne raccourcit plus aucun os. Avant-bras de chaque espèce mesuré ; os des doigts calculés d'après la famille (molosse, obag007, CC BY) ou une espèce voisine (*Taphozous achates*, *Pteropus giganteus*). Le taphien passe de 31 à 37 cm d'envergure : son troisième doigt était trop court ; le guide de la DEAL dit 30 cm, la fiche donne les deux. Battements d'ailes recalculés. Bras et cuisse du molosse et du taphien : repères. Contrôle : au pire 0,9 mm hors de la peau (cheville de la grenouille), 0,3 mm chez les chauves-souris ; griffes et éperons, qui dépassent en vrai, ne sont pas comptés.
- **L'endormi marche plus haut** : corps à 47 mm au-dessus de la branche (`marche.haut`), et un coude ou un genou qui descendrait trop près s'écarte vers l'extérieur (`ecarterCoude` dans le module).
- **Refaire** : `python3 fabriquer.py mammifere chat-noir <sortie> blend`, `python3 squelettes.py chat-noir <sortie> blend`, puis `KW_RELIEF=41 node alleger.cjs`.
- Tests : `tests/kwfx-bestiaire.test.cjs`, `tests/bestiaire-squelette-browser.cjs`.
- **Rat et souris** (`os_rongeur.py`, 220 pièces, cartilages compris) : crâne du rat noir publié (Ventura et López-Fuster 2000) ; os longs mesurés sur *Rattus andamanensis* NMNH 584446, espèce voisine au crâne de même taille, parce qu'aucune mesure du rat noir n'a été trouvée, et sur *Mus musculus* UWBM 35273 pour la souris (tableau de Nations, Weaver et Grossnickle, Zenodo 10144438 : des mesures sont citées, le fichier n'est pas repris) ; vertèbres d'après *Biology and Diseases of Rats*, formes d'après Hunt 1924. Le crâne de la souris est celui du rat ramené à sa taille : repère. Os qui touchent la peau : 1,6 mm au pire chez le rat (mandibule), incisives à part, qui se voient.
- **Tangue** (`os_tangue.py`, 235 pièces) : crâne d'un mâle (94,7 mm), 19 vertèbres du dos et 5 des reins, 19 paires de côtes, crête du crâne, pas d'arcade de la joue. **Longueur des os des pattes calculée** : proportions du tangue rayé *Hemicentetes semispinosus* NMNH 354999, agrandies deux fois (rapport de l'épaisseur des humérus). Le jour où une mesure du vrai tangue est trouvée, la mettre dans `MES`. Museau plus haut au menton, bras plus longs, coude plus en arrière qu'avant.
- `marche.omo` dans une fiche règle le glissement de l'omoplate selon la taille (2,6 sans elle, réglé pour le chat). `tube_membre(…, talon)` resserre et arrondit la peau au genou et au talon, qui sortaient carrés. Regarder toujours les pattes de près dans three.js, de l'avant et de l'arrière : le contrôle peau et os ne voit pas un talon carré.
- Refaire rats, souris et tangues : `KW_RELIEF=60 node alleger.cjs`, puis `node outils/reserve/fabriquer.cjs tangue`.
- Pas refait : les images 2D tirées de l'ancien chat (Fèrm Péi, « Toute la vie, vue de haut »). Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad, à faire relire par un vétérinaire.

## Cinq poissons du large (29 décembre 2026)
Thon jaune, thazard bâtard, bonite, dorade coryphène (mâle et femelle) et marlin bleu : `jeux/bestiaire-reunion/fiches-large.js`, modèles Blender `outils/bestiaire-blender/pelagique.py`, squelettes `os_poisson.py`, moteur de nage de `KwFX_BESTIAIRE_REQUINS` 1.1. Images regardées et créditées dans `references.json` : sept pour le thon, le thazard et la bonite, six pour le marlin (dont une naturalisation, un timbre et des images de l'Atlantique), **une seule pour la dorade**. Beaucoup de comportements restent des repères, la fiche le dit. Ils servent à la pêche du labo Véhicules. Non testé sur iPhone ni iPad.


## Des décors vus de tout près (2 janvier 2027)

Demande de KWélafé : ouvrir les plantes et le bestiaire, voir comment améliorer le réalisme. Constat : les animaux tenaient bien de près, c'est le décor qui trahissait (une seule écorce étirée sur tous les troncs, lichens en taches, feuilles de 128 points, sol en vagues molles, sol de sous-bois sans aucune image parce que la matière demandée n'existait pas).

Module `KwFX_NATUREL` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-naturel.js`, option `naturel` du Cœur, `?naturel=0` rend l'ancien aspect), branché dans le Bestiaire, la Chaîne de la vie et la case « Vie sauvage » de la Simulation. Il ne change aucune forme :

- cinq écorces (tamarin des Hauts, change-écorce, fanjan, palmier et vacoa, tronc lisse à lichens) et six feuilles, modelées par `outils/bestiaire-blender/vrai/ecorces.py` et `feuilles.py` (`blend/` gardé), rangées dans `modeles/vrai/` ;
- une écorce a sa vraie grandeur : le shader mesure combien de mètres couvre la texture, un rameau ne porte plus l'écorce étirée du tronc ;
- le soleil traverse les feuilles, les nervures l'arrêtent, l'ombre le coupe ;
- le sol et la roche prennent les matières de KwFX Sols, avec une seconde lecture cinq fois plus petite à moins de 2,6 m.

Aussi : reflet du ciel dans l'œil (`KwFX_FINESSE`), et « Tout près » sur la baleine, qui ne montrait que la mer, descend maintenant sous l'eau avec elle.

Vrai ou repère : couleur et dessin du tamarin et du change-écorce d'après des photos regardées (`vrai/references.json`), aucune copiée ; taille des plaques, quantité de lichen, feuilles du manguier et du jardin en repères. Pas repris : frondes du fanjan et palmes (folioles raides, toujours les anciennes), bords en dents de scie des taches du tec-tec, buissons nus au loin, nuit trop claire dans le verger. Tests : `tests/kwfx-naturel.test.cjs`. Non Stable, coût non mesuré, non testé sur iPhone/iPad.
