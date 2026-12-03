# Kwélafé — Pêche de rivière · Aventure infinie V1.0

## Démarrer
- `index.html` : édition légère mobile, autonome, recommandée sur iPhone, iPad et Android.
- `complete.html` : édition avec sources historiques KwFX et IAKwFX embarquées, recommandée sur ordinateur et pour l'intégration technique.
- Héberger le dossier sur un serveur statique HTTPS, puis ouvrir `index.html` dans Safari sur iPhone/iPad. L'aperçu de Fichiers ou l'aperçu d'une pièce jointe iOS ne garantit pas l'exécution du JavaScript.
- Dans Safari, l'ajout à l'écran d'accueil est possible via Partager > Sur l'écran d'accueil. Ce pack n'est pas une application App Store ni une PWA hors ligne certifiée.
- Aucun compte, paiement réel, bibliothèque distante ou installation npm n'est requis pour la version autonome. Les liens documentaires externes sont facultatifs.

## Aventure
Le niveau de campagne est distinct du réglage des 12 paliers de difficulté. Chaque chapitre comporte 10 missions calculées à la demande. Les missions tournent entre capture, retour au bassin, ateliers et quiz. Les objectifs restent plafonnés et 100 000 niveaux consécutifs ont été contrôlés dans les tests. Ce sont des combinaisons procédurales de contenus existants, non 100 000 scènes inédites. Les réponses distinctes peuvent rapporter des letchis une fois par niveau ; chaque mission validée donne une récompense et de l'XP. Le carnet garde les 30 dernières validations et les compteurs cumulés.

## Bassin
Les espèces actuellement achetables et pêchables dans le bassin de simulation sont le tilapia (bouchon/toc) et la truite arc-en-ciel (mouche). Les autres espèces du bestiaire demeurent documentaires, observables ou propres à des ateliers. Les anciens résidents sont conservés si compatibles avec le format de sauvegarde. Le bassin mémorise jusqu'à 48 individus ; une nouvelle remise au bassin plein remplace le plus ancien, tandis qu'un individu déjà mémorisé est mis à jour. La glacière conserve les 40 dernières entrées. Les règles du jeu ne constituent pas une autorisation de pêche, de transport ou d'introduction de poissons réels.

## Sauvegarde
Les données restent sur l'appareil via localStorage, notamment les clés historiques `river-preview` et `kw-river-atelier-v2`, ainsi que `kw-fishing-campaign-v1`. L'export JSON et l'import avec confirmation sont prévus dans le jeu. Le transfert entre appareils est manuel, sans synchronisation avec un compte Kwélafé. Les sauvegardes sont propres à l'origine web (domaine/protocole/port). Exporter avant un changement d'hébergement. En navigation privée ou si le stockage est refusé, la progression peut être perdue.

## Graphismes
Budget Canvas mobile abaissé à 400 000 pixels maximum pour la scène et les ateliers (hors autres surfaces techniques), DPR de scène plafonné à 1 ; caches et repli Canvas conservés. Rendu 3D du pêcheur désactivé par défaut dans l'édition mobile, réglable. Les options avancées sont repliées ; les backends WebGL2 et WebGPU restent expérimentaux. Le jeu interrompt les ateliers lorsque le menu modal est ouvert et suspend la simulation en arrière-plan.

## Validation et limites
57 contrôles réussis sur Chromium headless, profils 390 × 844, 820 × 1180 et 1280 × 800. Les parcours capture et atelier utilisent des états de fin injectés, et la persistance est vérifiée avec un localStorage simulé restauré dans une nouvelle page. Les 100 000 missions sont vérifiées par calcul, pas jouées une par une. Les tests physiques Safari/iPhone/iPad, le débit réel d'images, l'import interactif, la fidélité biologique des visuels et la certification GPU restent à réaliser. Les contrôles ne certifient pas la production commerciale ni les règles réelles de pêche. Aucun déploiement n'a été effectué. Voir `tests-*.json` et `manifest.json`.
