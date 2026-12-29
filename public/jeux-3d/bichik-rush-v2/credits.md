# Crédits et licences : Bisik rush

| Ressource | Origine | Licence |
|---|---|---|
| Code du jeu | Écrit pour Kwélafé Production (plus aucun Canvas 2D : traînée en SVG, halos en textures calculées) | Propriété Kwélafé |
| Three.js (+ addons, dossier koup-koup/lib) | MIT |
| Bangers, Baloo 2 | Google Fonts | SIL OFL 1.1 |
| Fonds (paysage, portrait), rochers, vouve, goni, déchets (webp) | Images créées pour Kwélafé (ElevenLabs) | Usage commercial autorisé par l'abonnement (confirmé le 26/11/2026) |
| 17 sons d'origine (vouve, prises, héron, galets, rivière…) | ElevenLabs eleven_text_to_sound_v2 | Idem |
| musique-calme, musique-intense (30 s, boucles) | ElevenLabs eleven_music_v2, flow RznSMHCFN4wjsM8oaGA4 ; transcriptions vides, donc sans voix | Idem |
| Faits du carnet | DEAL, Direction de la mer, OFB (sources publiques, texte reformulé) | Informations factuelles |

Plus aucun son synthétisé par le code. Aucun personnage, logo ou nom commercial protégé.
Vigilance : jeu de balayage au doigt, mécanique générique ; pêche à la vouve, bichiques, hérons striés, goni et noms créoles sont propres à La Réunion.

## Refonte KwFX (29/11/2026)

| Ressource | Origine | Licence |
|---|---|---|
| Eau de la rivière (courant, lit de galets, caustiques, ondes, crue) | Moteur KwFX v4.4 (fx.riviere), Kwélafé | Propriété Kwélafé |
| decor-paysage.webp, decor-portrait.webp | Fonds d'origine (ElevenLabs) dont la rivière a été détourée pour laisser KwFX dessiner l'eau | Idem fonds |
| Alevins (corps transparent, yeux, queue qui ondule, ombre) | Shader écrit pour le jeu | Propriété Kwélafé |
| Pluie vue du dessus, reflet des éclairs, arc-en-ciel | Code du jeu + KwFX (lumières megaLumieres, flash) | Propriété Kwélafé |
| tonnerre, pluie, vent, diamant, aspire, absorbe, tink (mp3) | Sons ElevenLabs déjà utilisés dans Koup Kann | Usage commercial autorisé par l'abonnement |
| Letchi précieux | Module commun letchi-precieux.js / letchis-jeu.js | Propriété Kwélafé |

## Amélioration anti-stress (9/12/2026)

| Ressource | Origine | Licence |
|---|---|---|
| Maître de jeu iakwfx, KwFX Plaisir (écho de toucher, célébrations), KwFX Perf (échelle d'image adaptative) | Modules communs Kwélafé | Propriété Kwélafé |
| Rond de respiration (mode tranquille), pétales, 150 niveaux avec Grande pêche tous les 10 niveaux, mots créoles de la rivière | Code du jeu + KwFX | Propriété Kwélafé |
| 14 nouvelles pages du carnet | Reformulation de sources publiques : DEAL Réunion (dépliant bichiques, communiqués), Direction de la mer Sud océan Indien (arrêté), OFB, IRD (BichiCAM), Fishipedia | Informations factuelles |

## L'embouchure en 3D (28/12/2026)

| Ressource | Origine | Licence |
|---|---|---|
| `modeles/embouchure.glb`, `lit.bin` | Blender 5.3, `outils/bisik-blender/embouchure_jeu.py` (dépôt kwelafe-game-studio, `.blend` gardé). Neufs : lit et berges, bouteille, canette, sac, savate, branche. Repris du Directeur : vouve, cabots, chevrette (labo Vouve et bichique), galets, songes, fougère, alevin (labo Eau vive), arbres et herbes (décor embouchure), vacoa et cocotier (réserve) | Propriété Kwélafé |
| `modeles/butor.glb`, `modeles/paille-en-queue.glb` | Bestiaire de La Réunion (Kwélafé), niveau « moyen » | Propriété Kwélafé |
| `modeles/kaz-1..3.glb` | Labo Kaz créole (paillote, bois, lambrequins), allégées | Propriété Kwélafé |
| `modeles/horizons.bin` | Vrai relief de La Réunion vu des huit embouchures, tiré de la carte 3D (Terrain Tiles, Mapzen, sur AWS). Hauteur accentuée 1,55 fois à l'écran | Réutilisation commerciale permise avec mention des sources (voir `documentation/SOURCES-ET-LICENCES.md`) |
| Eau, ciel, pluie, matières | `scene-embouchure.js`, écrit pour le jeu | Propriété Kwélafé |
| Soleil | KwFX Ombres (heure et date de La Réunion) | Propriété Kwélafé |
| ambiance-riviere, butor-cri, butor-bec, plouf, aile, paille-cri, vagues | Sonothèque du Directeur (Bestiaire, Volkan la pété), ElevenLabs | Usage commercial autorisé par l'abonnement |
| Carnet des bêtes, quatre pages de plus | Fiches du Bestiaire et du labo Vouve et bichique : DEAL Réunion, SEOR, RNN Étang de Saint-Paul, arrêté n° 2021-2687, thèse de C. Thomas (2017) | Informations factuelles |

Bouteille, canette, sac, savate et branche refaits le 29/12/2026 dans Blender (`outils/bisik-blender/objets.py`), sans marque, d'après des photos de Wikimedia Commons regardées et jamais copiées : KDADA, Echendu Tracy, DimiTalen, San906, Angelsharum et une photo du domaine public (libres), Marcos André, Robert Stinnett, Bermi Ferrer, Edna Winti (CC BY 2.0), StromBer (CC BY 3.0), Aw58 (CC BY 4.0). Adresses : `outils/bisik-blender/objets-references.json`.

Retirés : fonds peints, rochers, vouve et déchets en image, héron en formes simples, onomatopées, confettis et pétales.
Le lit de la rivière est une forme type : ce n'est le relevé d'aucune des huit embouchures. Les bichiques sont dessinés bien plus grands que nature.
