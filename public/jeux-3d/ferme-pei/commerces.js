// Fèrm Péi : le centre-bourg (boulangerie péi, mairie, pompiers, police) et leurs besoins.
// Le joueur possède tous les produits : les villageois viennent « acheter » et c'est lui qui vend (carnet des commandes).
// Les services (mairie, pompiers, police, boulangerie) ont aussi leurs besoins : sans matériel ils cessent de fonctionner.
// Faits culinaires sourcés : france.fr, reunion.fr, Wikipédia « Cuisine de La Réunion » (gâteau patate, gâteau ti'son, bonbon piment, samoussa, bouchon, macatia). Noms créoles à valider.
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const ombre = (c, w) => { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 4, w, 12, 0, 0, 7); c.fill(); };
const poly = (c, pts, f, s = '#5a3a1c', lw = 1.6) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = s; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); };
const boite = (c, x, y, w, h, f, s = '#5a3a1c', lw = 1.6) => { rr(c, x, y, w, h, 2); c.fillStyle = f; c.fill(); c.strokeStyle = s; c.lineWidth = lw; c.stroke(); };
const texte = (c, t, x, y, px = 12, col = '#fff') => { c.fillStyle = col; c.font = `800 ${px}px "Baloo 2", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
const fen = (c, x, y, w, h, volet) => { boite(c, x - w / 2 - 6, y - h / 2, 6, h, volet); boite(c, x + w / 2, y - h / 2, 6, h, volet); boite(c, x - w / 2, y - h / 2, w, h, '#bfe4ea'); c.strokeStyle = '#5a3a1c'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x, y + h / 2); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); };
const lambr = (c, x0, x1, y, col) => { c.fillStyle = col; c.strokeStyle = 'rgba(90,60,30,.55)'; c.lineWidth = 0.9; const n = Math.round((x1 - x0) / 11), st = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + i * st; c.beginPath(); c.moveTo(x, y); c.lineTo(x + st, y); c.lineTo(x + st / 2, y + 11); c.closePath(); c.fill(); c.stroke(); } };

// ------------------------------------------------------------------ emplacements (le quartier est, sur la route qui prolonge celle de la ferme)
export const COMM = {
  boulangerie: { x: 2200, y: 925, w: 150, nom: 'Boulangerie péi', ic: '🥖', foyer: 'boulangerie' },
  mairie:      { x: 2400, y: 925, w: 190, nom: 'Mairie',          ic: '🏛️', foyer: 'mairie' },
  pompiers:    { x: 2590, y: 925, w: 150, nom: 'Pompiers',        ic: '🚒', foyer: 'pompiers' },
  police:      { x: 2745, y: 925, w: 130, nom: 'Police',          ic: '🚓', foyer: 'police' },
};
export const EMPRISES_COMM = Object.values(COMM).map(b => [b.x - b.w / 2 - 75, b.y - 200, b.x + b.w / 2 + 75, b.y + 70]);

// horaires : la boulangerie ouvre tôt (sauf le lundi après-midi), la mairie en semaine, pompiers et police en continu
const jsem = s => s.jour % 7;      // 0 = dimanche (même convention que vie.js)
export const OUVERT = {
  boulangerie: s => s.h >= 5.5 && s.h < 18 && !(jsem(s) === 1 && s.h >= 12),
  mairie: s => ![0, 6].includes(jsem(s)) && s.h >= 8 && s.h < 16.5,
  pompiers: () => true,
  police: () => true,
};

// ------------------------------------------------------------------ la boulangerie péi : produits vendus par le joueur
// [identifiant objet, quantité habituelle]. Spécialités : gâteau patate, gâteau ti'son (maïs), gâteau manioc, bonbon piment, samoussa, bouchon, macatia...
export const PRODUITS_BOULANGERIE = ['baguette', 'pain-au-lait', 'pain-coco', 'pain-mais', 'gateau-patate', 'gateau-ti-son', 'gateau-manioc', 'gateau-banane', 'bonbon-piment', 'samoussa', 'bouchon', 'macatia', 'pate-creole', 'bonbon-coco', 'rocher-coco', 'beignet-de-banane', 'nems', 'tarte-aux-fruits', 'brioche', 'croissant'];
// à la mairie : démarches (le villageois achète les fournitures, le joueur les vend)
export const PRODUITS_MAIRIE = ['timbres-fiscaux', 'ramette-de-papier', 'stylos', 'classeurs', 'cachet-de-cire'];
// au marché forain : fruits et légumes de saison
export const PRODUITS_MARCHE = ['chouchou', 'patate-douce', 'manioc', 'bredes-mafane', 'giraumon', 'tomate', 'oignon', 'banane', 'mangue', 'letchi', 'ananas', 'goyavier', 'papaye', 'fruit-de-la-passion', 'citron', 'gingembre', 'piment'];

// ------------------------------------------------------------------ les besoins des services : équipement (s'use) et consommables (se vident)
// ess = indispensable pour fonctionner ; conso = probabilité de consommer 1 par jour ; usure = équipements
export const SERVICES = {
  boulangerie: { ess: ['farine-de-ble', 'sucre-roux', 'oeufs', 'huile-de-tournesol', 'bois-de-chauffe'], conso: { 'farine-de-ble': 0.9, 'sucre-roux': 0.6, 'oeufs': 0.7, 'huile-de-tournesol': 0.5, 'bois-de-chauffe': 0.9, 'levure': 0.5, 'sel': 0.3, 'vanille-en-poudre': 0.2, 'noix-de-coco': 0.3 }, equip: ['four-a-bois', 'petrin', 'pelle-a-pain', 'plaque-de-cuisson', 'balance'], texte: 'Pour faire le pain et les gâteaux péi' },
  mairie: { ess: ['ramette-de-papier', 'encre', 'tampon-officiel', 'registre-d-etat-civil'], conso: { 'ramette-de-papier': 0.7, 'encre': 0.5, 'stylos': 0.4, 'timbres-fiscaux': 0.3 }, equip: ['tampon-officiel', 'registre-d-etat-civil', 'drapeau-tricolore', 'drapeau-de-la-reunion', 'echarpe-tricolore'], texte: 'Pour la mairie et l’état civil' },
  pompiers: { ess: ['lance-a-incendie', 'tuyau-d-incendie', 'casque-de-pompier', 'extincteur', 'pompe-a-eau'], conso: { 'extincteur': 0.2, 'trousse-de-secours': 0.2, 'bidon-d-eau-de-reserve': 0.15 }, equip: ['lance-a-incendie', 'tuyau-d-incendie', 'casque-de-pompier', 'extincteur', 'pompe-a-eau', 'echelle', 'hache-de-pompier', 'couverture-anti-feu', 'bottes-de-pompier', 'brancard'], texte: 'Pour éteindre les incendies et secourir' },
  police: { ess: ['radio', 'carnet-de-proces-verbaux', 'uniforme', 'essence-pour-la-voiture'], conso: { 'essence-pour-la-voiture': 0.6, 'pile-de-radio': 0.3, 'carnet-de-proces-verbaux': 0.2 }, equip: ['radio', 'uniforme', 'sifflet', 'lampe-torche-police', 'jumelles', 'gilet-jaune'], texte: 'Pour la sécurité du village (voleurs, chiens errants)' },
};
export const nomService = id => { const b = COMM[id]; return b ? b.ic + ' ' + b.nom : id; };

// ------------------------------------------------------------------ dessins (origine = centre du bas du bâtiment)
export function dessinerBoulangerie(c, t, ouvert, chaud) {
  ombre(c, 92);
  boite(c, -72, -8, 144, 8, '#a89c8c');
  boite(c, -70, -78, 140, 72, '#f2d890'); for (let y = -70; y < -10; y += 7) { c.strokeStyle = 'rgba(120,80,30,.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-69, y); c.lineTo(69, y); c.stroke(); }
  poly(c, [[-86, -74], [-62, -108], [62, -108], [86, -74]], '#c04a2a'); for (let x = -76; x < 76; x += 9) { c.strokeStyle = 'rgba(255,255,255,.26)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -76); c.lineTo(x + 3, -106); c.stroke(); }
  lambr(c, -82, 82, -74, '#fff6e2');
  boite(c, -64, -102, 128, 20, '#7a3a1a'); texte(c, 'BOULANGERIE PÉI', 0, -92, 12.5, '#ffe9b0');
  // vitrine avec pains et gâteaux, auvent rayé
  boite(c, -54, -60, 70, 42, ouvert ? '#3a2410' : '#7a5a30');
  if (ouvert) for (let k = 0; k < 5; k++) { c.fillStyle = ['#e8a850', '#c87a30', '#f0d890', '#a85a28', '#e8c068'][k]; c.beginPath(); c.ellipse(-46 + k * 13, -34, 7, 4.5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(-46 + k * 13, -46, 6, 4, 0, 0, 7); c.fill(); }
  for (let k = 0; k < 7; k++) { c.fillStyle = k % 2 ? '#fff' : '#d8402a'; c.fillRect(-58 + k * 10, -66, 10, 10); }
  fen(c, 50, -42, 14, 20, '#3a8a5a'); boite(c, 20, -56, 18, 48, '#8a4a22'); c.fillStyle = '#f2d060'; c.beginPath(); c.arc(34, -30, 1.8, 0, 7); c.fill();
  // cheminée du four à bois
  boite(c, 44, -138, 16, 34, '#9a8a7a');
  if (ouvert || chaud) for (let i = 0; i < 3; i++) { const p = (t * 0.45 + i / 3) % 1; c.fillStyle = `rgba(235,235,235,${0.5 - p * 0.45})`; c.beginPath(); c.ellipse(52 + Math.sin(p * 5 + i) * 6, -142 - p * 42, 6 + p * 9, 5 + p * 7, 0, 0, 7); c.fill(); }
  c.fillStyle = ouvert ? '#7aea8a' : '#ea8a7a'; c.font = '800 9px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(ouvert ? 'OUVERT' : 'FERMÉ', -62, -12);
}
export function dessinerMairie(c, t, ouvert, ok) {
  ombre(c, 112);
  boite(c, -96, -8, 192, 8, '#a89c8c');
  boite(c, -90, -94, 180, 86, '#f4ecd8'); for (let y = -88; y < -10; y += 8) { c.strokeStyle = 'rgba(140,110,70,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-89, y); c.lineTo(89, y); c.stroke(); }
  poly(c, [[-104, -90], [-72, -128], [72, -128], [104, -90]], '#3f6e98'); for (let x = -92; x < 92; x += 10) { c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -92); c.lineTo(x + 3, -126); c.stroke(); }
  poly(c, [[-26, -128], [0, -156], [26, -128]], '#f4ecd8'); texte(c, '🏛️', 0, -134, 13);
  lambr(c, -100, 100, -90, '#ffffff');
  // varangue à colonnes, porte centrale, fenêtres
  for (const x of [-34, -12, 12, 34]) boite(c, x - 3, -70, 6, 62, '#fff');
  boite(c, -16, -62, 32, 54, '#6a3a1a'); c.fillStyle = '#f2d060'; c.beginPath(); c.arc(9, -34, 2, 0, 7); c.fill();
  fen(c, -64, -52, 18, 26, '#2f6a8a'); fen(c, 64, -52, 18, 26, '#2f6a8a');
  boite(c, -62, -112, 124, 18, '#2a4a6a'); texte(c, 'MAIRIE', 0, -103, 13, '#fff');
  // trois drapeaux (France, La Réunion en couleurs locales, commune)
  for (const [x, cols] of [[-76, ['#2a4aa8', '#fff', '#d82a2a']], [76, ['#d82a2a', '#fff', '#2a4aa8']]]) { c.strokeStyle = '#5a3a1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -128); c.lineTo(x, -176); c.stroke(); const w = Math.sin(t * 3 + x) * 3; cols.forEach((col, k) => { c.fillStyle = col; c.fillRect(x + (x < 0 ? 0 : -28) + k * 9.3, -176 + w * (k % 2 ? 1 : -1) * 0.2, 9.3, 18); }); }
  c.fillStyle = ouvert && ok ? '#7aea8a' : '#ea8a7a'; c.font = '800 9px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(!ok ? 'MANQUE DE MATÉRIEL' : ouvert ? 'OUVERT' : 'FERMÉ', -84, -12);
}
export function dessinerPompiers(c, t, ok, alerte) {
  ombre(c, 92);
  boite(c, -72, -8, 144, 8, '#9a9a9a');
  boite(c, -70, -84, 140, 76, '#d8402a'); boite(c, -70, -84, 140, 12, '#fff');
  poly(c, [[-80, -84], [-70, -102], [70, -102], [80, -84]], '#7a2a1a');
  texte(c, 'POMPIERS', 0, -78, 11, '#c8302a');
  // grande porte de remise (ouverte si alerte) + camion rouge
  boite(c, -48, -66, 96, 58, alerte ? '#2a2420' : '#e8e8e8'); if (!alerte) for (let y = -62; y < -10; y += 7) { c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-47, y); c.lineTo(47, y); c.stroke(); }
  if (ok) { boite(c, -40, -46, 80, 30, '#e03a2a'); boite(c, -40, -52, 28, 14, '#bfe4ea'); c.fillStyle = '#222'; for (const x of [-26, 24]) { c.beginPath(); c.arc(x, -14, 7, 0, 7); c.fill(); } c.strokeStyle = '#f0e0a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -50); c.lineTo(36, -52); c.stroke(); c.fillStyle = (alerte && Math.sin(t * 14) > 0) ? '#ff3a3a' : '#7a2a2a'; c.fillRect(-30, -56, 8, 4); }
  // tour de séchage des tuyaux
  boite(c, 56, -128, 14, 44, '#c8402a'); c.fillStyle = '#fff'; c.fillRect(56, -112, 14, 5);
  c.fillStyle = ok ? '#7aea8a' : '#ea8a7a'; c.font = '800 9px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(ok ? 'PRÊTS' : 'MANQUE DE MATÉRIEL', -62, -12);
}
export function dessinerPolice(c, t, ok, alerte) {
  ombre(c, 82);
  boite(c, -62, -8, 124, 8, '#9a9a9a');
  boite(c, -60, -78, 120, 70, '#e6edf2'); boite(c, -60, -78, 120, 14, '#2a4aa8');
  poly(c, [[-70, -78], [-56, -100], [56, -100], [70, -78]], '#2a3a6a');
  texte(c, 'POLICE', 0, -71, 11, '#fff');
  boite(c, -14, -60, 28, 52, '#4a3a2a'); fen(c, -38, -42, 16, 20, '#2a4aa8'); fen(c, 40, -42, 16, 20, '#2a4aa8');
  // voiture de patrouille
  if (ok) { boite(c, 64, -26, 54, 18, '#f2f2f2'); boite(c, 74, -38, 30, 14, '#bfe4ea'); c.fillStyle = '#2a4aa8'; c.fillRect(64, -20, 54, 5); c.fillStyle = '#222'; for (const x of [76, 106]) { c.beginPath(); c.arc(x, -7, 6, 0, 7); c.fill(); } c.fillStyle = (alerte && Math.sin(t * 12) > 0) ? '#3a6aff' : '#2a3a6a'; c.fillRect(84, -42, 10, 4); }
  c.fillStyle = ok ? '#7aea8a' : '#ea8a7a'; c.font = '800 9px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(ok ? 'EN SERVICE' : 'MANQUE DE MATÉRIEL', -54, -12);
}
