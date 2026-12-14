# Mon potager péi : les nouveautés de KwFX Champ (14 décembre 2026)

Statut : non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Ce qui est ajouté
- Calendrier réunionnais : saison chaude et humide de novembre à avril, fraîche et sèche de mai à octobre. Hors saison, la plante pousse plus lentement (jamais de punition). Le niveau 1 tombe en juin, puis un mois par niveau.
- Rotation des cultures : même légume deux fois de suite, la terre se fatigue (pousse plus lente, terre plus claire). Une autre famille la repose. Historique de 4 cycles par parcelle.
- Sécheresse certains niveaux de saison sèche : la terre sèche vite, le paillage aide.
- Outil Loupe (dès le niveau 3) : fiche de la plante avec durées et famille, chaque donnée est marquée « source » ou « repère à valider ».
- Question du jardinier (pastille « ? » après la première récolte) : 44 questions tirées de KwFX Champ (rotation, sol, altitude, gel, cyclone, sécheresse, ravine), sans note ni minuteur, jeu en pause pendant la question.
- 150 niveaux : deux chapitres ajoutés, « Les saisons du jardin » et « Gardien du jardin péi ».
- KwFX Gardiens (fiche, gestes comptés, bilan) et KwFX Perf (pas fixe) branchés. Chaque geste juste et chaque récolte envoient un événement à KwFX.

## Sources et limites
DAAF, Cirad, Météo-France, KwFX Champ v4.5 à v4.9 (Studio). Les « repères » sont à faire valider avant usage scolaire.

## Tests
- `tests/potager-reel.test.ts` (7), `tests/captures-potager-pei.cjs` (cartes, paysage et portrait), `tests/potager-pei-robot.cjs` (partie jouée avec de vrais touchers), `tests/iakwfx-potager-pei.cjs` (Maître de jeu).
- Maître de jeu : 100/100 en paysage, 98 à 99/100 en portrait (rapports `certification/iakwfx-potager-pei-*.txt`).
