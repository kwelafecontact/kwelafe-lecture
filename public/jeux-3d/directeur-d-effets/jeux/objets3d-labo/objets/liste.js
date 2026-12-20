/* Fabriqué par outils/objets3d/liste.cjs : ne pas modifier à la main. */
(function () { var L = [
 {
  "id": "marmite-essai",
  "nom": "Marmite en fonte (objet d'essai)",
  "nomCreole": "",
  "etat": "essai",
  "description": "Objet d'essai fabriqué par le code, sans image de référence. Il sert à vérifier l'atelier : ce n'est pas un portrait fidèle d'une marmite de La Réunion. Il sera remplacé par les objets modelés d'après les images de KWélafé.",
  "dimensions": {
   "largeur": 34.7,
   "hauteur": 24.6,
   "profondeur": 28
  },
  "matieres": "fonte noire",
  "usages": [
   "essai de l'atelier"
  ],
  "niveaux": {
   "detail": {
    "fichier": "detail.glb",
    "triangles": 19384,
    "octets": 360332,
    "matieres": [
     "Fonte du corps",
     "Fonte du couvercle"
    ],
    "textures": 0
   },
   "jeu": {
    "fichier": "jeu.glb",
    "triangles": 984,
    "octets": 22396,
    "matieres": [
     "Fonte du corps",
     "Fonte du couvercle"
    ],
    "textures": 0
   }
  },
  "references": [],
  "controle": null,
  "cree": "2026-12-15",
  "avertissements": []
 }
];
  if (typeof window !== 'undefined') { window.KW_OBJETS_LISTE = L; if (window.KwFX_OBJETS) window.KwFX_OBJETS.inscrire(L); }
  if (typeof module === 'object' && module.exports) module.exports = L;
})();
