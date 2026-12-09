// =====================================================================
// PLAS PÉI : les données du jeu (lieux, chapitres, niveaux)
//
// POUR AJOUTER UN LIEU : une ligne dans LIEUX, puis son id dans le tableau « lieux » d'un chapitre.
//   [ id, nom, type, latitude, longitude, rayon en km, fiche (facultative) ]
//   type : C commune · S sommet · Z cirque ou plaine · V village ou îlet · M bord de mer ·
//          L site · Q quartier
//   rayon : la zone où le joueur a « juste » (trankil la rend plus large, problèm plus étroite).
// POUR AJOUTER UN CHAPITRE : un objet dans CHAPITRES (nom, niveaux, lieux). Les niveaux se
// construisent tout seuls : chaque niveau présente de nouveaux lieux et fait réviser les anciens.
//
// Les positions viennent de la carte de Letchi Express (communes, sommets, cirques, villages, îlets,
// aéroports), sauf les lieux-dits et quartiers, placés à environ 1 km près : leur rayon est
// volontairement généreux. À affiner avec une source officielle (IGN, OpenStreetMap) si besoin.
// =====================================================================

// Même projection que la carte de Letchi Express : 1 unité du monde = 1 km
export const KM = 0.0714, W = 1280, H = 1024, X0 = 100, Y0 = 0;
export function ll2xz(lat, lon) {
  const n = 2048, tx = (lon + 180) / 360 * n, ty = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n;
  const px = (tx - 1337) * 256 - X0, py = (ty - 1145) * 256 - Y0;
  return { x: (px - W / 2) * KM, z: (py - H / 2) * KM };
}

export const QUESTIONS = {
  C: 'Trouve la commune', S: 'Trouve le sommet', Z: 'Trouve ce lieu des Hauts', V: 'Trouve ce village', M: 'Trouve ce bord de mer', L: 'Trouve ce site', Q: 'Trouve ce quartier',
};
/** Les rangs du cartographe : plus on gagne d'étoiles, plus le titre grandit. */
export const RANGS = [[0, 'Moussaillon'], [6, 'Marin'], [18, 'Pilote'], [45, 'Navigateur'], [100, 'Cartographe'], [200, 'Grand cartographe'], [350, 'Maître de l’île'], [550, 'Légende de l’île']];
export const rangPour = e => RANGS.filter(r => e >= r[0]).pop()[1];

export const TYPES = {
  C: 'Commune', S: 'Sommet', Z: 'Cirque · plaine', V: 'Village · îlet', M: 'Bord de mer', L: 'Site', Q: 'Quartier',
};

// [id, nom, type, lat, lon, rayon (km), fiche]
const BRUT = [
  // ---- Les 24 communes ----
  ['saint-denis', 'Saint-Denis', 'C', -20.8789, 55.4481, 6, 'La préfecture de La Réunion, au nord de l’île.'],
  ['saint-pierre', 'Saint-Pierre', 'C', -21.3393, 55.4781, 5, 'La capitale du Sud.'],
  ['saint-paul', 'Saint-Paul', 'C', -21.0097, 55.2708, 7, 'La première capitale de l’île, au fond de sa grande baie.'],
  ['saint-benoit', 'Saint-Benoît', 'C', -21.0339, 55.7126, 6, 'La grande ville de l’Est, entre l’océan et les Hauts.'],
  ['le-tampon', 'Le Tampon', 'C', -21.2781, 55.5173, 6, 'Grande commune des Hauts, jusqu’à la Plaine des Cafres.'],
  ['saint-andre', 'Saint-André', 'C', -20.9614, 55.65, 4.5, 'Ville de l’Est, entourée de champs de canne.'],
  ['saint-louis', 'Saint-Louis', 'C', -21.2866, 55.4119, 5, 'Ville du Sud-Ouest, point de départ de la route de Cilaos.'],
  ['le-port', 'Le Port', 'C', -20.9372, 55.2917, 3.5, 'Le principal port de l’île.'],
  ['sainte-marie', 'Sainte-Marie', 'C', -20.8975, 55.5497, 4, 'Commune du Nord, où se trouve l’aéroport Roland-Garros.'],
  ['sainte-suzanne', 'Sainte-Suzanne', 'C', -20.9092, 55.6078, 4, 'Commune du Nord-Est, avec son phare de Bel-Air.'],
  ['bras-panon', 'Bras-Panon', 'C', -20.9986, 55.6844, 3.5, 'Commune de l’Est, tournée vers la vanille et la canne.'],
  ['salazie', 'Salazie', 'C', -21.0275, 55.5378, 5, 'Le cirque le plus vert de l’île, riche en cascades dont le Voile de la Mariée.'],
  ['la-plaine-des-palmistes', 'La Plaine-des-Palmistes', 'C', -21.1333, 55.6333, 4, 'Haut plateau humide, porte d’entrée du volcan côté est.'],
  ['sainte-rose', 'Sainte-Rose', 'C', -21.1275, 55.7944, 6, 'Sur la côte est : en 1977, la coulée de lave s’est arrêtée devant l’église.'],
  ['saint-philippe', 'Saint-Philippe', 'C', -21.3586, 55.7678, 7, 'Commune du Sud sauvage, au pied du volcan.'],
  ['saint-joseph', 'Saint-Joseph', 'C', -21.3786, 55.6189, 6, 'Commune du Sud, de l’océan jusqu’aux Hauts.'],
  ['petite-ile', 'Petite-Île', 'C', -21.3547, 55.5683, 3.5, 'Commune du Sud, connue pour son vignoble.'],
  ['entre-deux', 'Entre-Deux', 'C', -21.2436, 55.4719, 3.5, 'Son nom vient de sa place entre deux rivières : le Bras de Cilaos et le Bras de la Plaine.'],
  ['l-etang-sale', 'L’Étang-Salé', 'C', -21.2667, 55.3333, 3.5, 'Célèbre pour sa plage de sable noir d’origine volcanique.'],
  ['les-avirons', 'Les Avirons', 'C', -21.2417, 55.3342, 3.5, 'Petite commune de l’Ouest, voisine de l’Étang-Salé.'],
  ['cilaos', 'Cilaos', 'C', -21.1333, 55.4708, 4.5, 'Cirque et station thermale, connue pour ses lentilles, sa broderie et son vin.'],
  ['saint-leu', 'Saint-Leu', 'C', -21.1708, 55.2889, 5, 'Commune de l’Ouest, célèbre pour son spot de surf.'],
  ['trois-bassins', 'Trois-Bassins', 'C', -21.1056, 55.3039, 4, 'Commune de l’Ouest, entre Saint-Paul et Saint-Leu.'],
  ['la-possession', 'La Possession', 'C', -20.9267, 55.3361, 5, 'Commune du Nord-Ouest, que la route du Littoral relie à Saint-Denis.'],

  // ---- Cirques, sommets et plaines ----
  ['piton-des-neiges', 'Piton des Neiges', 'S', -21.0986, 55.4796, 3, 'Volcan éteint : le point culminant de La Réunion (3 071 m), au cœur des trois cirques.'],
  ['gros-morne', 'Gros Morne', 'S', -21.0864, 55.4665, 2.5, 'Sommet voisin du Piton des Neiges (3 019 m).'],
  ['grand-benare', 'Grand Bénare', 'S', -21.1159, 55.4219, 3, 'Sommet de 2 896 m, entre Mafate et Cilaos.'],
  ['piton-de-la-fournaise', 'Piton de la Fournaise', 'S', -21.2439, 55.7062, 3.5, 'L’un des volcans les plus actifs du monde (2 632 m). Son cratère Dolomieu s’ouvre dans l’Enclos Fouqué.'],
  ['roche-ecrite', 'Roche Écrite', 'S', -21.014, 55.4604, 3, 'Sommet de 2 277 m, au-dessus de Saint-Denis.'],
  ['cimendef', 'Cimendef', 'S', -21.0646, 55.4418, 2.5, 'Sommet de 2 226 m, au bord de Mafate.'],
  ['piton-maido', 'Piton Maïdo', 'S', -21.0714, 55.3875, 3, 'Célèbre belvédère sur le cirque de Mafate (2 205 m).'],
  ['mafate', 'Cirque de Mafate', 'Z', -21.07, 55.425, 5, 'Cirque sans route : on y accède à pied ou en hélicoptère.'],
  ['plaine-des-sables', 'Plaine des Sables', 'Z', -21.21, 55.65, 4, 'Paysage presque lunaire entre le Piton des Neiges et le volcan.'],
  ['plaine-des-cafres', 'Plaine des Cafres', 'Z', -21.2, 55.58, 4, 'Grand plateau d’élevage, sur la route du volcan.'],
  ['enclos-fouque', 'Enclos Fouqué', 'Z', -21.26, 55.74, 4.5, 'La grande caldeira dans laquelle se dresse le Piton de la Fournaise.'],
  ['grand-brule', 'Grand Brûlé', 'Z', -21.2756, 55.77, 3.5, 'Là où les coulées de lave rejoignent l’océan.'],
  ['pas-de-bellecombe', 'Pas de Bellecombe', 'L', -21.2333, 55.7167, 2.5, 'Belvédère sur l’Enclos Fouqué, départ du sentier vers le cratère Dolomieu.'],
  ['cratere-dolomieu', 'Cratère Dolomieu', 'L', -21.2444, 55.7083, 2, 'Le cratère sommital du Piton de la Fournaise.'],

  // ---- Villages, îlets et aéroports ----
  ['hell-bourg', 'Hell-Bourg', 'V', -21.0639, 55.5208, 2.5, 'Village créole du cirque de Salazie, classé parmi les plus beaux villages de France.'],
  ['la-nouvelle', 'La Nouvelle', 'V', -21.0653, 55.4244, 2.5, 'Îlet de Mafate.'],
  ['marla', 'Marla', 'V', -21.103, 55.4344, 2.5, 'Îlet de Mafate, parmi les plus hauts du cirque.'],
  ['roche-plate', 'Roche Plate', 'V', -21.063, 55.398, 2.5, 'Îlet de Mafate, à l’aplomb du belvédère du Maïdo.'],
  ['aurere', 'Aurère', 'V', -21.03, 55.429, 2.5, 'Îlet de Mafate, l’un des plus anciens du cirque.'],
  ['grand-place', 'Grand Place', 'V', -21.043, 55.423, 2.5, 'Îlet de Mafate.'],
  ['ilet-a-bourse', 'Îlet à Bourse', 'V', -21.05, 55.413, 2.5, 'Îlet de Mafate.'],
  ['ilet-a-malheur', 'Îlet à Malheur', 'V', -21.024, 55.419, 2.5, 'Îlet de Mafate.'],
  ['bourg-murat', 'Bourg-Murat', 'V', -21.2064, 55.5714, 2.5, 'Village de la Plaine des Cafres, à l’entrée de la route du volcan.'],
  ['langevin', 'Langevin', 'V', -21.3733, 55.6439, 2.5, 'Village du Sud, près de la rivière du même nom.'],
  ['aeroport-roland-garros', 'Aéroport Roland-Garros', 'L', -20.8871, 55.5103, 2.5, 'Principal aéroport de l’île, à Sainte-Marie.'],
  ['aeroport-pierrefonds', 'Aéroport de Pierrefonds', 'L', -21.3217, 55.4256, 2.5, 'Aéroport du Sud, à Saint-Pierre.'],

  // ---- Bords de mer et stations ----
  ['saint-gilles-les-bains', 'Saint-Gilles-les-Bains', 'M', -21.0561, 55.2253, 1.6, 'Grande station balnéaire de la côte ouest, au bord du lagon.'],
  ['l-hermitage-les-bains', 'L’Hermitage-les-Bains', 'M', -21.0781, 55.2253, 1.6, 'Station balnéaire au bord du lagon de l’Ouest.'],
  ['boucan-canot', 'Boucan Canot', 'M', -21.0372, 55.2222, 1.6, 'Plage et quartier au nord de Saint-Gilles.'],
  ['la-saline-les-bains', 'La Saline-les-Bains', 'M', -21.0931, 55.2381, 1.6, 'Station de la côte ouest, face au récif.'],
  ['etang-sale-les-bains', 'Étang-Salé-les-Bains', 'M', -21.2744, 55.3394, 1.6, 'Station au bord de la plage de sable noir.'],
  ['terre-sainte', 'Terre-Sainte', 'M', -21.3367, 55.4642, 1.6, 'Quartier du front de mer de Saint-Pierre.'],
  ['manapany', 'Manapany-les-Bains', 'M', -21.3736, 55.5969, 1.8, 'Petit village de pêcheurs de la côte sud, avec sa piscine naturelle.'],
  ['grande-anse', 'Grande Anse', 'M', -21.3705, 55.5628, 1.8, 'Plage de galets et de sable du Sud, à Petite-Île.'],
  ['vincendo', 'Vincendo', 'M', -21.379, 55.6644, 1.8, 'Village du Sud sauvage, à l’est de Saint-Joseph.'],
  ['cap-mechant', 'Cap Méchant', 'M', -21.3762, 55.711, 2.2, 'Falaises noires battues par les vagues, dans le Sud sauvage.'],
  ['anse-des-cascades', 'Anse des Cascades', 'M', -21.171, 55.813, 2.2, 'Petite anse bordée de cascades, sur la côte est.'],
  ['cap-la-houssaye', 'Cap La Houssaye', 'M', -20.963, 55.281, 2.2, 'Savane et côte rocheuse du Nord-Ouest.'],

  // ---- Lieux-dits et quartiers ----
  ['kelonia', 'Kélonia', 'L', -21.1917, 55.2825, 2.2, 'L’observatoire des tortues marines, à Saint-Leu.'],
  ['grande-chaloupe', 'La Grande Chaloupe', 'L', -20.9205, 55.3935, 2.6, 'Ancien lazaret (lieu de quarantaine), devenu site de mémoire.'],
  ['les-makes', 'Les Makes', 'Q', -21.1986, 55.4128, 2.6, 'Quartier des Hauts de Saint-Louis, connu pour son observatoire.'],
  ['ravine-des-cabris', 'Ravine-des-Cabris', 'Q', -21.3017, 55.4714, 2, 'Quartier des hauteurs de Saint-Pierre.'],
  ['sainte-clotilde', 'Sainte-Clotilde', 'Q', -20.899, 55.493, 2, 'Quartier de l’est de Saint-Denis, vers l’aéroport.'],
  ['bellepierre', 'Bellepierre', 'Q', -20.906, 55.458, 2, 'Quartier des hauteurs de Saint-Denis, avec son grand hôpital.'],
  ['barachois', 'Le Barachois', 'Q', -20.8768, 55.444, 1.6, 'La promenade de front de mer de Saint-Denis.'],
  ['voile-de-la-mariee', 'Voile de la Mariée', 'L', -21.0333, 55.5333, 2.4, 'Cascade célèbre du cirque de Salazie.'],
  ['col-des-boeufs', 'Col des Bœufs', 'L', -21.0889, 55.5667, 2.6, 'Passage entre les cirques de Salazie et de la Plaine-des-Palmistes.'],
  ['grand-etang', 'Grand Étang', 'L', -21.0667, 55.6717, 2.4, 'Le plus grand lac naturel de l’île, dans les Hauts de l’Est.'],
];

export const LIEUX = {};
for (const [id, nom, type, lat, lon, r, fiche] of BRUT) {
  const { x, z } = ll2xz(lat, lon);
  LIEUX[id] = { id, nom, type, lat, lon, r, fiche: fiche || '', x, z };
}

// Les chapitres : l'ordre fait la progression. Les niveaux s'en déduisent.
export const CHAPITRES = [
  { id: 'villes', nom: 'Les grandes villes', niveaux: 3, echelle: 1.0,
    lieux: ['saint-denis', 'saint-pierre', 'saint-paul', 'saint-benoit', 'le-tampon', 'saint-andre', 'saint-louis', 'le-port'] },
  { id: 'communes', nom: 'Les 24 communes', niveaux: 4, echelle: 1.0,
    lieux: ['sainte-marie', 'sainte-suzanne', 'bras-panon', 'salazie', 'la-plaine-des-palmistes', 'sainte-rose', 'saint-philippe', 'saint-joseph', 'petite-ile', 'entre-deux', 'l-etang-sale', 'les-avirons', 'cilaos', 'saint-leu', 'trois-bassins', 'la-possession'] },
  { id: 'cirques', nom: 'Cirques, sommets et plaines', niveaux: 3, echelle: 0.95,
    lieux: ['piton-des-neiges', 'piton-de-la-fournaise', 'mafate', 'plaine-des-sables', 'plaine-des-cafres', 'enclos-fouque', 'grand-brule', 'roche-ecrite', 'piton-maido', 'grand-benare', 'gros-morne', 'cimendef', 'pas-de-bellecombe', 'cratere-dolomieu'] },
  { id: 'villages', nom: 'Villages et îlets', niveaux: 3, echelle: 0.9,
    lieux: ['hell-bourg', 'la-nouvelle', 'marla', 'roche-plate', 'aurere', 'grand-place', 'ilet-a-bourse', 'ilet-a-malheur', 'bourg-murat', 'langevin', 'aeroport-roland-garros', 'aeroport-pierrefonds'] },
  { id: 'littoral', nom: 'Bords de mer et stations', niveaux: 3, echelle: 0.9,
    lieux: ['saint-gilles-les-bains', 'l-hermitage-les-bains', 'boucan-canot', 'la-saline-les-bains', 'etang-sale-les-bains', 'terre-sainte', 'manapany', 'grande-anse', 'vincendo', 'cap-mechant', 'anse-des-cascades', 'cap-la-houssaye'] },
  { id: 'quartiers', nom: 'Lieux-dits et quartiers', niveaux: 2, echelle: 0.85,
    lieux: ['kelonia', 'grande-chaloupe', 'les-makes', 'ravine-des-cabris', 'sainte-clotilde', 'bellepierre', 'barachois', 'voile-de-la-mariee', 'col-des-boeufs', 'grand-etang'] },
];

// Générateur pseudo-aléatoire reproductible (même niveau = mêmes lieux pour tout le monde)
export function graine(n) {
  let a = (n >>> 0) + 0x6D2B79F5;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function melangerGraine(tab, rnd) { const t = tab.slice(); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }

// La liste de tous les niveaux de l'histoire : { n, chapitre, rang, lieux[], echelle, taille }
export const NIVEAUX = [];
(function construire() {
  const connus = []; // lieux déjà présentés
  let n = 0;
  CHAPITRES.forEach((ch, ci) => {
    const parNiveau = Math.ceil(ch.lieux.length / ch.niveaux);
    for (let k = 0; k < ch.niveaux; k++) {
      n++;
      const rnd = graine(n * 7919 + 13);
      const nouveaux = ch.lieux.slice(k * parNiveau, (k + 1) * parNiveau);
      const dejaVus = connus.slice(), aReviser = melangerGraine(dejaVus, rnd);
      let taille = Math.max(5, Math.min(8, nouveaux.length + (ci > 0 ? 2 : 0)));
      if (ci === 0) taille = 5 + k;                            // 5, 6, 7 grandes villes
      const liste = nouveaux.slice();
      // on complète avec des lieux déjà présentés (révision), d'abord ceux du chapitre
      for (const id of aReviser) { if (liste.length >= taille) break; if (!liste.includes(id)) liste.push(id); }
      nouveaux.forEach(id => { if (!connus.includes(id)) connus.push(id); });
      NIVEAUX.push({ n, chapitre: ch.id, chapitreNom: ch.nom, rang: k + 1, nbDuChapitre: ch.niveaux,
        lieux: melangerGraine(liste, rnd), echelle: Math.max(0.55, ch.echelle - k * 0.03) });
    }
  });
})();
export const TOUS_LES_IDS = Object.keys(LIEUX);

// ---- 11 saisons de 12 niveaux : 18 niveaux d'histoire + 132 = 150 niveaux ----
// Chaque saison a son thème (une région, un type de lieu, puis les experts). Les lieux de la saison tournent d'un niveau à l'autre
// pour que tous passent plusieurs fois, la zone de réussite se resserre peu à peu et la liste s'allonge.
const regionDe = l => {
  const dy = (l.lat - (-21.115)) * 111, dx = (l.lon - 55.536) * 104;
  if (Math.hypot(dx, dy) < 9) return 'hauts';
  const a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
  return a >= 45 && a < 135 ? 'nord' : a >= 135 && a < 225 ? 'ouest' : a >= 225 && a < 315 ? 'sud' : 'est';
};
const parRegion = r => TOUS_LES_IDS.filter(id => regionDe(LIEUX[id]) === r);
const parTypes = ts => TOUS_LES_IDS.filter(id => ts.includes(LIEUX[id].type));
export const SAISONS = [
  { id: 'nord', nom: 'Saison 1 · Le Nord', pool: () => parRegion('nord') },
  { id: 'est', nom: 'Saison 2 · L’Est', pool: () => parRegion('est') },
  { id: 'sud', nom: 'Saison 3 · Le Sud', pool: () => parRegion('sud') },
  { id: 'ouest', nom: 'Saison 4 · L’Ouest', pool: () => parRegion('ouest') },
  { id: 'hauts', nom: 'Saison 5 · Les Hauts', pool: () => parRegion('hauts') },
  { id: 'communes', nom: 'Saison 6 · Les communes', pool: () => parTypes(['C']) },
  { id: 'sommets', nom: 'Saison 7 · Sommets et cirques', pool: () => parTypes(['S', 'Z']) },
  { id: 'villages', nom: 'Saison 8 · Villages, sites et quartiers', pool: () => parTypes(['V', 'L', 'Q']) },
  { id: 'mer', nom: 'Saison 9 · Le bord de mer', pool: () => parTypes(['M']) },
  { id: 'experts', nom: 'Saison 10 · Les experts', pool: () => TOUS_LES_IDS.slice() },
  { id: 'maitre', nom: 'Saison 11 · Maître cartographe', pool: () => TOUS_LES_IDS.slice() },
];
(function construireSaisons() {
  const PAR = 12, total = SAISONS.length * PAR, debut = NIVEAUX.length;
  const centre = ll2xz(-21.115, 55.536);
  SAISONS.forEach((sa, ci) => {
    let pool = sa.pool();
    // une saison trop petite est complétée par les lieux les plus proches de son centre
    if (pool.length < 10) {
      const cx = pool.reduce((a, id) => a + LIEUX[id].x, 0) / (pool.length || 1) || centre.x, cz = pool.reduce((a, id) => a + LIEUX[id].z, 0) / (pool.length || 1) || centre.z;
      const autres = TOUS_LES_IDS.filter(id => !pool.includes(id)).sort((p, q) => Math.hypot(LIEUX[p].x - cx, LIEUX[p].z - cz) - Math.hypot(LIEUX[q].x - cx, LIEUX[q].z - cz));
      pool = pool.concat(autres.slice(0, 10 - pool.length));
    }
    const ordre = melangerGraine(pool, graine(ci * 331 + 17));
    for (let k = 0; k < PAR; k++) {
      const n = NIVEAUX.length + 1, t = (n - debut - 1) / (total - 1);
      const taille = Math.min(ordre.length, 12, 6 + Math.floor(ci * 0.3) + Math.floor(k / 4));
      const lieux = []; for (let i = 0; i < taille; i++) lieux.push(ordre[(k * taille + i) % ordre.length]);
      NIVEAUX.push({ n, chapitre: sa.id, chapitreNom: sa.nom, rang: k + 1, nbDuChapitre: PAR,
        lieux: melangerGraine([...new Set(lieux)], graine(n * 7919 + 13)), echelle: Math.max(0.5, 0.88 - 0.38 * t) });
    }
  });
})();

/** Niveau « Tour de l'île » (sans fin) : n = 1, 2, 3… */
export function niveauInfini(n) {
  const rnd = graine(n * 104729 + 7);
  return { n: 'inf' + n, chapitre: 'tour', chapitreNom: 'Tour de l’île', rang: n, nbDuChapitre: 0,
    lieux: melangerGraine(TOUS_LES_IDS, rnd).slice(0, Math.min(14, 9 + Math.floor((n - 1) / 3))), echelle: Math.max(0.5, 0.9 * Math.pow(0.97, n - 1)) };
}
/** Défi du jour : mêmes lieux pour tout le monde ce jour-là, avec des types variés.
 *  « faibles » : les ids que le joueur rate le plus (jusqu'à 2 y sont ajoutés, sur cet appareil seulement). */
export function niveauDuJour(jour, faibles = []) {
  let h = 0; for (const c of jour) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = graine(h);
  const parType = {};
  for (const id of melangerGraine(TOUS_LES_IDS, rnd)) (parType[LIEUX[id].type] = parType[LIEUX[id].type] || []).push(id);
  const choisis = [];
  for (const t of ['C', 'C', 'S', 'Z', 'V', 'M', 'L', 'Q']) { const id = (parType[t] || []).shift(); if (id) choisis.push(id); }
  for (const id of faibles.slice(0, 2)) { if (!choisis.includes(id) && LIEUX[id]) { choisis.pop(); choisis.unshift(id); } }
  return { n: 'jour', chapitre: 'jour', chapitreNom: 'Défi du jour', rang: 1, nbDuChapitre: 1,
    lieux: melangerGraine(choisis, rnd), echelle: 0.85 };
}
/** Révision : les lieux les plus difficiles pour ce joueur. */
export function niveauRevision(ids) {
  return { n: 'revision', chapitre: 'revision', chapitreNom: 'Mes points faibles', rang: 1, nbDuChapitre: 1,
    lieux: ids.slice(0, 8), echelle: 1.0 };
}

/** « Au nord-est de l'île », « dans les cirques »… : un indice en mots, déduit de la position. */
export function regionTexte(l) {
  const dy = (l.lat - (-21.115)) * 111, dx = (l.lon - 55.536) * 104;
  if (Math.hypot(dx, dy) < 9) return 'au centre de l’île, dans les cirques';
  const a = Math.atan2(dy, dx) * 180 / Math.PI;           // 0 = est, 90 = nord
  const noms = ['à l’est', 'au nord-est', 'au nord', 'au nord-ouest', 'à l’ouest', 'au sud-ouest', 'au sud', 'au sud-est'];
  return noms[Math.round(((a + 360) % 360) / 45) % 8] + ' de l’île';
}
