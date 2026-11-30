// =====================================================================
// Zardin Péi · dessin aquarelle (Canvas 2D)
// Décors des six terroirs, parcelles et treize plantes à tous leurs stades.
// Tout est peint à la volée : plusieurs passes transparentes légèrement
// décalées, bords plus foncés, grain de papier. Si un visuel fourni existe
// (visuels/<culture>-<stade>.webp), il remplace le dessin.
// =====================================================================

const TAU = Math.PI * 2;
export function hasard(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function melange(c1, c2, k) {
  const a = hex(c1), b = hex(c2); k = Math.max(0, Math.min(1, k));
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
}
function hex(c) { if (c.startsWith('rgb')) return c.match(/\d+/g).map(Number); const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
/** Couleur plus saturée (k > 1) autour de sa luminosité, pour les aplats du style net. */
function saturer(c, k) { const [r, g, b] = hex(c), l = (r + g + b) / 3, f = v => Math.max(0, Math.min(255, Math.round(l + (v - l) * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; }

// ------------------------------------------------------------- pinceau aquarelle
/** Peint une forme en plusieurs passes : lavis transparent, puis bord légèrement plus sombre. */
let rngCourant = Math.random;   // hasard fixe pendant le dessin d'une plante : pas de scintillement d'une image à l'autre
// Style du trait (refonte DA, lot 3) : 'net' = aplats francs et contour sombre, façon livre jeunesse,
// assorti au décor peint ; 'aquarelle' = le lavis d'origine (plusieurs passes transparentes décalées).
let STYLE = 'net';
export function styleTrait(s) { STYLE = s === 'aquarelle' ? 'aquarelle' : 'net'; }
export function lavis(ctx, forme, couleur, { passes = 3, flou = 1.6, alpha = 0.42, bord = 0.22, r = rngCourant } = {}) {
  if (STYLE === 'net') {
    ctx.save(); r(); r();
    ctx.beginPath(); forme(ctx); ctx.fillStyle = rgba(saturer(couleur, 1.18), Math.min(1, alpha * (passes > 1 ? 2.3 : 1.6))); ctx.fill();
    if (bord) { ctx.strokeStyle = rgba(melange(couleur, '#140a04', 0.6), Math.min(0.85, bord * 3.2)); ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore(); return;
  }
  ctx.save();
  for (let k = 0; k < passes; k++) {
    ctx.save(); ctx.translate((r() - 0.5) * flou * 2, (r() - 0.5) * flou * 2);
    ctx.beginPath(); forme(ctx); ctx.fillStyle = rgba(couleur, alpha); ctx.fill(); ctx.restore();
  }
  if (bord) { ctx.beginPath(); forme(ctx); ctx.strokeStyle = rgba(melange(couleur, '#1a1008', 0.35), bord); ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.restore();
}
let papier = null;
export function grainPapier(ctx, W, H) {
  if (!papier) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256), r = hasard(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = 200 + r() * 55; d.data[i] = v; d.data[i + 1] = v - 6; d.data[i + 2] = v - 18; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); papier = ctx.createPattern(c, 'repeat');
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.16; ctx.fillStyle = papier; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// ------------------------------------------------------------- décors
function crete(ctx, W, y, amp, freq, seed, bas) {
  const r = hasard(seed); const pts = []; const n = 14;
  for (let i = 0; i <= n; i++) pts.push([i / n * (W + 80) - 40, y - amp * (0.4 + 0.6 * Math.abs(Math.sin(i * freq + r() * 2))) - r() * amp * 0.25]);
  ctx.moveTo(-40, bas); ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); }
  ctx.lineTo(W + 40, bas); ctx.closePath();
}
/** Lumière ambiante : 1 en plein jour, ~0,35 la nuit. */
function teinte(c, lum, froid = 0) { let x = melange(c, '#1c2440', 1 - lum); if (froid) x = melange(x, '#8fb0d8', froid * 0.25); return x; }

/**
 * Décor du terroir. o : { terroir, saison, lum (0..1), pluie (0..1), brume (0..1), t (secondes), secheresse (0..1) }
 * Renvoie la ligne du sol (y) pour placer les parcelles.
 */
export function decor(ctx, W, H, o) {
  const T = o.terroir, C = T.couleurs, lum = o.lum, r = hasard(31);
  const horizon = o.horizon != null ? o.horizon : H * (W > H ? 0.37 : 0.4);
  const vertSec = o.saison === 'seche' ? 0.28 : 0;              // l'herbe jaunit en saison sèche
  ctx.save();
  // mer à l'ouest
  if (T.id === 'ouest') {
    ctx.fillStyle = teinte(C.mer, lum); ctx.fillRect(0, horizon - H * 0.06, W, H * 0.1);
    ctx.strokeStyle = rgba('#ffffff', 0.25 * lum); ctx.lineWidth = 1;
    for (let k = 0; k < 9; k++) { const y = horizon - H * 0.05 + k * H * 0.011, d = (o.t * 12 + k * 37) % W; ctx.beginPath(); ctx.moveTo(d, y); ctx.lineTo(d + 40, y); ctx.stroke(); }
  }
  // montagnes du fond (le Piton des Neiges, les remparts)
  const loin = teinte(melange(C.loin, C.pres, 0.45), lum), lointain = teinte(melange(C.loin, '#5a7a9a', 0.4), lum);
  const amp = T.id === 'cilaos' || T.id === 'salazie' ? H * 0.3 : T.id === 'ouest' ? H * 0.14 : H * 0.2;
  lavis(ctx, c => crete(c, W, horizon - H * 0.04, amp, 0.9, 3 + T.id.length, horizon), lointain, { alpha: 0.38, passes: 3, r });
  lavis(ctx, c => crete(c, W, horizon - H * 0.01, amp * 0.6, 1.4, 17 + T.id.length, horizon + 2), loin, { alpha: 0.42, passes: 3, r });
  if (T.id === 'salazie' || T.id === 'cilaos') {
    // remparts presque verticaux et cascades (Salazie)
    lavis(ctx, c => crete(c, W, horizon, amp * 0.8, 1.7, 11, horizon + 4), teinte(melange(C.loin, T.id === 'cilaos' ? '#a08060' : '#2f5a3a', 0.4), lum), { alpha: 0.55, r });
    if (T.id === 'salazie') {
      ctx.strokeStyle = rgba('#f4fbff', 0.55 * lum); ctx.lineWidth = 2.2;
      for (const fx of [0.22, 0.31, 0.68]) { ctx.beginPath(); ctx.moveTo(W * fx, horizon - amp * 0.75); for (let k = 0; k <= 10; k++) ctx.lineTo(W * fx + Math.sin(k * 1.3 + o.t * 3) * 1.4, horizon - amp * 0.75 + k * amp * 0.075); ctx.stroke(); }
    }
  }
  // collines proches
  const pres = teinte(melange(melange(C.pres, '#c8b060', vertSec), '#5a7a4a', o.secheresse * -0), lum);
  lavis(ctx, c => crete(c, W, horizon + H * 0.03, H * 0.07, 1.3, 5, horizon + H * 0.08), melange(pres, loin, 0.35), { alpha: 0.6, r });
  // kaz créole au fond du zardin de la kaz
  if (T.id === 'kaz') {
    // flamboyant derrière la kaz : rouge de novembre à janvier, vert le reste de l'année
    flamboyant(ctx, W * (W > H ? 0.84 : 0.8), horizon + H * 0.075, Math.min(W, H) * (W > H ? 0.2 : 0.26), lum, o.mois, r);
    kaz(ctx, W * (W > H ? 0.15 : 0.24), horizon + H * 0.07, Math.min(W, H) * (W > H ? 0.15 : 0.24), lum, o.t);
  }
  if (T.id === 'ouest') { for (const fx of [0.08, 0.86, 0.94]) cocotier(ctx, W * fx, horizon + H * 0.07, H * 0.16, lum, o.t, o.vent); }
  if (T.id === 'est') { for (const fx of [0.06, 0.93]) arbreFond(ctx, W * fx, horizon + H * 0.07, H * 0.11, teinte('#2f6a3a', lum), r); }
  if (T.id === 'sud') { for (const fx of [0.05, 0.92]) arbreFond(ctx, W * fx, horizon + H * 0.07, H * 0.09, teinte('#4a7a3a', lum), r); }
  // le sol du jardin
  const sol = o.sol != null ? o.sol : H * (W > H ? 0.43 : 0.47);
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, teinte(melange(melange(C.pres, '#c8b060', vertSec * 1.2), '#ffffff', 0.05), lum));
  g.addColorStop(0.35, teinte(melange(C.pres, '#3a5a2a', 0.2 - vertSec * 0.3), lum));
  g.addColorStop(1, teinte(melange(C.pres, '#24381a', 0.45), lum));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, horizon + H * 0.075);
  ctx.bezierCurveTo(W * 0.3, horizon + H * 0.05, W * 0.7, horizon + H * 0.09, W, horizon + H * 0.06); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  // touffes d'herbe
  ctx.strokeStyle = teinte(melange('#3f6a2a', '#b8a050', vertSec * 1.4), lum); ctx.lineWidth = 1.1;
  for (let k = 0; k < 110; k++) { const x = r() * W, y = horizon + H * 0.08 + r() * (H - horizon - H * 0.08), h = 4 + r() * 7 * (y / H); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2 + Math.sin(o.t * 2 + k) * o.vent * 3, y - h * 0.6, x + 3 + Math.sin(o.t * 2 + k) * o.vent * 5, y - h); ctx.stroke(); }
  ctx.restore();
  return { horizon, sol };
}

function kaz(ctx, x, y, L, lum, t) {
  const H = L * 0.62, r = hasard(5);
  ctx.save();
  // ombre au sol
  ctx.fillStyle = rgba('#1a2a10', 0.18); ctx.beginPath(); ctx.ellipse(x, y + 2, L * 0.62, L * 0.06, 0, 0, TAU); ctx.fill();
  // murs en bois peints
  lavis(ctx, c => c.rect(x - L / 2, y - H, L, H), teinte('#e8d8b0', lum), { alpha: 0.75, r });
  // varangue
  lavis(ctx, c => c.rect(x - L / 2 - L * 0.06, y - H * 0.62, L * 1.12, H * 0.62), teinte('#d8c8a0', lum), { alpha: 0.35, r });
  for (let k = 0; k <= 5; k++) { ctx.fillStyle = teinte('#f4ecd8', lum); ctx.fillRect(x - L / 2 - L * 0.04 + k * L * 0.216, y - H * 0.62, L * 0.025, H * 0.62); }
  // toit de tôle rouge
  lavis(ctx, c => { c.moveTo(x - L * 0.64, y - H * 0.6); c.lineTo(x - L * 0.42, y - H * 1.25); c.lineTo(x + L * 0.42, y - H * 1.25); c.lineTo(x + L * 0.64, y - H * 0.6); c.closePath(); }, teinte('#b83a2a', lum), { alpha: 0.7, r });
  ctx.strokeStyle = rgba('#5a1a10', 0.25); ctx.lineWidth = 1;
  for (let k = 1; k < 12; k++) { const u = k / 12; ctx.beginPath(); ctx.moveTo(x - L * 0.64 + u * L * 1.28, y - H * 0.6); ctx.lineTo(x - L * 0.42 + u * L * 0.84, y - H * 1.25); ctx.stroke(); }
  // lambrequins
  ctx.fillStyle = teinte('#ffffff', lum);
  for (let k = 0; k < 14; k++) { const xx = x - L * 0.62 + k * L * 1.24 / 14; ctx.beginPath(); ctx.moveTo(xx, y - H * 0.6); ctx.lineTo(xx + L * 0.044, y - H * 0.6); ctx.lineTo(xx + L * 0.022, y - H * 0.53); ctx.fill(); }
  // portes et fenêtres vertes
  lavis(ctx, c => c.rect(x - L * 0.08, y - H * 0.5, L * 0.16, H * 0.5), teinte('#2f7a5a', lum), { alpha: 0.8, r, bord: 0.3 });
  for (const s of [-1, 1]) lavis(ctx, c => c.rect(x + s * L * 0.3 - L * 0.07, y - H * 0.45, L * 0.14, H * 0.22), teinte('#2f7a5a', lum), { alpha: 0.8, r, bord: 0.3 });
  // la nuit, lumière de la varangue
  if (lum < 0.6) { const gl = ctx.createRadialGradient(x, y - H * 0.4, 2, x, y - H * 0.4, L * 0.6); gl.addColorStop(0, `rgba(255,200,110,${0.55 * (0.6 - lum) / 0.6})`); gl.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = gl; ctx.fillRect(x - L, y - H * 1.4, L * 2, H * 1.6); }
  // bertel et van contre le mur
  const bx = x + L * 0.56;
  lavis(ctx, c => { c.moveTo(bx - L * 0.05, y); c.lineTo(bx - L * 0.07, y - H * 0.32); c.lineTo(bx + L * 0.07, y - H * 0.32); c.lineTo(bx + L * 0.05, y); c.closePath(); }, teinte('#c89a50', lum), { alpha: 0.85, r });
  ctx.strokeStyle = rgba('#7a5020', 0.5); for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(bx - L * 0.065, y - k * H * 0.064); ctx.lineTo(bx + L * 0.065, y - k * H * 0.064); ctx.stroke(); }
  lavis(ctx, c => c.ellipse(bx + L * 0.16, y - H * 0.16, L * 0.075, H * 0.16, 0.15, 0, TAU), teinte('#d8b060', lum), { alpha: 0.85, r });
  ctx.restore();
}
/** Flamboyant (Delonix regia) : large couronne en parasol, en fleurs rouges en pleine saison chaude. */
export function flamboyantEnFleur(mois) { return mois === 10 || mois === 11 || mois === 0; }
function flamboyant(ctx, x, y, L, lum, mois, r) {
  const fleur = flamboyantEnFleur(mois == null ? 10 : mois), debut = mois === 9 || mois === 1;
  ctx.save();
  ctx.fillStyle = rgba('#1a2a10', 0.16); ctx.beginPath(); ctx.ellipse(x, y + 2, L * 0.55, L * 0.05, 0, 0, TAU); ctx.fill();
  // tronc qui se divise en branches étalées
  ctx.strokeStyle = teinte('#6a5038', lum); ctx.lineCap = 'round';
  ctx.lineWidth = L * 0.06; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - L * 0.02, y - L * 0.25, x, y - L * 0.36); ctx.stroke();
  ctx.lineWidth = L * 0.03;
  for (const [dx, dy] of [[-0.42, -0.5], [-0.18, -0.6], [0.2, -0.6], [0.44, -0.48]]) { ctx.beginPath(); ctx.moveTo(x, y - L * 0.34); ctx.quadraticCurveTo(x + dx * L * 0.4, y - L * 0.5, x + dx * L, y + dy * L); ctx.stroke(); }
  // couronne en parasol : feuillage fin, puis grappes de fleurs
  const vert = teinte('#4f8a3a', lum), vert2 = teinte('#6aa040', lum);
  for (let k = 0; k < 9; k++) { const a = -0.5 + k / 8; lavis(ctx, c => c.ellipse(x + a * L * 0.95, y - L * (0.58 + 0.08 * Math.cos(a * 3)) + (r() - 0.5) * L * 0.05, L * 0.2, L * 0.11, 0, 0, TAU), k % 2 ? vert : vert2, { alpha: 0.45, passes: 2, r }); }
  if (fleur || debut) {
    const n = fleur ? 70 : 20;
    for (let k = 0; k < n; k++) {
      const a = (r() - 0.5) * 1.95, px = x + a * L * 0.5, py = y - L * (0.62 + 0.08 * Math.cos(a * 2)) + (r() - 0.5) * L * 0.15;
      lavis(ctx, c => c.arc(px, py, L * (0.018 + r() * 0.02), 0, TAU), teinte(r() < 0.2 ? '#f08a2a' : r() < 0.5 ? '#c8201a' : '#e8402a', lum), { alpha: 0.8, passes: 2, bord: 0.12, r });
    }
    if (fleur) { ctx.fillStyle = rgba(teinte('#e0301e', lum), 0.55); for (let k = 0; k < 10; k++) { ctx.beginPath(); ctx.ellipse(x + (r() - 0.5) * L * 0.9, y + (r() - 0.2) * L * 0.08, 2.4, 1.3, r() * 3, 0, TAU); ctx.fill(); } }
  }
  ctx.restore();
}

// ------------------------------------------------------------- vie du décor (dessinée à chaque image, très léger)
/** Nuage aquarelle mis en cache. */
const NUAGES = [];
function imageNuage(k, l) {
  if (NUAGES[k] && NUAGES[k].l === l) return NUAGES[k];
  const c = document.createElement('canvas'), w = Math.ceil(l * 2), h = Math.ceil(l * 0.8); c.width = w; c.height = h; const g = c.getContext('2d'), r = hasard(70 + k);
  for (let n = 0; n < 6; n++) lavis(g, q => q.ellipse(w * (0.25 + n * 0.1), h * (0.55 - Math.sin(n / 5 * Math.PI) * 0.18), l * (0.28 + r() * 0.12), l * 0.2, 0, 0, TAU), '#ffffff', { alpha: 0.32, passes: 2, bord: 0, r });
  c.l = l; NUAGES[k] = c; return c;
}
/**
 * Couche vivante au-dessus du décor : nuages qui dérivent avec l'alizé, paille-en-queue qui plane,
 * papillons au soleil. o : { horizon, lum, t, vent, couverture (0..1), soleil (bool), terroir }
 */
export function vie(ctx, W, H, o) {
  const { horizon, lum, t } = o, l = Math.min(W, H, 560) * 0.24;
  ctx.save();
  // nuages
  const nb = 2 + Math.round((o.couverture || 0.3) * 3);
  for (let k = 0; k < nb; k++) {
    const im = imageNuage(k % 3, l * (0.8 + (k % 3) * 0.25)), v = 6 + k * 2.5 + (o.vent || 0) * 18;
    const x = ((t * v + k * W * 0.47) % (W + im.width)) - im.width, y = horizon * (0.02 + (k * 0.19) % 0.4) - im.height * 0.3;
    ctx.globalAlpha = Math.min(0.85, 0.4 + (o.couverture || 0) * 0.4) * (0.5 + lum * 0.5); ctx.drawImage(im, x, y);
  }
  ctx.globalAlpha = 1;
  // paille-en-queue (Phaethon lepturus) : passe de temps en temps, avec ses deux longues plumes de queue
  const cycle = 26, u = (t % cycle) / cycle;
  if (o.soleil && u < 0.42 && lum > 0.6) {
    const k = u / 0.42, x = -40 + k * (W + 80), y = horizon * 0.42 + Math.sin(k * 5) * horizon * 0.08, s = l * 0.09, battre = Math.sin(t * 9) * 0.5;
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.fillStyle = 'rgba(255,255,255,.98)'; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, s * 0.22);
    ctx.beginPath(); ctx.moveTo(-s * 1.1, -s * (0.5 + battre)); ctx.quadraticCurveTo(-s * 0.4, -s * 0.15, 0, 0); ctx.quadraticCurveTo(s * 0.4, -s * 0.15, s * 1.1, -s * (0.5 + battre)); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.16, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(0.8, s * 0.07); ctx.beginPath(); ctx.moveTo(-s * 0.35, 0); ctx.quadraticCurveTo(-s * 1.2, s * 0.15 + Math.sin(t * 3) * s * 0.1, -s * 2.1, s * 0.05); ctx.stroke();
    ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.arc(s * 0.46, -s * 0.02, s * 0.07, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // papillons au soleil, près des parcelles
  if (o.soleil && lum > 0.7 && o.papillons) for (const [k, p] of o.papillons.entries()) {
    const x = p.x + Math.sin(t * 0.7 + k * 2) * p.r, y = p.y + Math.sin(t * 1.3 + k) * p.r * 0.4 - Math.abs(Math.sin(t * 2 + k)) * 6, b = Math.abs(Math.sin(t * 14 + k * 3));
    ctx.fillStyle = k % 2 ? 'rgba(242,182,50,.95)' : 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.ellipse(x - 3 * b, y, 3.2 * b + 0.6, 2.4, -0.4, 0, TAU); ctx.ellipse(x + 3 * b, y, 3.2 * b + 0.6, 2.4, 0.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function cocotier(ctx, x, y, h, lum, t, vent = 0.3) {
  ctx.save(); ctx.strokeStyle = teinte('#7a5a3a', lum); ctx.lineWidth = h * 0.05; ctx.lineCap = 'round';
  const tx = x + h * 0.18, ty = y - h; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * 0.02, y - h * 0.5, tx, ty); ctx.stroke();
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.55 + Math.sin(t * 1.4 + k) * 0.06 * (1 + vent * 2);
    ctx.strokeStyle = teinte(k % 2 ? '#3f7a2a' : '#5a8a32', lum); ctx.lineWidth = h * 0.035;
    const ex = tx + Math.cos(a) * h * 0.42, ey = ty + Math.sin(a) * h * 0.42 + h * 0.15;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * h * 0.25, ty + Math.sin(a) * h * 0.25 - h * 0.05, ex, ey); ctx.stroke();
  }
  ctx.restore();
}
function arbreFond(ctx, x, y, h, couleur, r) {
  ctx.fillStyle = rgba('#4a3020', 0.6); ctx.fillRect(x - h * 0.03, y - h * 0.5, h * 0.06, h * 0.5);
  for (let k = 0; k < 5; k++) lavis(ctx, c => c.arc(x + (r() - 0.5) * h * 0.5, y - h * (0.55 + r() * 0.4), h * (0.22 + r() * 0.12), 0, TAU), couleur, { alpha: 0.45, passes: 2, r });
}

// ------------------------------------------------------------- parcelle (planche de culture)
/**
 * cs : case du moteur ; L : lirePlante (ou null) ; rect : { x, y, w, s } (y = bas de la planche)
 * o : { lum, t, vent, paille, selection, pluie, visuels }
 */
export function parcelle(ctx, cs, L, rect, o) {
  const { x, y, w } = rect, h = w * 0.34, lum = o.lum;
  ctx.save();
  // couleur de la terre selon l'humidité
  const terreSeche = '#c8a070', terreMouillee = '#4a2e1a';
  const k = Math.pow(cs.eau, 0.8);
  if (o.selection) { ctx.fillStyle = `rgba(255,236,150,${0.35 + 0.15 * Math.sin(o.t * 4)})`; ctx.beginPath(); ctx.ellipse(x, y - h * 0.45, w * 0.58, h * 0.78, 0, 0, TAU); ctx.fill(); }
  lavis(ctx, c => c.ellipse(x, y - h * 0.45, w * 0.5, h * 0.55, 0, 0, TAU), teinte(melange(terreSeche, terreMouillee, k), lum), { alpha: 0.7, passes: 3, r: hasard(rect.seed || 1) });
  // sillons
  ctx.strokeStyle = rgba(melange(terreSeche, '#000000', 0.5), 0.18); ctx.lineWidth = 1;
  for (let s = -2; s <= 2; s++) { ctx.beginPath(); ctx.ellipse(x, y - h * 0.45 + s * h * 0.14, w * 0.42 * (1 - Math.abs(s) * 0.15), h * 0.05, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); }
  // flaque si la terre est gorgée d'eau
  if (cs.eau > 0.9) { // flaque au bord de la planche, avec le reflet du ciel
    const fx = x + w * 0.26, fy = y - h * 0.22;
    ctx.fillStyle = rgba(teinte('#6fa8d0', lum), 0.6); ctx.beginPath(); ctx.ellipse(fx, fy, w * 0.11, h * 0.1, -0.1, 0, TAU); ctx.ellipse(fx - w * 0.07, fy + h * 0.03, w * 0.05, h * 0.06, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba('#ffffff', 0.6 * lum); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(fx + w * 0.02, fy - h * 0.02, w * 0.06, h * 0.04, -0.1, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); }
  // craquelures si la terre est très sèche
  if (cs.eau < 0.1) { ctx.strokeStyle = rgba('#6a4a2a', 0.4); const r = hasard(9); for (let n = 0; n < 7; n++) { const px = x + (r() - 0.5) * w * 0.7, py = y - h * 0.45 + (r() - 0.5) * h * 0.6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (r() - 0.5) * 14, py + (r() - 0.5) * 6); ctx.lineTo(px + (r() - 0.5) * 20, py + (r() - 0.5) * 8); ctx.stroke(); } }
  // paillage
  if (o.paille) { const r = hasard(13); ctx.strokeStyle = teinte('#d8b860', lum); ctx.lineWidth = 1.3; for (let n = 0; n < 46; n++) { const a = r() * TAU, d = Math.sqrt(r()); const px = x + Math.cos(a) * d * w * 0.45, py = y - h * 0.45 + Math.sin(a) * d * h * 0.48, l = 4 + r() * 6, an = r() * Math.PI; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l * 0.4); ctx.stroke(); } }
  // plante
  if (L) plante(ctx, L, x, y - h * 0.42, w, o, rect.seed || 1);
  ctx.restore();
}

// ------------------------------------------------------------- plantes
const IMG_CACHE = new Map(); let DISPONIBLES = new Set();
/** Liste des visuels fournis (fichier visuels/liste.json), pour ne pas demander d'images absentes. */
export function visuelsDisponibles(liste) {
  DISPONIBLES = new Set(liste || []); IMG_CACHE.clear();
  for (const k of DISPONIBLES) { const m = /^(.+)-(\d\d)$/.exec(k); if (m) chargerEtage(m[1], +m[2]); }   // les stades illustrés sont chargés d'avance
}
export function visuelFourni(id, stade, base = './visuels/') {
  const cle = id + '-' + stade; if (!DISPONIBLES.has(cle)) return { ok: false }; if (IMG_CACHE.has(cle)) return IMG_CACHE.get(cle);
  const im = new Image(); im.ok = false; im.onload = () => { im.ok = true; }; im.onerror = () => {}; im.src = base + cle + '.webp'; IMG_CACHE.set(cle, im); return im;
}
// ---- Stades illustrés (refonte DA, lot 4) : 10 images par plante, de la graine ou du rejet à la plante adulte ou en production.
// Fichiers visuels/<culture>-01.webp à -10.webp, manga 2,5D (ElevenLabs), pied de plante sur la même ligne. Listés dans liste.json.
let SUR_VISUEL = null;
export function surVisuel(f) { SUR_VISUEL = f; }
const ETAGES = new Map(), TEINTES = new Map();
function chargerEtage(id, n) {
  const cle = id + '-' + String(n).padStart(2, '0'); if (ETAGES.has(cle)) return ETAGES.get(cle);
  const im = new Image(); im.ok = false; im.onload = () => { im.ok = true; if (SUR_VISUEL) SUR_VISUEL(); }; im.onerror = () => {}; im.src = './visuels/' + cle + '.webp'; ETAGES.set(cle, im); return im;
}
/** Quelle image (1 à 10) montrer pour cette plante ? 1 à 8 : la pousse (prog 0 à 1) ; 9 : fleurs ou fruits verts ; 10 : prête à récolter. */
export function indexEtage(L) {
  const { c, p, stade } = L, prog = Math.max(0, Math.min(1, p.prog || 0));
  if (stade === 'mur' || stade === 'tropMur') return 10;
  if (stade === 'fruitVert') return 9;
  // songe, lentille, safran : 9 stades de pousse (floraison, gousses ou jaunissement compris) puis la récolte
  if (c.type === 'unique' && !c.tif) return 1 + Math.min(8, Math.floor(prog * 9));
  // les autres : stades 1 à 6 = pousse, 7 = boutons, 8 = pleine fleur, 9 = fruits verts, 10 = fruits mûrs
  if (stade === 'fleur') return c.type === 'continue' ? 7 : 8;
  if (prog >= 1 && stade === 'adulte' && c.type !== 'arbre' && c.type !== 'continue') return 7;   // liane, bananier : prêt à fleurir
  return 1 + Math.min(5, Math.floor(prog * 6));
}
function etageTeinte(im, lum, cle) {
  const n = Math.round(lum * 20); if (n >= 20) return im;
  const k = cle + '|' + n; if (TEINTES.has(k)) return TEINTES.get(k);
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(22,30,58,${(1 - n / 20) * 0.78})`; g.fillRect(0, 0, c.width, c.height);
  TEINTES.set(k, c); return c;
}
const STADE_VISUEL = { terre: 'plantation', jeune: 'jeune', adulte: 'adulte', fleur: 'floraison', fruitVert: 'adulte', mur: 'mur', tropMur: 'mur', mort: 'mort' };

export function plante(ctx, L, x, y, w, o, seed) {
  const { c, p, stade } = L, lum = o.lum, r = hasard(seed * 97 + c.id.length);
  const avant = rngCourant; rngCourant = hasard(seed * 13 + 5);
  try { planteInterne(ctx, L, x, y, w, o, seed, r, c, p, stade, lum); } finally { rngCourant = avant; }
}
function planteInterne(ctx, L, x, y, w, o, seed, r, c, p, stade, lum) {
  if (o.visuels && stade !== 'mort' && DISPONIBLES.has(c.id + '-01')) {
    const n = indexEtage(L), im = chargerEtage(c.id, n);
    if (im.ok) {
      const hh = w * 0.92, ww = hh * im.naturalWidth / im.naturalHeight, src = etageTeinte(im, lum, c.id + n);
      ctx.drawImage(src, x - ww / 2, y - hh * 0.95 + w * 0.07, ww, hh); return;   // le pied de la plante (95 % de la hauteur) pose sur la terre
    }
  }
  if (o.visuels) { const im = visuelFourni(c.id, STADE_VISUEL[stade] || 'adulte'); if (im.ok) { const hh = w * 1.4, ww = hh * im.width / im.height; ctx.drawImage(im, x - ww / 2, y - hh + w * 0.1, ww, hh); return; } }
  const vent = o.fixe ? 0 : Math.sin(o.t * 1.6 + seed) * (0.02 + o.vent * 0.06);
  const k = stade === 'terre' ? 0.18 : Math.min(1, 0.25 + (p.prog || 0) * 0.85);   // taille selon la croissance
  const sante = p.sante, fane = stade === 'mort' ? 1 : Math.max(0, 0.7 - sante) * 0.9;
  const vert = teinte(melange(c.couleurs.feuille, '#b8a050', fane), lum);
  ctx.save(); ctx.translate(x, y); ctx.rotate(vent);
  if (stade === 'mort') { ctx.globalAlpha = 0.85; }
  const F = FORMES[c.forme] || FORMES.songe;
  F(ctx, { w, k, r, vert, lum, L, c, p, stade, t: o.t, fane });
  ctx.restore();
  // matériel de plantation visible au premier stade
  if (stade === 'terre') { ctx.save(); ctx.translate(x, y); materiel(ctx, c, w, lum, p); ctx.restore(); }
}
function materiel(ctx, c, w, lum, p) {
  if (c.id === 'chouchou') lavis(ctx, g => g.ellipse(0, 2, w * 0.07, w * 0.05, 0.3, 0, TAU), teinte('#b8d66a', lum), { alpha: 0.85 });
  else if (c.materiel === 'graine' && p.motte) { lavis(ctx, g => g.rect(-w * 0.05, -w * 0.02, w * 0.1, w * 0.07), teinte('#5a3a22', lum), { alpha: 0.9 }); }
  else if (c.materiel === 'rhizome') lavis(ctx, g => g.ellipse(0, 2, w * 0.06, w * 0.025, 0, 0, TAU), teinte('#d8901a', lum), { alpha: 0.9 });
}
function feuille(ctx, x, y, ang, L, l, couleur, nervure = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  lavis(ctx, g => { g.moveTo(0, 0); g.bezierCurveTo(L * 0.3, -l, L * 0.75, -l * 0.9, L, 0); g.bezierCurveTo(L * 0.75, l * 0.9, L * 0.3, l, 0, 0); }, couleur, { alpha: 0.55, passes: 2, flou: 0.8 });
  if (nervure) { ctx.strokeStyle = rgba(melange(couleur, '#ffffff', 0.4), 0.45); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L * 0.95, 0); ctx.stroke(); }
  ctx.restore();
}
function tige(ctx, x0, y0, x1, y1, couleur, ep, courbe = 0) { ctx.strokeStyle = couleur; ctx.lineWidth = ep; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + courbe, (y0 + y1) / 2, x1, y1); ctx.stroke(); }
function fruit(ctx, x, y, rx, ry, couleur, lum, ang = 0) {
  lavis(ctx, g => g.ellipse(x, y, rx, ry, ang, 0, TAU), teinte(couleur, lum), { alpha: 0.85, passes: 2, flou: 0.5, bord: 0.35 });
  ctx.fillStyle = rgba('#ffffff', 0.35 * lum); ctx.beginPath(); ctx.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.25, ry * 0.18, ang, 0, TAU); ctx.fill();
}
function fleurs(ctx, pts, couleur, lum, taille) { for (const [x, y] of pts) { for (let pe = 0; pe < 5; pe++) { const a = pe / 5 * TAU; ctx.fillStyle = rgba(teinte(couleur, lum), 0.9); ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * taille * 0.6, y + Math.sin(a) * taille * 0.6, taille * 0.55, taille * 0.32, a, 0, TAU); ctx.fill(); } ctx.fillStyle = '#e8b020'; ctx.beginPath(); ctx.arc(x, y, taille * 0.3, 0, TAU); ctx.fill(); } }
function tuteurDessin(ctx, w, h, lum) { ctx.fillStyle = teinte('#8a6a40', lum); ctx.fillRect(-w * 0.018, -h, w * 0.036, h); ctx.fillStyle = rgba('#5a4020', 0.4); ctx.fillRect(w * 0.006, -h, w * 0.012, h); }
function fruitsSur(L, n) { return Math.min(n, 8); }

const FORMES = {
  songe(ctx, { w, k, r, vert, lum, L, c }) {
    const n = 2 + Math.round(k * 5), mur = L.stade === 'mur' || L.stade === 'tropMur';
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.42 + (r() - 0.5) * 0.2, haut = w * (0.35 + r() * 0.35) * k * 1.4;
      const ex = Math.cos(a) * haut * 0.55, ey = Math.sin(a) * haut;
      const jaune = mur && i < 2;
      tige(ctx, 0, 0, ex, ey, teinte(jaune ? '#a8a050' : '#6a8a4a', lum), 2.2, (r() - 0.5) * 10);
      // feuille sagittée (en forme de cœur), pointe vers le bas
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a + Math.PI / 2 + (r() - 0.5) * 0.4);
      const s = w * 0.2 * (0.6 + k * 0.6);
      lavis(ctx, g => { g.moveTo(0, 0); g.bezierCurveTo(-s * 1.1, -s * 0.2, -s * 0.9, s * 1.1, 0, s * 1.5); g.bezierCurveTo(s * 0.9, s * 1.1, s * 1.1, -s * 0.2, 0, 0); }, jaune ? teinte('#c8b050', lum) : vert, { alpha: 0.6, passes: 2, flou: 0.8 });
      ctx.strokeStyle = rgba('#e8f0d0', 0.4); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s * 1.4); ctx.stroke();
      ctx.restore();
    }
  },
  piment(ctx, { w, k, r, vert, lum, L, c, p }) {
    if (p.motte) k = Math.min(k, 0.35);
    const H = w * 0.65 * k;
    tige(ctx, 0, 0, 0, -H, teinte('#5a7a3a', lum), 2.2);
    for (let i = 0; i < 14 * k + 3; i++) { const yy = -H * (0.2 + r() * 0.8), s = r() < 0.5 ? -1 : 1; feuille(ctx, 0, yy, s > 0 ? -0.3 - r() * 0.6 : Math.PI + 0.3 + r() * 0.6, w * 0.12, w * 0.045, vert, false); }
    if (L.stade === 'fleur' || (L.p.prog > 0.85 && L.p.fruits.length < 2)) fleurs(ctx, [[w * 0.08, -H * 0.6], [-w * 0.1, -H * 0.75]], '#f8f4e8', lum, w * 0.022);
    const fr = p.fruits || [];
    fr.slice(0, 8).forEach((f, i) => { const a = i / 8 * TAU, xx = Math.cos(a) * w * 0.14, yy = -H * (0.35 + (i % 3) * 0.18); const col = f.j >= 7 ? c.couleurs.fruit : melange(c.couleurs.vert, c.couleurs.fruit, f.j / 9); fruit(ctx, xx, yy, w * 0.016, w * 0.042, col, lum, 0.25); });
  },
  chouchou(ctx, { w, k, r, vert, lum, L, c, p }) {
    const H = w * 0.95;
    if (p.tuteur) { // treille en bois
      ctx.strokeStyle = teinte('#8a6a40', lum); ctx.lineWidth = w * 0.03;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * w * 0.38, 0); ctx.lineTo(s * w * 0.38, -H); ctx.stroke(); }
      ctx.lineWidth = w * 0.02; ctx.beginPath(); ctx.moveTo(-w * 0.45, -H); ctx.lineTo(w * 0.45, -H); ctx.stroke();
      ctx.lineWidth = 0.8; ctx.strokeStyle = rgba('#5a4020', 0.5); for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * w * 0.1, -H); ctx.lineTo(i * w * 0.1 + w * 0.02, -H + w * 0.04); ctx.stroke(); }
    }
    const haut = p.tuteur ? H * Math.min(1, k * 1.3) : w * 0.25 * k;
    tige(ctx, 0, 0, w * 0.1, -haut, teinte('#5a8a3a', lum), 2, 14);
    const nb = Math.round(4 + k * 14);
    for (let i = 0; i < nb; i++) {
      const u = i / nb, xx = p.tuteur && k > 0.55 ? (r() - 0.5) * w * 0.9 * Math.min(1, (k - 0.5) * 2.2) : (r() - 0.5) * w * 0.3, yy = p.tuteur && k > 0.55 && u > 0.4 ? -H + (r() - 0.3) * w * 0.12 : -haut * u;
      ctx.save(); ctx.translate(xx, yy); ctx.rotate(r() * TAU); const s = w * 0.075;
      lavis(ctx, g => { for (let l = 0; l < 5; l++) { const a = l / 5 * TAU; g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a - 0.4) * s, Math.sin(a - 0.4) * s, Math.cos(a) * s * 1.3, Math.sin(a) * s * 1.3); g.quadraticCurveTo(Math.cos(a + 0.4) * s, Math.sin(a + 0.4) * s, 0, 0); } }, vert, { alpha: 0.5, passes: 2, flou: 0.6, bord: 0.12 });
      ctx.restore();
    }
    (p.fruits || []).slice(0, 7).forEach((f, i) => { const xx = (i - 3) * w * 0.11, yy = (p.tuteur ? -H : -haut * 0.6) + w * (0.07 + (i % 2) * 0.04); const col = f.j >= 7 ? c.couleurs.fruit : melange('#d8ecb0', c.couleurs.fruit, f.j / 7); const t = 0.35 + Math.min(1, f.j / 7) * 0.65;
      ctx.save(); ctx.translate(xx, yy); lavis(ctx, g => { g.moveTo(0, -w * 0.045 * t); g.bezierCurveTo(w * 0.05 * t, -w * 0.04 * t, w * 0.055 * t, w * 0.05 * t, 0, w * 0.055 * t); g.bezierCurveTo(-w * 0.055 * t, w * 0.05 * t, -w * 0.05 * t, -w * 0.04 * t, 0, -w * 0.045 * t); }, teinte(col, lum), { alpha: 0.85, passes: 2, flou: 0.4, bord: 0.35 }); ctx.restore(); });
  },
  ananas(ctx, { w, k, r, vert, lum, L, c, p }) {
    const n = 8 + Math.round(k * 14);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.6, len = w * (0.25 + r() * 0.2) * (0.4 + k * 0.8);
      ctx.save(); ctx.rotate(a + Math.PI / 2); lavis(ctx, g => { g.moveTo(-w * 0.018, 0); g.quadraticCurveTo(-w * 0.012, -len * 0.6, 0, -len); g.quadraticCurveTo(w * 0.012, -len * 0.6, w * 0.018, 0); g.closePath(); }, melange(vert, '#8a3a5a', 0.15 * (i % 3 === 0)), { alpha: 0.6, passes: 2, flou: 0.5, bord: 0.15 }); ctx.restore(); }
    if (p.floraison != null || L.stade === 'fleur' || L.stade === 'fruitVert' || L.stade === 'mur' || L.stade === 'tropMur') {
      const g = Math.max(0.25, (p.prog - 0.55) / 0.45), fx = 0, fy = -w * 0.32;
      tige(ctx, 0, 0, fx, fy + w * 0.06, teinte('#6a8a3a', lum), 3);
      if (L.stade === 'fleur') { fruit(ctx, fx, fy, w * 0.05, w * 0.07, '#c86a8a', lum); fleurs(ctx, [[fx - w * 0.03, fy], [fx + w * 0.03, fy - w * 0.03]], '#a858c8', lum, w * 0.012); }
      else { const t = (p.petit ? 0.7 : 1) * (0.5 + 0.5 * g); const col = L.stade === 'mur' || L.stade === 'tropMur' ? (L.stade === 'tropMur' ? '#c88a30' : c.couleurs.fruit) : melange(c.couleurs.vert, c.couleurs.fruit, g * 0.4);
        lavis(ctx, q => q.ellipse(fx, fy, w * 0.07 * t, w * 0.11 * t, 0, 0, TAU), teinte(col, lum), { alpha: 0.9, passes: 2, flou: 0.4, bord: 0.4 });
        ctx.strokeStyle = rgba('#6a4a10', 0.4); ctx.lineWidth = 0.7; for (let d = -3; d <= 3; d++) { ctx.beginPath(); ctx.moveTo(fx - w * 0.07 * t, fy + d * w * 0.03 * t); ctx.lineTo(fx + w * 0.07 * t, fy + (d + 1.4) * w * 0.03 * t); ctx.stroke(); ctx.beginPath(); ctx.moveTo(fx + w * 0.07 * t, fy + d * w * 0.03 * t); ctx.lineTo(fx - w * 0.07 * t, fy + (d + 1.4) * w * 0.03 * t); ctx.stroke(); }
        for (let cr = 0; cr < 7; cr++) { const a = -Math.PI / 2 + (cr - 3) * 0.32; ctx.save(); ctx.translate(fx, fy - w * 0.1 * t); ctx.rotate(a + Math.PI / 2); lavis(ctx, q => { q.moveTo(-3, 0); q.lineTo(0, -w * 0.08 * t); q.lineTo(3, 0); }, teinte('#4a7a3a', lum), { alpha: 0.7, passes: 1, bord: 0.1 }); ctx.restore(); } }
    }
  },
  bananier(ctx, { w, k, r, vert, lum, L, c, p }) {
    const H = w * 1.05 * k;
    lavis(ctx, g => { g.moveTo(-w * 0.05, 0); g.lineTo(-w * 0.035, -H); g.lineTo(w * 0.035, -H); g.lineTo(w * 0.05, 0); g.closePath(); }, teinte('#8a9a5a', lum), { alpha: 0.85, passes: 2 });
    ctx.strokeStyle = rgba('#5a4a2a', 0.35); for (let s = 0; s < 5; s++) { ctx.beginPath(); ctx.moveTo(-w * 0.04, -s * H * 0.2); ctx.lineTo(w * 0.04, -s * H * 0.2 - 4); ctx.stroke(); }
    const nf = 3 + Math.round(k * 5);
    for (let i = 0; i < nf; i++) { const a = -Math.PI / 2 + (i - (nf - 1) / 2) * 0.55 + Math.sin(i * 7) * 0.1; const len = w * 0.62 * (0.5 + k * 0.6);
      ctx.save(); ctx.translate(0, -H); ctx.rotate(a); lavis(ctx, g => { g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -len * 0.22, len * 0.8, -len * 0.18, len, len * 0.05); g.bezierCurveTo(len * 0.7, len * 0.12, len * 0.3, len * 0.1, 0, 0); }, i === 0 && L.p.sante < 0.6 ? teinte('#a8a058', lum) : vert, { alpha: 0.55, passes: 2, flou: 0.8 });
      ctx.strokeStyle = rgba('#f0f8e0', 0.5); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.12, len, len * 0.04); ctx.stroke();
      ctx.strokeStyle = rgba('#f0f8e0', 0.35); ctx.lineWidth = 0.8; for (let d = 0.25; d < 0.95; d += 0.17) { ctx.beginPath(); ctx.moveTo(len * d, -len * 0.12 * (1 - Math.abs(d - 0.5))); ctx.lineTo(len * (d + 0.03), -len * 0.2); ctx.stroke(); }
      ctx.restore(); }
    if (p.regime != null) { // régime pendant et fleur violette
      const g = Math.min(1, p.regime / (c.murir * 7)), rx = w * 0.1, ry = -H + w * 0.08;
      tige(ctx, 0, -H, rx, ry + w * 0.3, teinte('#6a7a3a', lum), 2.2, 10);
      const mur = L.stade === 'mur' || L.stade === 'tropMur', col = L.stade === 'tropMur' ? '#e8c040' : mur ? melange(c.couleurs.fruit, c.couleurs.mur, 0.25) : c.couleurs.fruit;
      for (let m = 0; m < 5; m++) for (let d = -2; d <= 2; d++) { const yy = ry + w * 0.05 + m * w * 0.055, xx = rx + d * w * 0.025; fruit(ctx, xx, yy, w * 0.012 * (0.5 + g * 0.5), w * 0.035 * (0.5 + g * 0.5), col, lum, -0.3 + d * 0.15); }
      lavis(ctx, q => q.ellipse(rx + w * 0.01, ry + w * 0.4, w * 0.03, w * 0.055, 0, 0, TAU), teinte(c.couleurs.fleur, lum), { alpha: 0.9, passes: 2, bord: 0.4 });
    }
    // rejets au pied
    if (k > 0.5) for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * w * 0.16, 0); for (let i = 0; i < 3; i++) feuille(ctx, 0, -2, -Math.PI / 2 + (i - 1) * 0.5, w * 0.12, w * 0.03, vert, false); ctx.restore(); }
  },
  arbre(ctx, { w, k, r, vert, lum, L, c, p }) {
    const H = w * (0.45 + 0.62 * k), R = w * (0.18 + 0.24 * k);
    lavis(ctx, g => { g.moveTo(-w * 0.04, 0); g.quadraticCurveTo(-w * 0.03, -H * 0.4, -w * 0.02, -H * 0.62); g.lineTo(w * 0.02, -H * 0.62); g.quadraticCurveTo(w * 0.03, -H * 0.4, w * 0.04, 0); }, teinte(c.couleurs.tronc, lum), { alpha: 0.9 });
    const cy = -H * 0.62 - R * 0.6, boules = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r(); boules.push([Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.45, R * (0.45 + r() * 0.25)]); }
    boules.push([0, cy - R * 0.2, R * 0.6]);
    for (const [bx, by, br] of boules) lavis(ctx, g => g.arc(bx, by, br, 0, TAU), melange(vert, '#000000', (by - cy) / R * 0.12 + 0.05), { alpha: 0.45, passes: 2, flou: 1.2, bord: 0.1 });
    // reflets du soleil sur le haut du feuillage
    const refl = ctx.createRadialGradient(-R * 0.3, cy - R * 0.45, 1, -R * 0.3, cy - R * 0.45, R * 0.5); refl.addColorStop(0, rgba('#f0ffc0', 0.16 * lum)); refl.addColorStop(1, rgba('#f0ffc0', 0)); ctx.fillStyle = refl; ctx.beginPath(); ctx.arc(-R * 0.3, cy - R * 0.45, R * 0.5, 0, TAU); ctx.fill();
    const stade = L.stade;
    if (stade === 'fleur') { const pts = []; for (let i = 0; i < 18; i++) pts.push([(r() - 0.5) * R * 1.6, cy + (r() - 0.6) * R * 1.1]); for (const [fx, fy] of pts) { ctx.fillStyle = rgba(teinte(c.couleurs.fleur, lum), 0.85); for (let d = 0; d < 6; d++) { ctx.beginPath(); ctx.arc(fx + (r() - 0.5) * 6, fy - d * 2.4, 1.6, 0, TAU); ctx.fill(); } } }
    if (stade === 'fruitVert' || stade === 'mur') {
      const n = Math.round(4 + (p.charge || 0.4) * 10), col = stade === 'mur' ? c.couleurs.fruit : c.couleurs.vert;
      for (let i = 0; i < n; i++) { const fx = (r() - 0.5) * R * 1.7, fy = cy + (r() - 0.3) * R * 1.0;
        if (c.id === 'letchi') { for (let g = 0; g < 4; g++) fruit(ctx, fx + (g % 2) * w * 0.022, fy + Math.floor(g / 2) * w * 0.022, w * 0.014, w * 0.014, col, lum); }
        else { tige(ctx, fx, fy - w * 0.04, fx, fy - w * 0.01, teinte('#5a4a20', lum), 1); fruit(ctx, fx, fy + w * 0.01, w * 0.03, w * 0.042, stade === 'mur' ? melange('#7ab040', col, 0.6 + r() * 0.4) : col, lum, 0.3); } }
    }
  },
  vanille(ctx, { w, k, r, vert, lum, L, c, p }) {
    const H = w * 1.1;
    if (p.tuteur) tuteurDessin(ctx, w, H, lum);
    const haut = p.tuteur ? H * Math.min(1, k * 1.1) : w * 0.2 * k;
    ctx.strokeStyle = teinte('#5a8a3a', lum); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 0);
    const pts = []; for (let s = 0; s <= 14; s++) { const u = s / 14, xx = Math.sin(u * 9) * w * 0.05, yy = -haut * u; pts.push([xx, yy]); ctx.lineTo(xx, yy); } ctx.stroke();
    // la liane redescend en boucle en haut du tuteur
    if (p.tuteur && k > 0.8) { ctx.beginPath(); ctx.moveTo(0, -H); ctx.quadraticCurveTo(w * 0.25, -H - w * 0.05, w * 0.18, -H * 0.55); ctx.stroke(); }
    pts.forEach(([xx, yy], i) => { if (i % 2 === 0 && i > 0) feuille(ctx, xx, yy, i % 4 ? -0.4 : Math.PI + 0.4, w * 0.13, w * 0.05, vert, true); });
    if (L.fleurs > 0) { const n = Math.min(6, L.fleurs); for (let i = 0; i < n; i++) { const [xx, yy] = pts[3 + (i * 2) % 10] || [0, -haut / 2]; fleurOrchidee(ctx, xx + w * 0.06, yy, w * 0.035, lum, i * 0.7); } }
    (p.fruits || []).slice(0, 12).forEach((f, i) => { const m = c.fleurs.maturation * 7, u = Math.min(1, f.j / m), [xx, yy] = pts[4 + (i % 8)] || [0, -haut / 2];
      const col = f.j >= m ? melange(c.couleurs.fruit, c.couleurs.mur, Math.min(1, (f.j - m) / 14 + 0.5)) : c.couleurs.fruit;
      ctx.save(); ctx.translate(xx - w * 0.04 - (i % 3) * 3, yy + 4); ctx.rotate(0.15 + (i % 3) * 0.06); lavis(ctx, g => g.rect(-1.6, 0, 3.2, w * 0.12 * (0.4 + 0.6 * u)), teinte(col, lum), { alpha: 0.9, passes: 1, bord: 0.3 }); if (f.j >= m) { ctx.fillStyle = teinte('#e8d040', lum); ctx.fillRect(-1.6, w * 0.12 * (0.4 + 0.6 * u) - 4, 3.2, 4); } ctx.restore(); });
  },
  pitaya(ctx, { w, k, r, vert, lum, L, c, p }) {
    const H = w * 0.9;
    if (p.tuteur) { tuteurDessin(ctx, w, H, lum); ctx.fillStyle = teinte('#8a6a40', lum); ctx.fillRect(-w * 0.2, -H, w * 0.4, w * 0.03); }
    if (p.glu) { ctx.fillStyle = rgba('#d8c080', 0.9); ctx.fillRect(-w * 0.03, -w * 0.12, w * 0.06, w * 0.025); }
    const haut = p.tuteur ? H * Math.min(1, k * 1.2) : w * 0.2 * k;
    const tigeCactus = (x0, y0, x1, y1) => { ctx.strokeStyle = teinte('#4a8a4a', lum); ctx.lineWidth = w * 0.045; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - w * 0.06, x1, y1); ctx.stroke(); ctx.strokeStyle = rgba('#a8e0a0', 0.5); ctx.lineWidth = w * 0.012; ctx.stroke(); };
    tigeCactus(0, 0, w * 0.02, -haut);
    if (p.tuteur && k > 0.65) for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, d = (0.1 + (i >> 1) * 0.1) * w; tigeCactus(0, -H, s * d * 2, -H + w * 0.25 + (i >> 1) * w * 0.08); }
    if (L.fleurs > 0) for (let i = 0; i < Math.min(4, L.fleurs); i++) { const s = i % 2 ? 1 : -1, fx = s * w * (0.22 + i * 0.05), fy = -H + w * 0.22; lavis(ctx, g => { for (let pe = 0; pe < 10; pe++) { const a = pe / 10 * TAU; g.moveTo(fx, fy); g.ellipse(fx + Math.cos(a) * w * 0.04, fy + Math.sin(a) * w * 0.04, w * 0.04, w * 0.014, a, 0, TAU); } }, teinte('#fff8e8', lum), { alpha: 0.85, passes: 1, bord: 0.15 }); ctx.fillStyle = '#f0d040'; ctx.beginPath(); ctx.arc(fx, fy, w * 0.014, 0, TAU); ctx.fill(); }
    (p.fruits || []).slice(0, 6).forEach((f, i) => { const m = c.fleurs.maturation * 7, u = Math.min(1, f.j / m), s = i % 2 ? 1 : -1, fx = s * w * (0.2 + (i >> 1) * 0.08), fy = -H + w * 0.3 + (i >> 1) * w * 0.05;
      const col = melange('#7ab060', c.couleurs.fruit, u); fruit(ctx, fx, fy, w * 0.04 * (0.5 + 0.5 * u), w * 0.055 * (0.5 + 0.5 * u), col, lum);
      ctx.strokeStyle = teinte('#a8d070', lum); ctx.lineWidth = 1.2; for (let e = 0; e < 4; e++) { ctx.beginPath(); ctx.moveTo(fx - w * 0.02 + e * w * 0.013, fy - w * 0.02); ctx.lineTo(fx - w * 0.03 + e * w * 0.02, fy - w * 0.045); ctx.stroke(); } });
  },
  safran(ctx, { w, k, r, vert, lum, L }) {
    const n = 3 + Math.round(k * 6), jaunit = L.stade === 'mur' || L.stade === 'tropMur';
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.32, len = w * (0.35 + r() * 0.2) * (0.4 + k * 0.7);
      ctx.save(); ctx.rotate(a + Math.PI / 2); tige(ctx, 0, 0, 0, -len * 0.35, teinte('#6a8a3a', lum), 2);
      lavis(ctx, g => { g.moveTo(0, -len * 0.3); g.bezierCurveTo(-w * 0.07, -len * 0.55, -w * 0.05, -len * 0.9, 0, -len); g.bezierCurveTo(w * 0.05, -len * 0.9, w * 0.07, -len * 0.55, 0, -len * 0.3); }, jaunit ? teinte(i % 2 ? '#c8a840' : '#a8a050', lum) : vert, { alpha: 0.6, passes: 2, flou: 0.6 });
      ctx.restore(); }
    if (L.stade === 'adulte' && L.p.prog > 0.75) { lavis(ctx, g => g.ellipse(0, -w * 0.3, w * 0.035, w * 0.08, 0, 0, TAU), teinte('#f0d8e0', lum), { alpha: 0.85, passes: 2 }); }
    if (jaunit) for (let i = 0; i < 3; i++) fruit(ctx, (i - 1) * w * 0.07, 3, w * 0.035, w * 0.015, '#e8900a', lum, 0.2);
  },
  lentille(ctx, { w, k, r, vert, lum, L, c }) {
    const sec = L.stade === 'mur' || L.stade === 'tropMur', col = sec ? teinte('#c8b070', lum) : vert;
    for (let i = 0; i < 9; i++) { const xx = (i - 4) * w * 0.09, h = w * (0.18 + r() * 0.12) * (0.3 + k * 0.8);
      tige(ctx, xx, 0, xx + (r() - 0.5) * 6, -h, sec ? teinte('#a89058', lum) : teinte('#6a8a3a', lum), 1.2);
      for (let f = 0; f < 5; f++) { const yy = -h * (0.25 + f * 0.15); feuille(ctx, xx, yy, -0.5 - r() * 0.4, w * 0.04, w * 0.012, col, false); feuille(ctx, xx, yy, Math.PI + 0.5 + r() * 0.4, w * 0.04, w * 0.012, col, false); }
      if (L.stade === 'adulte' && L.p.prog > 0.6 && !sec) { ctx.fillStyle = rgba(teinte('#d8d0f8', lum), 0.95); ctx.beginPath(); ctx.arc(xx + 3, -h * 0.85, 2.2, 0, TAU); ctx.fill(); }
      if (sec || L.p.prog > 0.8) { ctx.fillStyle = teinte(sec ? '#d8b878' : '#a8c060', lum); ctx.beginPath(); ctx.ellipse(xx + 4, -h * 0.6, 3.4, 1.8, 0.5, 0, TAU); ctx.fill(); }
    }
  },
};
function fleurOrchidee(ctx, x, y, s, lum, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  for (let pe = 0; pe < 5; pe++) { const an = -Math.PI / 2 + (pe - 2) * 0.55; lavis(ctx, g => g.ellipse(Math.cos(an) * s * 0.7, Math.sin(an) * s * 0.7, s * 0.7, s * 0.22, an, 0, TAU), teinte('#e8eaa0', lum), { alpha: 0.85, passes: 1, bord: 0.15 }); }
  lavis(ctx, g => { g.moveTo(-s * 0.3, 0); g.quadraticCurveTo(0, s * 0.9, s * 0.3, 0); g.closePath(); }, teinte('#f0d860', lum), { alpha: 0.9, passes: 1 });
  ctx.restore();
}

// ------------------------------------------------------------- dessins pour les mini-jeux et l'interface
/** Grande fleur pour le mini-jeu de pollinisation. etat : 0 fermée par la languette, 1 languette levée, 2 mariée. */
export function grandeFleurVanille(ctx, x, y, s, etat, t) {
  ctx.save(); ctx.translate(x, y);
  for (let pe = 0; pe < 5; pe++) { const an = -Math.PI / 2 + (pe - 2) * 0.62 + Math.sin(t + pe) * 0.02; ctx.save(); ctx.rotate(an); lavis(ctx, g => g.ellipse(s * 0.75, 0, s * 0.8, s * 0.2, 0, 0, TAU), '#e4e8a0', { alpha: 0.75, passes: 2, bord: 0.25 }); ctx.restore(); }
  lavis(ctx, g => { g.moveTo(-s * 0.42, -s * 0.1); g.bezierCurveTo(-s * 0.5, s * 0.6, s * 0.5, s * 0.6, s * 0.42, -s * 0.1); g.closePath(); }, '#f2d860', { alpha: 0.85, passes: 2, bord: 0.3 });
  // colonne : anthère en haut, stigmate en bas, la languette (rostelle) entre les deux
  ctx.fillStyle = '#f8f4d8'; ctx.fillRect(-s * 0.08, -s * 0.5, s * 0.16, s * 0.55);
  ctx.fillStyle = '#e0a830'; ctx.beginPath(); ctx.arc(0, -s * 0.5, s * 0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c8e070'; ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.07, 0, TAU); ctx.fill();
  if (etat === 0) { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(-s * 0.12, -s * 0.28, s * 0.24, s * 0.07); }
  if (etat === 1) { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.save(); ctx.translate(0, -s * 0.36); ctx.rotate(-0.9); ctx.fillRect(-s * 0.12, -s * 0.035, s * 0.24, s * 0.07); ctx.restore(); }
  if (etat === 2) { ctx.fillStyle = '#e0a830'; ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.07, 0, TAU); ctx.fill(); }
  ctx.restore();
}
export function grandeFleurPitaya(ctx, x, y, s, faite, t) {
  ctx.save(); ctx.translate(x, y);
  for (let pe = 0; pe < 14; pe++) { const an = pe / 14 * TAU + Math.sin(t * 0.8) * 0.02; ctx.save(); ctx.rotate(an); lavis(ctx, g => g.ellipse(s * 0.6, 0, s * 0.62, s * 0.16, 0, 0, TAU), pe % 2 ? '#fffaf0' : '#f4f0d8', { alpha: 0.8, passes: 1, bord: 0.18 }); ctx.restore(); }
  ctx.fillStyle = '#f0e070'; for (let e = 0; e < 40; e++) { const a = e / 40 * TAU, d = s * (0.18 + (e % 3) * 0.04); ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 2, 0, TAU); ctx.fill(); }
  ctx.fillStyle = faite ? '#e8a020' : '#d8f0a0'; ctx.beginPath(); ctx.arc(0, 0, s * 0.09, 0, TAU); ctx.fill();
  ctx.restore();
}
