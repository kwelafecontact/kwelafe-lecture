# KwFX Agent : l'agent du cœur de KwFX

Version 1.0, 15 décembre 2026. Statut : Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Ce que c'est

Décision de KWélafé : implanter un agent IA au cœur de KwFX.

Les autres modules du cœur savent faire une chose : le professeur connaît l'île, iakwfx note un jeu, KwFX Perf mesure. L'agent tient la boucle entière et se sert des autres comme d'outils :

1. comprendre la demande ;
2. planifier (un plan étape par étape, chaque étape avec son outil et sa preuve) ;
3. observer la page qui tourne ;
4. décider (les actions, la plus grave d'abord) ;
5. agir (seulement si on le lui permet) ;
6. vérifier (mesurer de nouveau, annuler si c'est pire) ;
7. retenir (journal, leçons, missions, gardés sur l'appareil).

Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-agent.js`, global `KwFX_AGENT`, dans le socle du Cœur v1.6 (copie dans chaque jeu par `outils/synchroniser-coeur.cjs`). Il est inscrit dans la mémoire d'iakwfx (savoir `agent-kwfx`) et compte comme quatorzième compétence d'iakwfx, en option.

## Sa mission (décision de KWélafé, 15 décembre 2026)

1. **Optimiser le jeu en le comparant aux jeux du même genre.** `KwFX_AGENT.comparer(genre)` donne les jeux de référence du genre, les jeux Kwélafé du même genre, ce qui marche dans ce genre et des repères de jouabilité (part de niveaux réussis, secondes avant le premier geste, gestes par minute, échecs d'affilée, durée d'un niveau). 14 genres : match-3, memory, quiz, plateforme, course, gestion, fusion, billes en chaîne, visée, pêche, jeu de société, exploration, gestes et savoir-faire, protéger et sauver.
2. **Pousser l'amélioration jusqu'à la meilleure configuration.** Deux voies :
   - avec un robot ou une simulation, `KwFX_AGENT.optimiser({ jeu, parametres, appliquer, mesurer })` change un réglage à la fois et s'arrête quand aucun réglage voisin ne fait mieux (ou quand le budget d'essais est épuisé) ;
   - au fil des vraies parties, `KwFX_AGENT.prochaine(jeu, parametres)` donne la configuration à jouer, `KwFX_AGENT.seance({ jeu, genre, config })` la mesure, et `KwFX_AGENT.meilleure(jeu)` rend la meilleure connue : on confirme la meilleure, on essaie ses voisines, puis on la garde.
3. **Être garant de l'image et de la qualité de Kwélafé Production.** `KwFX_AGENT.garantir()` rend un feu vert, orange ou rouge. Rouge : erreur de page, voix, chevauchement, cadence sous 24 images par seconde, texte qui met la pression, satisfaction du Maître de jeu sous 100. Orange : des réserves restent (captures non confirmées, note du Maître non fournie, jouabilité non mesurée ou sous 70, lien du site absent, remarques de relecture). Le feu n'est vert que si rien ne reste.

Le plan d'un jeu passe donc à 15 étapes : « Comparer aux jeux du même genre » après la mémoire, « Chercher la meilleure configuration » avant le contrôle, et le contrôle commence par le feu de l'agent.

### Ce que cette mission ne prouve pas

- Les jeux de référence sont cités comme repères de genre. **Les fourchettes de jouabilité sont des repères de conception écrits dans le module, pas des mesures relevées dans ces jeux**, et aucune recherche sur le net ne les appuie pour l'instant : elles sont à confirmer en jouant aux références, puis à corriger dans la liste `GENRES` du fichier.
- La note de jouabilité est l'écart aux repères du genre. Elle ne mesure ni le plaisir ni ce qu'on apprend, et ce n'est pas la satisfaction du Maître de jeu.
- La « meilleure configuration » est la meilleure parmi celles essayées, trouvée en changeant un réglage à la fois : un sommet local. Elle vaut ce que vaut la fonction `mesurer` fournie par le jeu.
- Au fil des vraies parties, la note d'une configuration repose sur peu de parties (une séance n'est gardée qu'à partir de trois niveaux joués) et sur un seul appareil.
- L'agent ne juge ni la beauté d'une image ni un fait qu'il ne connaît pas : le regard de KWélafé reste le dernier mot.
- Aucun jeu n'est encore branché sur `seance`, `optimiser` ou `garantir` : la mission est prête dans le cœur et prouvée par les tests, pas encore appliquée à un jeu.

### Brancher un jeu

```js
const A = KwFX_AGENT, P = { vitesse: { valeurs: [0.8, 1, 1.2] }, delaiIndice: { min: 4, max: 12, pas: 2 } };
const essai = A.prochaine('mon-jeu', P);          // la configuration de cette partie
reglerLeJeu(essai.config);
const s = A.seance({ jeu: 'mon-jeu', genre: 'match3', config: essai.config });
// dans le jeu : s.signal('action') à chaque geste, s.signal('debut') au début d'un niveau, s.signal('reussite') ou s.signal('echec') à la fin
s.finir();                                        // à la fin de la partie : mesures, note de jouabilité, mémoire
```

Le joueur ne voit rien de tout cela : aucun message, aucun minuteur, aucune récompense liée à ces mesures. Les réglages essayés doivent tous rester dans une plage confortable choisie par le concepteur.

## Ce que ce n'est pas

- Sans cerveau branché, **ce n'est pas un modèle de langage**. L'agent raisonne avec des règles écrites dans son fichier et avec les fiches des autres modules. Il ne comprend que les mots qu'il connaît (liste `PISTES` du fichier) et il répond « je ne veux pas deviner » quand il n'a rien.
- Aucune clé et aucun appel réseau dans le module. Un vrai modèle de langage ne peut venir que de la page, par `KwFX_AGENT.brancherCerveau(fonction)`. Aucun cerveau n'est branché dans le dépôt aujourd'hui.
- Ses constats sont une lecture de la page, pas une note de jeu. La satisfaction 100/100 reste celle du Maître de jeu d'iakwfx.
- Il ne remplace pas les captures : son contrôle des chevauchements ne voit que les boutons de l'écran affiché, dans une seule orientation.

## Mode d'emploi

```js
const A = window.KwFX_AGENT;

// 1. Une mission
const m = A.mission('jeu 3D sur le pétrel de Barau pour le cycle 3');
m.compris;        // { type, public, dimension, modules, aDemander }
m.etapes;         // 15 étapes pour un jeu, 11 pour un atelier
m.texte();        // le plan à copier
m.suivant();      // l'étape à faire maintenant
m.fait(1, 'phrase validée par KWélafé');
A.missions(); A.reprendre(m.id);   // les missions sont gardées sur l'appareil (12 au plus)

// 2. Observer, décider
const o = await A.observer();      // 1,5 s de mesure de cadence
o.constats;                        // [{ gravite: 'grave' | 'moyen' | 'info', id, texte }]
A.decider(o);                      // [{ id, auto, texte, pourquoi }]

// 3. Agir (seulement si le jeu le veut)
A.confier({ qualite: n => regleMonJeu(n) });   // n de 0 (minimum) à 4 (maximum)
A.regler({ autonomie: 'agir' });               // défaut : 'conseil'
await A.cycle();                               // observer, décider, agir, vérifier
A.veiller({ chaque: 30 });  A.arreter();       // un cycle toutes les 30 s
A.annuler();                                   // défait la dernière action

// 4. Lui parler, et sa mémoire
await A.demander('quelle ombre pour un jeu vu du dessus ?');   // { par: 'local' | 'cerveau', reponse, contexte }
A.retenir('Une carte d\'ombres se recalcule seulement au recadrage.');
A.lecons(); A.journal(20); A.exporter(); A.oublier();
```

### Le plan d'un jeu

Comprendre, se renseigner (professeur), chercher les images de référence, relire la mémoire d'iakwfx, comparer aux jeux du même genre, choisir les mécaniques (5 au moins), bâtir la durée (150 niveaux, letchis, letchi précieux), poser le socle (Cœur, KwFX Perf, drapeau Lo Mahavéli, Gardiens, Simple), régler le rendu, poser le son (aucune voix), relire les textes, chercher la meilleure configuration, contrôler (feu de l'agent, captures paysage et portrait, Maître de jeu 100/100), mettre en ligne (Studio, artefact, pas de ZIP), retenir.

Un atelier ou un labo reçoit un plan plus court, sans aucune règle de jeu (ni score, ni niveaux, ni récompense, ni drapeau imposé).

### Ce que l'agent regarde sur une page

| Constat | Gravité | Comment il le sait |
| --- | --- | --- |
| Cœur absent ou incomplet | grave (jeu) ou moyen | `KwFX_COEUR.etat()` |
| Erreurs de la page | grave | écoute passive `error` et `unhandledrejection` |
| Synthèse vocale appelée | grave | compteur posé sur `speechSynthesis.speak` |
| Boutons qui se chevauchent | grave | rectangles des boutons visibles, plus de 25 % de recouvrement |
| Cadence sous 24 images par seconde | grave | 1,5 s de `requestAnimationFrame` |
| Cadence sous 45, saccades, canevas de plus de 8 millions de pixels | moyen | idem, et taille des canevas |
| Boutons de moins de 40 points | moyen | rectangles (le lien du site est exclu) |
| Règle CSS qui coupe les animations avec « Réduire les animations » | moyen | lecture des feuilles de style |
| Drapeau absent de l'écran | moyen | élément `drapeau` ou appel à `KwFX_DRAPEAU` |
| Fiche Gardiens pas encore déclarée, module chargé sans appel, bouton près du bord, bouton flottant, lien du site, tiret long, orientation | info | lecture de la page |

### Ce que l'agent peut faire seul

Une seule chose aujourd'hui : baisser ou remonter la qualité d'un cran (de 0 à 4), et seulement en autonomie « agir ». Il passe par :

1. le levier confié par le jeu (`KwFX_AGENT.confier({ qualite })`) ;
2. l'échelle de qualité de KwFX Unreal (`KwFX_UNREAL.echelles.appliquer`) si elle est chargée ;
3. l'attribut `data-kw-agent-qualite` sur `<html>` et l'événement `kwfx-agent-qualite`.

Si le jeu n'a confié aucun levier et ne lit ni l'échelle ni l'événement, le changement n'a aucun effet : l'agent le dit (champ `limite`). Après une action, il mesure de nouveau : si la cadence est pire de plus de 8 %, il annule. Tout le reste (chevauchement, erreur, voix, drapeau...) reste « à la main », avec la marche à suivre.

### Brancher un cerveau

```js
KwFX_AGENT.brancherCerveau(function (question, contexte) {
  // contexte : mission en cours, dernière observation, faits du professeur, savoirs d'iakwfx, modules, règles de la maison, leçons
  return monModele(question, contexte);   // Promise d'un texte
});
```

Le cerveau a 45 s pour répondre ; s'il échoue ou ne rend rien, la réponse locale revient avec la raison. La clé d'un modèle ne doit jamais être écrite dans un jeu ni dans le dépôt.

## Dans le Directeur d'effets

Section `#agent` de `KwFX/legacy/kwfx-studio/directeur-d-effets-kwelafe.html` : dresser un plan (trois exemples), cocher les étapes, observer la page, choisir l'autonomie, lancer un cycle, comparer à un genre, voir un essai d'optimisation (sur une fonction d'exemple, pas sur un jeu), demander le feu de l'agent, poser une question, retenir une leçon, lire le journal, copier ou effacer la mémoire. La page charge pour cela le registre des savoirs, le Cœur (sans charger le socle), l'agent et la mémoire.

## Au chargement

Rien n'agit sur le jeu. Le module pose deux écoutes passives : les erreurs de la page (40 au plus) et un compteur sur `speechSynthesis.speak` (la voix reste prononcée, elle est seulement comptée). Aucune boucle, aucun minuteur tant que `veiller()` n'est pas appelé.

## Mesures

- Module : 86 Ko non compressé (55 Ko avant l'ajout de la mission d'optimisation), chargé par chaque jeu qui charge le socle du Cœur. Le coût de chargement sur iPhone et iPad n'est pas mesuré.
- `observer()` : 1,5 s d'écoute des images, aucun rendu supplémentaire.
- Essai dans trois jeux du Studio (Frise de l'île, Volcan en alerte, Koup la kann), écran titre, paysage et portrait, Chromium en rendu logiciel : aucun constat grave, 60 images par seconde. Relevé : une règle CSS « Réduire les animations » dans Frise de l'île (à corriger dans le jeu, non corrigée ici).

## Limites connues

- Compréhension par mots-clés : une demande formulée avec des mots inconnus donne un plan générique.
- Les chevauchements ne concernent que les boutons et les liens visibles ; un texte qui passe sur une image n'est pas vu. Un bouton entièrement caché sous un autre n'est pas vu non plus.
- La fiche Gardiens et le drapeau sont cherchés à l'instant de l'observation : un jeu qui les pose plus tard reçoit une information, pas une faute.
- Les feuilles de style d'une autre origine ne peuvent pas être lues.
- La mémoire est gardée dans le `localStorage` de l'appareil et de l'origine : elle ne suit pas d'un appareil à l'autre. `exporter()` donne un texte à copier pour faire entrer les leçons dans le Cœur.
- Aucun jeu n'a encore confié de levier : la boucle « agir » n'est prouvée que par les tests, pas dans un jeu.

## Tests

- `tests/kwfx-agent.test.cjs` (20 tests, sans navigateur) ;
- `tests/directeur-agent-browser.py` (section du Directeur et observation réelle, paysage et portrait) ;
- `tests/kwfx-regles.test.cjs` (quatorze compétences d'iakwfx).
