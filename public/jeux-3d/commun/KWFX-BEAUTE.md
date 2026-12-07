# KwFX Beauté v1.0 « Zoli » (6 décembre 2026) : la couche de beauté dans le cœur du moteur

Statut : non Stable, mesuré dans Chromium (ordinateur, rendu logiciel) seulement, aucun test iPhone/iPad réel.

## Origine
Audit du 6 décembre 2026 : 11 leviers de beauté comparés dans les 15 jeux du Studio et les 40 jeux de Lecture (comptage de mots-clés dans le code, un indicateur, pas une preuve). Constat : le moteur sait déjà faire beaucoup (étalonnage `rendu2d`, `sensation` avec retour tactile iPhone, `plaisir`, `gouverneur`), mais La grande parcelle, Marché forain et Cyclone alerte ne chargeaient aucun module KwFX.

## Implémenté
- `jeux/paille-en-queue/lib/commun/kwelafe-fx-beaute.js` (`KwFX_BEAUTE`, aussi `fx.beaute()` si le moteur est chargé), sans dépendance, 30 Ko :
  - lumière selon l'heure (aube, jour, heure dorée, crépuscule, nuit plafonnée), suit l'horloge de l'appareil, `?heure=18.5` pour essayer, `intensite` réglable ;
  - décor vivant de dessus : papillons timides, paille-en-queue qui passe, pétales portés par le vent, ombres de nuages (via KwFX Plaisir s'il est là) ;
  - éclat de pétales à chaque toucher, retour tactile (vibration ou « tic » système iPhone), ambiance sonore synthétisée (alizé, tec-tec, criquets), sans voix ;
  - carte postale (frise de lambrequin, timbre 974, cachet, adresse du site) à partager ou télécharger ;
  - qualité qui baisse seule en 3 paliers (images supérieures à 27 ms pendant 2 s).
- Tout est posé sous l'interface du jeu (z-index 2) : aucun chevauchement avec les boutons ni les écrans d'affiche.
- Branché sur : La grande parcelle (bouton 📮 dans la colonne d'outils), Marché forain (bouton sur l'écran de fin), Cyclone alerte (bouton sur le bilan ; sans papillons ni oiseau ni ambiance sonore, par respect du thème et parce que le jeu a déjà son vent).
- Test : `node --test tests/kwfx-beaute.test.cjs` (7 tests). Captures paysage et portrait à 12 h, 18 h, 22 h : aucune erreur console, aucune ressource manquante.

## Limites
- Rendu logiciel dans Chromium : la qualité adaptative est descendue d'un ou deux paliers pendant les mesures. Sur un vrai iPhone ou iPad, à confirmer.
- Le « tic » iPhone dépend de la version de Safari ; Apple Books peut l'ignorer.
- L'heure suivie est celle de l'appareil du joueur, pas celle de La Réunion.
- L'ambiance sonore n'est branchée sur aucun jeu pour l'instant (Marché forain et La grande parcelle n'ont pas de bouton son ; Cyclone alerte a déjà son vent). Elle s'active avec `B.sons(true)` quand un jeu a un bouton son.
- Pas encore branché sur Paille-en-queue (jeu three.js : la carte postale demande `preserveDrawingBuffer` et le décor de dessus n'y a pas de sens) ni sur les jeux de Lecture (autre dépôt).
