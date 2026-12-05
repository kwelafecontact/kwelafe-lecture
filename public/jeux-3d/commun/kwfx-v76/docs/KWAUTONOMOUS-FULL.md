# KwAutonomous FULL — garde-fou de production

Instruction de développement permanente : remplace les seuils de 30 et 1 000 intégrations et toute validation humaine intermédiaire de routine. Le registre historique `REGISTRE-KWAUTONOMOUS-1000.json` est conservé sans réécriture des preuves.

## Périmètre et état initial

- Programme de référence : `KwFX-V7-Plan-implementation(1).md`, SHA-256 `664a154f4de1ce1a07e75fbd66a5148bc82ec9e7c8592fcd2b5142893f94383c` ; 12 500 unités candidates autour de 300 fonctions cibles, à auditer et dédupliquer, pas 12 500 fonctionnalités distinctes.
- Inclure les extensions validées : IAKwFX, KwBiome et les exigences de gameplay, patrimoine réunionnais, rendu 2D/2.5D/3D, mobile et certification.
- Reprise : KWA-0007 ; registre antérieur : six intégrations et rapport de 182 tests réussis. Aucun décompte global fiable des unités restantes avant rapprochement avec le programme.

## Exécution

1. Inspecter les sources et les preuves, identifier les écarts réels et les dépendances. Ne pas recoder les fonctions existantes sans motif.
2. Choisir et réaliser les lots exécutables dans un ordre cohérent ; avancer sans demander de feu vert, de validation intermédiaire ou de confirmation de routine. Aucun seuil numérique ne clôt le programme.
3. Pour chaque lot : sauvegarder les fichiers concernés, modifier le code réel, intégrer les API et les usages concernés, tester les cas normaux, limites et erreurs, exécuter les non-régressions, mesurer les performances si pertinentes. Corriger ou restaurer en cas d'échec. Ne pas compter une correction de rapport, un test seul, un renommage, une API vide ou une proposition comme fonctionnalité nouvelle.
4. Maintenir les API et les fallbacks, prioriser iOS/Safari, iPadOS et Android, respecter les budgets CPU/GPU/mémoire, répartir les travaux entre modules. Pour les productions réunionnaises, vérifier les sources visuelles et documentaires, les droits et la pertinence locale ; distinguer corpus, règles heuristiques et entraînement neuronal réel.
5. Consigner pour chaque intégration : ID, fonction cible, unités couvertes sans doublon, fichiers et empreintes, tests réellement exécutés, résultats, limites et statut. Les mesures simulées ne sont pas des certifications matérielles. Ne pas falsifier les compteurs.
6. En fin de lot, choisir le suivant automatiquement dans la mesure des ressources disponibles. À une limite de session, sauvegarder le point de reprise exact et l'état des tests ; aucune exécution en arrière-plan n'est impliquée. Une prochaine invocation reprend le registre sans exiger une validation de fond.
7. Interrompre uniquement pour un blocage réellement non résoluble, une limite d'exécution ou une autorisation incontournable ; contourner les tâches bloquées et poursuivre les tâches indépendantes lorsque possible. Ne pas déployer, engager de dépenses, écraser des données irremplaçables ou contourner des autorisations.
8. Fin du programme : chaque exigence auditée possède une preuve d'implémentation et des tests adaptés, ou une justification explicite de fusion, non-applicabilité ou blocage ; présenter les écarts non résolus comme tels. Certification finale uniquement avec preuves suffisantes, notamment tests physiques si requis. Aucun ZIP sans demande explicite.

Ce document établit une règle de production ; il n'est pas un exécuteur autonome ni une tâche planifiée. Son ajout ne constitue pas une intégration fonctionnelle du moteur.
