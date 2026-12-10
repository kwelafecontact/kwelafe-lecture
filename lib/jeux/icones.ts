// Quelle icône dessinée remplace l'emoji de chaque jeu (components/Ico.tsx).
// Les jeux qui ont une vraie vignette ou une capture n'apparaissent pas ici.
export const ICO_JEU: Record<string, string> = {
  // Jeux 3D
  "koup-koup": "mangue",
  "koup-rougail-v2": "marmite",
  "cascade-pei-v2": "ananas",
  "pete-petard-v3": "feuartifice",
  "mariaz-la-vanille-v2": "vanille",
  "koup-kann-v2": "canne",
  "tap-tap-moustik-v2": "moustique",
  "bichik-rush-v2": "poisson",
  "marche-des-jus-v2": "jus",
  "bouclier-volcan-v2": "volcan",
  "kass-koko-v2": "coco",
  "route-littoral": "voiture",
  "kar-pei": "bus",
  "plas-pei": "carte",
  "blocs-de-kaz": "kaz",
  "pixel-pei": "palette",
  "kaz-gramoun": "lampion",
  "zoizodoku": "oiseau",
  "mot-pei": "lettres",
  "tang-i-kour": "tangue",
  "apres-cyclone": "arcenciel",
  // Mini-jeux 2D (même identifiant pour « Kosa in shoz ? » en 2D et en 3D)
  "kosa-in-shoz": "question",
  "zarlor": "lettres",
  "oussa-i-le": "carte",
  "gardiens-de-l-ile": "gecko",
  "expressions-a-recoller": "bulles",
  "case-bleue": "cle",
  "traces-des-libres": "montagne",
  "kabar-marmay": "tambour",
  "coulee-de-lave": "volcan",
  "tap-tap-moustik": "moustique",
};

/** Les jeux 3D rangés par thème, pour les carrousels de la page Jeux.
 *  Les jeux qui ont une vraie capture d'écran passent devant : Nouvel an et Bouclier
 *  volcan ouvrent la page, Koup Koup et M.Edmond Albius ouvrent leur famille. */
export const FAMILLES_3D: [string, string, string[]][] = [
  ["Fête et volcan", "Les grands moments de l'île", ["pete-petard-v3", "bouclier-volcan-v2"]],
  ["Saveurs péi", "Fruits, cari, canne, vanille et jardin", [
    "koup-koup", "mariaz-la-vanille-v2", "koup-kann-v2", "zardin-pei", "letchi-express", "ferme-pei", "koup-rougail-v2", "cascade-pei-v2",
    "kass-koko-v2", "marche-des-jus-v2", "bichik-rush-v2", "match3-pei",
  ]],
  ["La vie péi", "La route, la kaz, le cyclone", [
    "route-littoral", "kar-pei", "plas-pei", "blocs-de-kaz", "kaz-gramoun",
    "pixel-pei", "apres-cyclone", "tap-tap-moustik-v2",
  ]],
  ["Mots et réflexion", "Faire marcher sa tête", ["mot-pei", "zoizodoku", "kosa-in-shoz", "tang-i-kour"]],
];
