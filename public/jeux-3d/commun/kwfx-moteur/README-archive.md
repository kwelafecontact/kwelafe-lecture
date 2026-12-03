# KwFX — Engine-only RC1 · 3 décembre 2026

Archive additive des sources du moteur. Aucun jeu HTML, écran de jeu, campagne, niveau, portefeuille de letchis, bassin de joueur, boutique ou sauvegarde de joueur. Aucun déploiement.

## Contenu
- `legacy/kwfx-studio/` : KwFX 5.4 historique, sonothèque, mécaniques et asset SVG historique, octets inchangés par rapport à `KwFX-INTEGRAL-Marine-RC1.zip`.
- `iakwfx/` : modules historiques de direction de jeu, dont le catalogue de métadonnées des jeux (ce n'est pas leur code jouable). Sources inchangées.
- `extensions/kwelafe-fx-next.js` : bibliothèque KwFX Next déjà présente dans le ZIP de référence, non fusionnée avec le noyau historique.
- `ile/` : bibliothèques de simulation, climat, végétation, faune/agents, cheveux, données réunionnaises et effets de l'île vivante ; sans application de démonstration.
- `marine/` : sources modulaires du cycle marin RC10, conservées à l'identique. Certaines dépendent de variables et fonctions de leur hôte historique. Ne pas charger tous les fichiers d'un bloc. Aucun HTML marin. Les deux adaptateurs d'interface propres au jeu ont été exclus.
- `river/kwriver-graphics.js` : adaptation autonome du moteur aquatique de la dernière édition Complete de Pêche de rivière. Terrain, cascade, flux, végétation, lumière, météo et crues, maillage d'ondes, écume, sédiments, caustiques, caches et compositeur optique WebGL2/WebGPU optionnel avec secours Canvas. Les interactions sont exposées via une API générique et le moteur n'a pas besoin de Riviere, KwFishingLanding, d'un DOM de jeu ni de contrôles d'interface. Les sons météo sont des callbacks à connecter à l'hôte.
- `aquatic/` : dessin naturaliste 2D et rendu anatomique 3D procédural, catalogue de 22 modèles (dessins non certifiés scientifiquement). Aucun écran de bestiaire ni logique de capture. Les variantes de combat et leur worker spécialisé ne sont pas reprises dans cette extraction générique.
- `runtime/kw-render-clock.js` : horloge à pas fixe avec cadence 30/60, rattrapage limité et compteurs ; l'hôte doit contrôler l'animation, la visibilité et l'adaptation des budgets.

## Installation pour Claude / Codex
Voir `INTEGRATION.md`. Copier les modules requis dans le projet moteur, en conservant un commit de référence. Les sources historiques sont des bibliothèques distinctes et non un nouveau moteur fusionné. Le ZIP ne contient pas tous les éventuels moteurs de studio qui n'existaient pas dans les sources disponibles : notamment pas de SDK 3D RC9 complet. Les fichiers audio MP3 propres aux jeux ne sont pas fournis ; réutiliser la sonothèque du projet hôte, en contrôlant les chemins. Ne pas écraser les versions historiques ou les adaptateurs de production automatiquement.

## Validation
42 fichiers JavaScript contrôlés par `node --check`, zéro erreur de syntaxe. Le SDK rivière autonome a été exécuté dans Chromium sur trois tailles d'écran simulées : rendu Canvas, impacts, rejet des impacts profonds, montée des eaux, augmentation du courant, indépendance des instances et destruction. Le rendu 2D et rasterizer CPU 3D ont été testés sur un modèle tilapia. L'horloge synthétique 60 Hz a produit 300 mises à jour et 300 dessins programmés à 30 Hz en dix secondes. Les JSON joints contiennent les mesures ; ce ne sont pas des mesures de FPS réels.

WebGL2 et WebGPU n'ont pas été activés dans les tests logiciel : le chemin Canvas a été utilisé. Pas de certification physique Safari/iPad/iPhone, de 30/60 FPS réels, ni de nouvelle validation d'ensemble des modules marins/île/IA historiques. Version candidate, pas Stable. Aucun déploiement.
