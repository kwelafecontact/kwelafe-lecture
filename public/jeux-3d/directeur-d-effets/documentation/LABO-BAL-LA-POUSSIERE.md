# Labo « Bal la poussière » (29 décembre 2026)

Page `jeux/bal-la-poussiere-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix, ni minuteur), module `KwFX_SEGA` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-sega.js`), option `sega` du Cœur, onglet « Bal la poussière » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché.

Accord de KWélafé : un labo dans l'esprit du maloya, sur le séga dansé en couple dans une salle verte, sur la terre battue.

## Ce qu'on peut faire
Choisir une figure ou laisser les couples choisir, régler la vitesse (60 à 136 battues par minute), ralentir, montrer les appuis, rendre la terre plus sèche ou l'arroser, changer le nombre de couples (1 à 4) et de gens autour, passer du soir au plein jour, écouter la musique, un instrument seul ou le faire taire.

## S'en servir dans un jeu
```js
const plan = KwFX_SEGA.tirer(7, { couples: 3, autour: 6 });
const c = KwFX_SEGA.couple(lui, elle, plan.couples[0]);        // deux personnages de KwFX_PERSONNAGES, jupe_longue conseillée
const m = KwFX_SEGA.jouer(autre, 'accordeon');                 // accordeon, violon, banjo, triangle, autour, banc
const P = KwFX_SEGA.poussiere({ max: 900 });
b += dt * tempo / 60;                                          // une seule horloge pour tous
c.maj(dt, b, tempo); lui.maj(dt); elle.maj(dt); c.jupe();
c.appuis().forEach(a => P.lever(a.x, a.z, a.force, secheresse)); P.maj(dt);
const o = KwFX_SEGA.orchestre(ctx, sortie); KwFX_SEGA.coups(b0, b1).forEach(k => o.jouer(k, instant, place));
```
Le couple est calculé comme un seul corps (milieu, direction, distance) : les partenaires ne se croisent jamais et le point où les mains se tiennent est le même pour les deux. Le pied d'appui reste planté dans le monde. Le rendu de la poussière est dans `jeux/bal-la-poussiere-labo/decor.js` (`voile`). La salle, les palmes, les pompons, la frise, la couronne, les lampes et les instruments sont dans `modeles/bal.glb` (Blender, `outils/sega-blender/bal.py`, `bal.blend` gardé) .

## Ce qui est vrai, reconstruit, estimé
- **Dans les textes** : les noms piqué, dos à dos, tèr à tèr, chaloupé (fiche du patrimoine culturel immatériel) et roulé (INA) ; partenaires proches sans être collés, genoux pliés dans certaines figures ; bassin qui tourne, couples qui avancent dans le sens d'une montre ; accordéon diatonique, violon, banjo et triangle ; la salle verte de feuilles tressées, sa couronne, ses fleurs en papier.
- **Reconstruit, à faire valider par des danseurs** : le dessin de chaque figure ; « le balancé » et « le tour » sont à nous. « Tèr à tèr » est compris comme une descente, pieds au ras du sol : les textes ne disent pas comment on fait. La prise des mains (sa main gauche, sa main droite à elle) diffère un peu de ce que dit l'INA.
- **Écrit pour le labo** : l'air, seize mesures en sol. Ce n'est pas une chanson connue.
- **Estimé** : la quantité de poussière, la taille de la salle, la forme du banjo et des lampes. **Imaginé** : les vêtements, les pieds nus, la place des gens.

## Sources
La liste est à l'écran et dans `KwFX_SEGA.SOURCES`. Photos regardées, jamais copiées : trois photos de salle verte par Aure-dzil (Wikimedia Commons, CC BY-SA 3.0), deux accordéons diatoniques (Jpascher, CC BY-SA 2.5 ; Hohner, CC BY 2.0). Aucune photo de banjo réunionnais n'a été vue.

## Mesures (Chromium, rendu logiciel)
Pied posé : 0,0 mm de glisse par image sur les sept figures ; mains tenues à 9 cm d'une paume à l'autre ; couples à plus de 2 m ; terre sèche : plus de 600 bouffées, terre mouillée : aucune après quarante secondes. Contrôle d'interface de 95 à 99 dans les quatre formats.

## Limites
Non testé sur iPhone ni iPad, fluidité non mesurée ; musique mesurée, pas écoutée ; environ un million de triangles en qualité moyenne. Pas de bras qui se lève pour faire tourner la dame. Une jupe longue plutôt qu'une robe de bal.

Tests : `tests/kwfx-sega.test.cjs`, `tests/bal-la-poussiere-labo-browser.cjs`, `tests/directeur-sega-browser.py`.
