/* KwFX Procédural (RC4) : génération déterministe par graine du décor de la baie.
   Une même graine donne toujours la même baie (caps de basalte, falaise, îlot, arbres). Le défi du jour partage donc le même décor
   pour tous les joueurs du jour ; une partie libre tire une graine au hasard.
   Aucun apprentissage : générateur pseudo-aléatoire (mulberry32), déplacement de point médian pour les crêtes, dessin canvas 2D.
   Flore : uniquement des plantes réellement présentes à La Réunion (jamais d'hibiscus dans ce jeu). */

const TAU = Math.PI * 2;

export function creerRng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.entre = (x, y) => x + r() * (y - x);
  r.choix = t => t[Math.floor(r() * t.length)];
  r.pondere = t => { const s = t.reduce((q, p) => q + p[1], 0); let k = r() * s; for (const p of t) { k -= p[1]; if (k <= 0) return p[0]; } return t[0][0]; };
  return r;
}
export function graineTexte(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Crête par déplacement de point médian : n+1 hauteurs entre 0 et 1, bords ramenés vers le bas. */
export function crete(rng, n = 64, rugosite = 0.55, relief = 1) {
  const N = 1 << Math.ceil(Math.log2(n)), h = new Float32Array(N + 1); h[0] = rng.entre(0, 0.25); h[N] = rng.entre(0, 0.25);
  let amp = relief * 0.7;
  for (let pas = N; pas > 1; pas >>= 1) { for (let i = 0; i < N; i += pas) { const m = i + pas / 2; h[m] = (h[i] + h[i + pas]) / 2 + (rng() - 0.5) * 2 * amp; } amp *= rugosite; }
  let mn = 1e9, mx = -1e9; for (const v of h) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  const o = []; for (let i = 0; i <= N; i++) { const u = i / N, bord = Math.pow(Math.sin(Math.PI * u), 0.6); o.push(Math.max(0, ((h[i] - mn) / Math.max(1e-6, mx - mn))) * bord); }
  return o;
}
export const echantillon = (c, u) => { const f = Math.max(0, Math.min(1, u)) * (c.length - 1), i = Math.floor(f), j = Math.min(c.length - 1, i + 1); return c[i] + (c[j] - c[i]) * (f - i); };

export const ESPECES = ['cocotier', 'vacoa', 'filao', 'flamboyant', 'jacaranda', 'frangipanier'];
const POIDS = [['cocotier', 3], ['vacoa', 3], ['filao', 2], ['flamboyant', 2], ['jacaranda', 1], ['frangipanier', 1]];

/** Décrit toute la baie à partir d'une graine. Pure : aucun dessin, aucun effet de bord. */
export function genererBaie(seed, mois = new Date().getMonth()) {
  const rng = creerRng(seed ^ 0x9E3779B9), baie = { seed: seed >>> 0, caps: [], ilot: null, especes: [] };
  const typesCap = [['cap', 3], ['falaise', 2], ['plage', 2]];
  ['gauche', 'droite'].forEach(cote => {
    const type = rng.pondere(typesCap), falaise = type === 'falaise', plage = type === 'plage';
    const haut = falaise ? rng.entre(0.085, 0.13) : plage ? rng.entre(0.014, 0.024) : rng.entre(0.04, 0.085), larg = falaise ? rng.entre(0.13, 0.2) : plage ? rng.entre(0.16, 0.26) : rng.entre(0.2, 0.34);
    const c = { cote, type, larg, haut, crete: crete(rng, 64, falaise ? 0.45 : plage ? 0.5 : 0.6, falaise ? 0.5 : plage ? 0.4 : 1), arbres: [] };
    const nArb = plage ? Math.round(rng.entre(3, 5)) : falaise ? Math.round(rng.entre(2, 4)) : Math.round(rng.entre(3, 6));
    for (let i = 0; i < nArb; i++) {
      const u = (i + rng.entre(0.25, 0.75)) / nArb, esp = plage && rng() < 0.7 ? rng.choix(['cocotier', 'vacoa', 'filao']) : rng.pondere(POIDS);
      const fl = esp === 'flamboyant' ? (mois === 10 || mois === 11 || mois === 0 ? true : rng() < 0.15) : esp === 'jacaranda' ? rng() < 0.6 : esp === 'frangipanier' ? rng() < 0.7 : false;
      c.arbres.push({ u, esp, fleuri: fl, echelle: rng.entre(0.75, 1.15), graine: Math.floor(rng() * 1e9), ph: rng.entre(0, TAU), pr: rng.entre(0.8, 1.35) });
    }
    baie.caps.push(c);
  });
  if (rng() < 0.55) baie.ilot = { x: rng.entre(0.32, 0.68), larg: rng.entre(0.06, 0.12), haut: rng.entre(0.012, 0.03), crete: crete(rng, 32, 0.55, 0.8), arbre: rng() < 0.6 ? rng.choix(['cocotier', 'vacoa', 'filao']) : null, graine: Math.floor(rng() * 1e9) };
  baie.caps.forEach(c => c.arbres.forEach(a => { if (!baie.especes.includes(a.esp)) baie.especes.push(a.esp); }));
  if (baie.ilot && baie.ilot.arbre && !baie.especes.includes(baie.ilot.arbre)) baie.especes.push(baie.ilot.arbre);
  baie.signature = baie.caps.map(c => c.type[0] + c.arbres.length).join('') + (baie.ilot ? 'i' : '-') + '-' + (baie.especes.map(e => e[0]).join(''));
  return baie;
}

// ------------------------------------------------------------------ dessins
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Silhouette de basalte : crête, dégradé volcanique, bande de broussaille, liseré d'écume au pied. */
export function dessinerRoche(c, vegetal, seed) {
  const W = 512, H = 128, cv = toile(W, H), x = cv.getContext('2d'), rng = creerRng(seed), base = H - 6;
  const pts = []; for (let i = 0; i < c.length; i++) pts.push([i / (c.length - 1) * W, base - c[i] * (H - 22) - 4]);
  const trace = () => { x.beginPath(); x.moveTo(0, H); pts.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(W, H); x.closePath(); };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4d4a4d'); g.addColorStop(0.55, '#2f2d32'); g.addColorStop(1, '#1b1a1f');
  trace(); x.fillStyle = g; x.fill();
  // strates et éclats de lave refroidie
  x.save(); trace(); x.clip(); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${rng() < 0.5 ? '255,255,255' : '0,0,0'},${rng.entre(0.03, 0.08)})`; x.lineWidth = rng.entre(1, 3); const y = rng.entre(10, H), a = rng.entre(0, W); x.beginPath(); x.moveTo(a, y); x.lineTo(a + rng.entre(20, 90), y + rng.entre(-4, 4)); x.stroke(); } x.restore();
  if (vegetal) { // broussaille de bord de mer sur le dessus
    x.save(); trace(); x.clip(); const g2 = x.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, 'rgba(70,120,60,.95)'); g2.addColorStop(0.35, 'rgba(46,92,50,.7)'); g2.addColorStop(0.62, 'rgba(46,92,50,0)'); x.fillStyle = g2; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 140; i++) { const p = pts[Math.floor(rng() * pts.length)]; x.fillStyle = `rgba(${40 + rng() * 30 | 0},${96 + rng() * 40 | 0},${48 + rng() * 20 | 0},.85)`; x.beginPath(); x.arc(p[0] + rng.entre(-6, 6), p[1] + rng.entre(0, 9), rng.entre(3, 7), 0, TAU); x.fill(); } x.restore();
  }
  // écume au pied
  const e = x.createLinearGradient(0, H - 16, 0, H); e.addColorStop(0, 'rgba(255,255,255,0)'); e.addColorStop(0.6, 'rgba(255,255,255,.55)'); e.addColorStop(1, 'rgba(255,255,255,.1)'); x.fillStyle = e; x.fillRect(0, H - 16, W, 16);
  x.strokeStyle = 'rgba(10,8,12,.8)'; x.lineWidth = 2; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
  return cv;
}

const ombre = '#16110c';
function feuilleBouquet(x, cx, cy, n, long, ang0, spread, coul, rng) { x.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = ang0 + (i / Math.max(1, n - 1) - 0.5) * spread + rng.entre(-0.08, 0.08), l = long * rng.entre(0.8, 1.1); x.strokeStyle = coul; x.lineWidth = rng.entre(2.2, 3.6); x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * l * 0.55, cy + Math.sin(a) * l * 0.55 - l * 0.22, cx + Math.cos(a) * l, cy + Math.sin(a) * l + l * 0.18); x.stroke(); } }
function troncCourbe(x, x0, y0, x1, y1, lg0, lg1, coul) { x.strokeStyle = coul; x.lineCap = 'round'; const n = 14, cxm = (x0 + x1) / 2 + (x1 - x0) * 0.35, cym = (y0 + y1) / 2; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, q = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cxm + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cym + t * t * y1]; const a = q(t0), b = q(t1); x.lineWidth = lg0 + (lg1 - lg0) * t0; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); } return [x1, y1]; }
const taches = (x, cx, cy, rx, ry, n, coul, rng, tr = 0.9) => { for (let i = 0; i < n; i++) { const a = rng() * TAU, r = Math.sqrt(rng()); x.fillStyle = coul(rng); x.beginPath(); x.arc(cx + Math.cos(a) * r * rx, cy + Math.sin(a) * r * ry, rng.entre(3, 7), 0, TAU); x.fill(); } };

/** Un arbre de La Réunion, dessiné au canvas. Le pied est en bas au centre. 128 x 160. */
export function dessinerArbre(esp, fleuri, seed) {
  const W = 128, H = 160, cv = toile(W, H), x = cv.getContext('2d'), rng = creerRng(seed), pied = H - 2;
  x.lineJoin = x.lineCap = 'round';
  const vert = () => `rgb(${40 + rng() * 30 | 0},${100 + rng() * 50 | 0},${46 + rng() * 24 | 0})`;
  if (esp === 'cocotier') {
    const [tx, ty] = troncCourbe(x, 64, pied, 64 + rng.entre(-22, 22), 52, 7, 4, '#5a4632');
    for (let i = 0; i < 6; i++) { x.fillStyle = '#6a5438'; x.fillRect(64 + (tx - 64) * i / 6 - 3, pied - (pied - ty) * i / 6 - 1, 6, 2); }
    feuilleBouquet(x, tx, ty, 9, 56, -Math.PI / 2, Math.PI * 1.55, '#2f7a3c', rng); feuilleBouquet(x, tx, ty, 7, 44, -Math.PI / 2, Math.PI * 1.2, '#46a050', rng);
    x.fillStyle = '#7a5a22'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(tx + rng.entre(-5, 5), ty + rng.entre(2, 8), 4.4, 0, TAU); x.fill(); }
  } else if (esp === 'vacoa') { // Pandanus utilis : racines-échasses, tronc fin, touffes de longues feuilles en spirale
    x.strokeStyle = '#6a4a30'; x.lineWidth = 3; for (const dx of [-14, -7, 7, 14]) { x.beginPath(); x.moveTo(64 + dx, pied); x.lineTo(64 + dx * 0.25, pied - 30); x.stroke(); }
    const [tx, ty] = troncCourbe(x, 64, pied - 28, 64 + rng.entre(-10, 10), 70, 6, 4, '#7a5a3a');
    for (let k = 0; k < 3; k++) { const bx = tx + rng.entre(-16, 16), by = ty + rng.entre(-4, 14) - k * 6; feuilleBouquet(x, bx, by, 10, 40 - k * 4, -Math.PI / 2, Math.PI * 1.7, k % 2 ? '#3f8a3e' : '#58a448', rng); }
    x.strokeStyle = '#7a5a3a'; x.lineWidth = 2; for (let i = 0; i < 2; i++) { const b = tx + rng.entre(-14, 14), by = ty + rng.entre(6, 18); x.beginPath(); x.moveTo(tx, ty + 6); x.lineTo(b, by); x.stroke(); }
  } else if (esp === 'filao') { // filao : aiguilles pendantes, silhouette grise et légère
    const [tx, ty] = troncCourbe(x, 64, pied, 64 + rng.entre(-8, 8), 46, 5, 3, '#6a5a48');
    for (let i = 0; i < 70; i++) { const bx = tx + rng.entre(-30, 30) * (1 - (ty - 30) / 140), by = ty + rng.entre(-14, 34); x.strokeStyle = `rgba(${96 + rng() * 30 | 0},${128 + rng() * 30 | 0},${100 + rng() * 20 | 0},.9)`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + rng.entre(-4, 4), by + rng.entre(10, 26)); x.stroke(); }
  } else if (esp === 'flamboyant') { // houppier large en parasol
    const [tx, ty] = troncCourbe(x, 64, pied, 64 + rng.entre(-6, 6), 74, 8, 5, '#5a4030');
    x.strokeStyle = '#5a4030'; x.lineWidth = 4; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(tx, ty + 8); x.quadraticCurveTo(tx + d * 18, ty - 4, tx + d * 40, ty - 4); x.stroke(); }
    taches(x, tx, ty - 8, 54, 22, 120, vert, rng);
    if (fleuri) taches(x, tx, ty - 12, 54, 20, 90, r => `rgb(${220 + r() * 30 | 0},${30 + r() * 40 | 0},${24 + r() * 20 | 0})`, rng);
  } else if (esp === 'jacaranda') {
    const [tx, ty] = troncCourbe(x, 64, pied, 64 + rng.entre(-6, 6), 70, 7, 4, '#5a4a3a');
    taches(x, tx, ty - 14, 40, 32, 120, vert, rng);
    if (fleuri) taches(x, tx, ty - 16, 40, 30, 110, r => `rgb(${150 + r() * 30 | 0},${120 + r() * 30 | 0},${210 + r() * 30 | 0})`, rng);
  } else { // frangipanier : branches nues tordues, bouquets de feuilles au bout, fleurs blanches à cœur jaune
    const [tx, ty] = troncCourbe(x, 64, pied, 64 + rng.entre(-8, 8), 82, 9, 6, '#8a7a68');
    const bouts = []; for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.7, bx = tx + Math.cos(a) * 30, by = ty + Math.sin(a) * 26; x.strokeStyle = '#8a7a68'; x.lineWidth = 5; x.beginPath(); x.moveTo(tx, ty + 6); x.quadraticCurveTo(tx + (bx - tx) * 0.4, ty - 8, bx, by); x.stroke(); bouts.push([bx, by]); }
    bouts.forEach(([bx, by]) => { feuilleBouquet(x, bx, by, 6, 26, -Math.PI / 2, Math.PI * 1.1, '#3f8f48', rng); if (fleuri) for (let k = 0; k < 3; k++) { const fx = bx + rng.entre(-12, 12), fy = by + rng.entre(-8, 8); x.fillStyle = '#fffaf0'; for (let p = 0; p < 5; p++) { x.beginPath(); x.ellipse(fx + Math.cos(p * TAU / 5) * 3.6, fy + Math.sin(p * TAU / 5) * 3.6, 3.4, 2, p * TAU / 5, 0, TAU); x.fill(); } x.fillStyle = '#f2c230'; x.beginPath(); x.arc(fx, fy, 1.8, 0, TAU); x.fill(); } });
  }
  return cv;
}
