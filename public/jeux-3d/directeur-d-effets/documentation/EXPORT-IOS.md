# Export en application iOS (12 décembre 2026)

Outil `outils/export-ios/preparer.cjs` : prépare un projet **Capacitor** autour d'un jeu ou d'un labo du Studio.

```
node outils/export-ios/preparer.cjs jeux/moteur-labo "Labo moteur KwFX" fr.kwelafe.labomoteur sortie-ios
```
Il copie le jeu et `jeux/commun/` dans `www/`, écrit `capacitor.config.json`, `package.json` et un `LISEZ-MOI.md` avec les étapes. Testé ici : le projet se prépare (19 fichiers pour le labo) et l'identifiant invalide est refusé.

## Ce qui n'est PAS fait
- **L'application n'est pas fabriquée.** Il faut un Mac avec Xcode, `npm install`, `npx cap add ios`, une équipe de signature Apple et un compte développeur pour l'App Store. Rien de cela n'existe dans cet environnement Linux.
- Pas de test sur iPhone ou iPad, pas de soumission à l'App Store.
- Les jeux qui appellent le site (jetons, letchis du site) ne fonctionnent pas hors ligne dans l'application.
- Règles Kwélafé conservées : aucun achat caché, aucune publicité, aucune voix.

Non Stable.
