/* Les vendeurs du bord de route et le mobilier des routes de La Réunion (labo Monuments péi). Fabriqués dans Blender par outils/monuments-villes/vendeurs.py.
   Modèles : modeles/vendeurs/<id>.glb et <id>-loin.glb. En mètres, sol à y = 0, comptoir vers +z, milieu du stand à l'origine.
   Photos regardées : outils/monuments-villes/vendeurs-references.json. Ni marque, ni enseigne, ni publicité réelle. */
(function (g) {
  'use strict';
  const S = 'Bord de route : les vendeurs', R = 'Bord de route : le mobilier', L = [
    { id: 'vendeur-poulet', nom: 'Le poulet grillé du dimanche', ville: S, l: 4.3, h: 2.7, dit: 'Le dimanche, des grils fument au bord des routes. On y prend le poulet entier, en brochettes ou en sarcives.', suppose: 'La disposition du stand : aucune photo libre d’un stand entier n’a été trouvée. Elle suit des articles de la presse réunionnaise.', photos: 'aucune photo libre du stand entier' },
    { id: 'vendeur-samoussas', nom: 'Le camion à samoussas', ville: S, l: 6.9, h: 2.8, dit: 'Une remorque ouverte sur le côté, une vitrine chaude, des bancs et un auvent.', suppose: 'L’intérieur et les tailles.', photos: 'deux vues de 2026' },
    { id: 'vendeur-kiosque', nom: 'Le kiosque péi', ville: S, l: 6.5, h: 4.2, dit: 'Un petit kiosque de bois sous tôle, avec ses lambrequins et son comptoir.', suppose: 'L’intérieur et les tailles.', photos: 'deux vues de 2022 et 2026' },
    { id: 'vendeur-fruits', nom: 'L’étal de fruits', ville: S, l: 4.3, h: 2.7, dit: 'Letchis autour de Noël, mangues l’été, ananas Victoria : l’étal change avec la saison.', suppose: 'Les tailles et le choix des fruits.', photos: 'trois vues de 2022 et 2026' },
    ...[['panneau-110', 'Panneau 110 km/h', .8, 2.5], ['panneau-fin110', 'Fin de 110 km/h', .8, 2.5], ['panneau-rapide', 'Début de voie rapide', .8, 2.7], ['panneau-rapide-fin', 'Fin de voie rapide', .8, 2.7], ['panneau-50', 'Panneau 50 km/h', .66, 2.3], ['panneau-30', 'Panneau 30 km/h', .66, 2.3], ['panneau-pieton', 'Passage piéton', .66, 2.5], ['panneau-dos', 'Ralentisseur', .66, 2.5], ['glissiere', 'Glissière de sécurité', 4, .75], ['separateur', 'Séparateur central', 4, .75], ['muret-route', 'Muret de basalte', 4, .7], ['delineateur', 'Balise de bord de route', .16, .95]].map(([id, nom, l, h]) => ({ id, nom, ville: R, l, h, dit: l === 4 ? 'Un morceau de quatre mètres, à répéter le long d’une route.' : 'Un objet de route, à poser au bord de la chaussée.', suppose: 'Les tailles sont des repères.', photos: 'routes de l’île' }))
  ];
  g.KwVendeurs = { liste: L, un: id => L.find(v => v.id === id), url: (id, loin) => 'modeles/vendeurs/' + id + (loin ? '-loin' : '') + '.glb' };
  if (typeof module !== 'undefined') module.exports = g.KwVendeurs;
})(typeof window !== 'undefined' ? window : globalThis);
