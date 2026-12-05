// Koup Koup Fruits péi : logique pure (aucun accès DOM), testable avec Node.
// Tout ce qui est ici est déterministe si on fournit un générateur aléatoire.

export const FRUIT_ORDER = [
  "letchi", "mangue", "agrume", "ananas", "goyave", "banane", "goyavier",
  "passion", "papaye", "pitaya", "longani", "carambole", "coco", "tamarin",
];

/** Générateur pseudo-aléatoire mulberry32 (graine entière). */
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Le segment [a,b] traverse-t-il le disque (c, r) ?
 * Distance point-segment : fonctionne même si les deux événements sont très espacés
 * (un échantillon unique ne suffirait pas) et si a == b (simple appui).
 */
export function segmentHitsCircle(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = 0;
  if (len2 > 1e-9) {
    t = ((cx - ax) * dx + (cy - ay) * dy) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
  }
  const px = ax + t * dx - cx, py = ay + t * dy - cy;
  return px * px + py * py <= r * r;
}

/** Conversion de coordonnées client -> canvas (CSS px), robuste au redimensionnement et au zoom. */
export function clientToCanvas(clientX, clientY, rect, cssW, cssH) {
  const sx = rect.width > 0 ? cssW / rect.width : 1;
  const sy = rect.height > 0 ? cssH / rect.height : 1;
  return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
}

/** Gravité et unité de longueur du monde, dérivées de la taille de l'écran. */
export function worldFor(W, H) {
  const unit = Math.min(W, H);
  return { W, H, unit, g: H * 1.45, base: unit * 0.22 };
}

/**
 * Paramètres de lancement : depuis le bas, arc varié, sans jamais sortir sur les côtés
 * ni passer derrière la zone d'interface (hudBottom) au sommet de la trajectoire.
 * apexFrac : hauteur du sommet en fraction de la zone jouable (0.5 lent .. 0.9 rapide).
 * curve : accélération horizontale (fraction de W par s²), 0 = parabole simple.
 */
export function launchParams(rng, w, { hudBottom, margin, r, apexFrac = 0.65, curve = 0, xFrom = 0, xTo = 1, xApex = null }) {
  const { W, H, g } = w;
  const play = H - hudBottom - r;
  for (let tries = 0; tries < 12; tries++) {
    const x0 = margin + r + (xFrom + (xTo - xFrom) * rng()) * (W - 2 * (margin + r));
    const apexH = play * Math.min(0.92, apexFrac * (0.85 + 0.3 * rng()));
    const y0 = H + r;
    const yApex = Math.max(hudBottom + r + 8, y0 - apexH - r);
    const vy = -Math.sqrt(2 * g * (y0 - yApex));
    const tA = -vy / g;
    const ax = (rng() < 0.5 ? -1 : 1) * curve * W;
    const xA = margin + r + (xApex != null ? xApex : rng()) * (W - 2 * (margin + r));
    const vx = (xA - x0 - 0.5 * ax * tA * tA) / tA;
    if (arcInside(x0, y0, vx, vy, ax, g, W, margin + r * 0.6, H)) return { x: x0, y: y0, vx, vy, ax, yApex };
  }
  // Repli sûr : tir presque vertical au centre.
  const y0 = H + r, yApex = Math.max(hudBottom + r + 8, y0 - play * 0.6);
  return { x: W / 2, y: y0, vx: 0, vy: -Math.sqrt(2 * g * (y0 - yApex)), ax: 0, yApex };
}

/** L'arc reste-t-il entre les marges latérales jusqu'à ce que le fruit retombe sous l'écran ? */
export function arcInside(x0, y0, vx, vy, ax, g, W, margin, H) {
  const tEnd = (-vy + Math.sqrt(vy * vy + 2 * g * (H - y0 + 1))) / g || 0;
  for (let i = 0; i <= 24; i++) {
    const t = (tEnd * i) / 24;
    const x = x0 + vx * t + 0.5 * ax * t * t;
    if (x < margin || x > W - margin) return false;
  }
  return true;
}

/** Définition d'une vague du mode Défi (1..8) : vitesse, courbes et combinaisons progressives. */
export const NB_VAGUES = 8;
export function waveConfig(n) {
  const k = Math.max(1, Math.min(NB_VAGUES, n));
  const nbTypes = Math.min(FRUIT_ORDER.length, 3 + k + (k > 4 ? 1 : 0));
  return {
    vague: k,
    fruits: FRUIT_ORDER.slice(0, nbTypes),
    total: 8 + 2 * k,
    groupeMax: 1 + Math.floor((k - 1) / 2),      // jusqu'à 4 fruits ensemble pour les combos
    intervalle: Math.max(0.7, 1.55 - 0.1 * k),   // s entre deux tirs
    apexFrac: Math.min(0.85, 0.55 + 0.035 * k),
    courbe: k >= 3 ? 0.05 * (k - 2) : 0,         // les arcs se courbent à partir de la vague 3
    cibleMin: 3 + Math.floor(k / 2),             // nombre garanti de fruits à reconnaître
  };
}

/** Prépare la liste des fruits d'une vague : la cible est garantie en quantité, le reste est varié. */
export function planWave(rng, cfg, cible) {
  const liste = [];
  for (let i = 0; i < cfg.cibleMin; i++) liste.push(cible);
  while (liste.length < cfg.total) liste.push(cfg.fruits[Math.floor(rng() * cfg.fruits.length)]);
  for (let i = liste.length - 1; i > 0; i--) {         // mélange de Fisher-Yates
    const j = Math.floor(rng() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

export function starsFor(cut, spawned) {
  if (spawned <= 0) return 3;
  const r = cut / spawned;
  return r >= 0.8 ? 3 : r >= 0.5 ? 2 : 1;      // jamais zéro : on n'échoue pas une vague
}

/** Gestion d'un geste continu : combos « en un geste », sans double comptage. */
export class Swipe {
  constructor(maxGapMs = 220) { this.maxGap = maxGapMs; this.reset(); }
  reset() { this.count = 0; this.last = -1e9; this.ids = new Set(); }
  /** Retourne true si la cible est nouvelle pour ce geste (une cible ne marque qu'une fois). */
  add(id, tMs) {
    if (this.ids.has(id)) return false;
    if (tMs - this.last > this.maxGap) { this.count = 0; this.ids.clear(); }
    this.ids.add(id); this.count++; this.last = tMs;
    return true;
  }
}

export function comboBonus(n) { return n >= 2 ? 5 * n * (n - 1) : 0; }
export function cutPoints(n, estCible) { return 10 + (estCible ? 20 : 0); }
