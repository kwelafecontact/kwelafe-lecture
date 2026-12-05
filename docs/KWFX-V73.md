# KwFX V7.3 « Universal Engine » (RC9.10), 5 décembre 2026

Moteur fourni par KWélafé (archive « KwFX-V7.3-Universal-Engine-Complete-Sans-Jeux »). Il est installé dans
`public/jeux-3d/commun/kwfx-v73/` (fichier `kwfx-v73.browser.js`, SHA-256 `1113d9ceea147921642db362996c21571a94adcf8206960fadd352f858de7fe9`, identique à l'archive) et branché dans KwFX
par le module `public/jeux-3d/commun/kwelafe-fx-v73.js`.

## Règle pour tous les jeux, anciens et nouveaux

- Tout jeu qui charge `kwelafe-fx.js` reçoit V7.3 **automatiquement** (même mécanisme que Sensation, Mixaj et Gouvèrnèr). Rien à ajouter dans le jeu.
- Le moteur est piloté par la boucle du gouverneur v5.6 : **aucune seconde boucle requestAnimationFrame**.
- Un nouveau jeu fait simplement `const fx = KwFX.init({...})`, puis lit `fx.v73.etat()` ou utilise `fx.v73.moteur` (`.gameplay`, `.living`, `.performance`, `.research`, `.behavior`).
- Jeu avec sa propre boucle et sans gouverneur : appeler `fx.v73.frame(dtMs)` à chaque image.
- Interrupteur : `KwFX.init({ v73: false })`, `?kwfx73=0`, ou `localStorage.setItem('kwfx-v73','0')`. Les EPUB (`support:'epub'`) ne le chargent pas.
- `KwFX.sante().v73` donne l'état du moteur.

## Limites (reprises de l'archive)

Candidat, **non certifié** : pas de test sur iPhone/iPad physiques, pas de mesure GPU ni batterie. Le moteur ne dessine rien : le rendu reste celui de chaque jeu.
Les modules historiques de l'archive (`living/`, `premium/`, `KwFX/pei`, etc.) ne sont pas branchés : seul le bundle navigateur V7.3 l'est.
`iakwfx` de l'archive est plus ancien que celui du site (mécaniques 58 Ko contre 72 Ko) : le site garde le sien.

## Copies isolées non migrées

`letchi-express/kwelafe-fx.js` (v5.6, copie à part) et `match3-pei/vendor/kwelafe-fx.js` (v5.4, sans mécanisme de modules) gardent leur propre moteur.
