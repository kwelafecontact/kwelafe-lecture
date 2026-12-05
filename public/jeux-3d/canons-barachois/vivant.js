/* KwFX Vivant (RC6) : équipage des canons, paille-en-queue et dauphins à long bec.
   Comportements à base de RÈGLES (machines à états, priorités, timers) : aucun apprentissage, aucun modèle entraîné.
   Module indépendant du jeu : l'hôte lui passe un contexte C (voir creerVivant) et lui signale des événements (evt).
   Dessins : canvas 2D générés par le code, stylisés, sans visage individualisé. Aucun asset externe. */
import { creerOiseau3D } from './oiseau3d.js?v=1';

const TAU = Math.PI * 2;
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); }; // repli pour les vieux navigateurs
const ombre = '#1a1208';

// ------------------------------------------------------------------ dessins
const PEAUX = ['#f0c8a0', '#c58c5f', '#8d5a3a'], VESTES = ['#2a4a8a', '#34508f', '#27407a'], FOULARDS = ['#c8362a', '#e8e0c4', '#d6a22a'], CHEVEUX = ['#3a2a1a', '#1a1410', '#241a12'];

function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// pose : 0 veille, 1 écouvillon en avant, 2 écouvillon en arrière, 3 abri, 4 joie, 5 mèche
const BRAS = [
  [[34, 92, 32, 112], [78, 92, 80, 112]],
  [[46, 86, 78, 84], [68, 86, 92, 82]],
  [[44, 90, 38, 78], [68, 92, 56, 82]],
  [[34, 58, 46, 32], [78, 58, 66, 32]],
  [[30, 52, 22, 28], [82, 52, 90, 28]],
  [[34, 92, 34, 110], [84, 86, 96, 100]]
];
function dessinerArtilleur(pose, v, k = 1) {
  const c = toile(Math.round(112 * k), Math.round(160 * k)), x = c.getContext('2d'); x.scale(k, k); const ctx0 = x, peau = PEAUX[v % 3], veste = VESTES[v % 3], foul = FOULARDS[v % 3], cheveu = CHEVEUX[(v + 1) % 3];
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = ombre; x.lineWidth = 3;
  const bas = pose === 3 ? 0.78 : 1; // accroupi : tout est écrasé vers le sol
  x.translate(0, 154); x.scale(1, bas); x.translate(0, -154);
  const jambes = () => { x.fillStyle = '#efe8d4'; for (const dx of [-8, 8]) { x.beginPath(); x.roundRect(56 + dx - 7, 106, 14, 40, 5); x.fill(); x.stroke(); } x.fillStyle = '#2a1c12'; for (const dx of [-8, 8]) { x.beginPath(); x.roundRect(56 + dx - 9, 140, 18, 14, 4); x.fill(); x.stroke(); } };
  jambes();
  // buste
  x.fillStyle = veste; x.beginPath(); x.roundRect(36, 62, 40, 52, 11); x.fill(); x.stroke();
  x.fillStyle = '#d6a22a'; for (const yy of [74, 88, 102]) { x.beginPath(); x.arc(56, yy, 2.2, 0, TAU); x.fill(); }
  x.fillStyle = foul; x.beginPath(); x.roundRect(44, 56, 24, 9, 4); x.fill(); x.stroke();
  // bras
  const [L, R] = BRAS[pose];
  x.lineWidth = 11; x.strokeStyle = ombre; for (const b of [L, R]) { x.beginPath(); x.moveTo(b[0] < 56 ? 38 : 74, 70); x.lineTo(b[0], b[1]); x.lineTo(b[2], b[3]); x.stroke(); }
  x.lineWidth = 7; x.strokeStyle = veste; for (const b of [L, R]) { x.beginPath(); x.moveTo(b[0] < 56 ? 38 : 74, 70); x.lineTo(b[0], b[1]); x.lineTo(b[2], b[3]); x.stroke(); }
  x.strokeStyle = ombre; x.lineWidth = 3; x.fillStyle = peau; for (const b of [L, R]) { x.beginPath(); x.arc(b[2], b[3], 5.2, 0, TAU); x.fill(); x.stroke(); }
  // outils
  if (pose === 1 || pose === 2) { const a = pose === 1 ? [58, 82, 102, 80] : [18, 100, 90, 66]; x.strokeStyle = '#6a4a28'; x.lineWidth = 5; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[2], a[3]); x.stroke(); x.fillStyle = '#2a2a2e'; x.strokeStyle = ombre; x.lineWidth = 2.5; x.beginPath(); x.arc(a[2], a[3], 6.5, 0, TAU); x.fill(); x.stroke(); }
  if (pose === 5) { x.strokeStyle = '#6a4a28'; x.lineWidth = 4; x.beginPath(); x.moveTo(92, 92); x.lineTo(101, 114); x.stroke(); const g = x.createRadialGradient(101, 116, 0, 101, 116, 9); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.4, '#ffb030'); g.addColorStop(1, 'rgba(255,90,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(101, 116, 9, 0, TAU); x.fill(); }
  // tête, cheveux, visage simple
  x.lineWidth = 3; x.strokeStyle = ombre; x.fillStyle = cheveu; x.beginPath(); x.ellipse(56, 44, 17, 16, 0, 0, TAU); x.fill();
  x.fillStyle = peau; x.beginPath(); x.ellipse(56, 47, 14.5, 14, 0, 0, TAU); x.fill(); x.stroke();
  x.fillStyle = ombre; for (const dx of [-5.5, 5.5]) { x.beginPath(); x.arc(56 + dx, 46, pose === 4 ? 1.4 : 2.1, 0, TAU); x.fill(); }
  x.strokeStyle = ombre; x.lineWidth = 2; x.beginPath(); if (pose === 4) x.arc(56, 50, 5, 0.1, Math.PI - 0.1); else if (pose === 3) { x.moveTo(52, 55); x.lineTo(60, 55); } else x.arc(56, 52, 4, 0.2, Math.PI - 0.2); x.stroke();
  // tricorne
  x.fillStyle = '#17171c'; x.strokeStyle = ombre; x.lineWidth = 3; x.beginPath(); x.moveTo(26, 38); x.lineTo(56, 14); x.lineTo(86, 38); x.quadraticCurveTo(56, 29, 26, 38); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = '#d6a22a'; x.lineWidth = 2; x.beginPath(); x.moveTo(28, 38); x.quadraticCurveTo(56, 30, 84, 38); x.stroke();
  if (k > 1.2) { // éclairage de volume (profils élevés) : ombre côté mer, lumière chaude côté soleil, reflet de contour, ombre au sol
    x.save(); x.globalCompositeOperation = 'source-atop';
    let g = x.createLinearGradient(14, 0, 98, 0); g.addColorStop(0, 'rgba(255,238,200,.22)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,18,40,.34)'); x.fillStyle = g; x.fillRect(0, 0, 112, 160);
    g = x.createLinearGradient(0, 10, 0, 156); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); x.fillStyle = g; x.fillRect(0, 0, 112, 160);
    g = x.createRadialGradient(46, 46, 2, 50, 50, 22); g.addColorStop(0, 'rgba(255,230,200,.22)'); g.addColorStop(1, 'rgba(255,230,200,0)'); x.fillStyle = g; x.fillRect(20, 24, 70, 50);
    x.restore();
    x.save(); x.globalCompositeOperation = 'destination-over'; const o = x.createRadialGradient(56, 152, 2, 56, 152, 40); o.addColorStop(0, 'rgba(0,0,0,.42)'); o.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = o; x.save(); x.translate(56, 152); x.scale(1, 0.22); x.translate(-56, -152); x.fillRect(10, 100, 92, 100); x.restore(); x.restore();
  }
  return c;
}

function dessinerPaille(aile, plongeon) { // aile : -1 (haut) .. 1 (bas) ; vers la droite
  const c = toile(256, 128), x = c.getContext('2d'); x.translate(128, 64); x.lineJoin = x.lineCap = 'round';
  const blanc = '#fdfdfb', gris = '#c9ccd0';
  if (plongeon) x.rotate(0.2);
  // brins de queue (deux très longues plumes) : signe du paille-en-queue
  x.strokeStyle = blanc; x.lineWidth = 2.2; x.beginPath(); x.moveTo(-26, 3); x.quadraticCurveTo(-70, 5, -122, 11); x.moveTo(-26, 5); x.quadraticCurveTo(-64, 12, -112, 20); x.stroke();
  x.fillStyle = blanc; x.beginPath(); x.moveTo(-30, 2); x.lineTo(-44, 6); x.lineTo(-30, 8); x.fill();
  // aile arrière puis corps puis aile avant
  const ailePath = (dy, fill) => { const h = plongeon ? 0 : aile * -44; x.fillStyle = fill; x.strokeStyle = gris; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-6, 2 + dy); x.quadraticCurveTo(-18 + (plongeon ? -34 : 0), h * 0.8 + 2 * dy, plongeon ? -62 : -2, plongeon ? 8 : h + (aile > 0 ? 28 : 0)); x.quadraticCurveTo(plongeon ? -30 : 16, plongeon ? 6 : h * 0.3 + 4, 14, 4 + dy); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#1c1c20'; x.beginPath(); const px = plongeon ? -62 : -2, py = plongeon ? 8 : h + (aile > 0 ? 28 : 0); x.arc(px, py, 5, 0, TAU); x.fill(); };
  ailePath(-2, '#eceef0');
  x.fillStyle = blanc; x.strokeStyle = gris; x.beginPath(); x.ellipse(0, 4, 27, 8.5, 0, 0, TAU); x.fill(); x.stroke();
  x.beginPath(); x.arc(24, 1, 7.5, 0, TAU); x.fill();
  x.fillStyle = '#1c1c20'; x.beginPath(); x.ellipse(24, -1.5, 6, 2, 0, 0, TAU); x.fill();                       // bandeau noir sur l'œil
  x.fillStyle = '#f0a41c'; x.beginPath(); x.moveTo(30, 0); x.lineTo(45, 2); x.lineTo(30, 5); x.fill();         // bec jaune-orangé
  ailePath(2, blanc);
  return c;
}

function dessinerDauphin(gauche) {
  const c = toile(256, 112), x = c.getContext('2d'); if (gauche) { x.translate(256, 0); x.scale(-1, 1); }
  x.lineJoin = x.lineCap = 'round';
  const g = x.createLinearGradient(0, 22, 0, 84); g.addColorStop(0, '#3e4e5c'); g.addColorStop(0.5, '#7c8d99'); g.addColorStop(0.78, '#c9d3d8'); g.addColorStop(1, '#eef2f3');
  x.fillStyle = g; x.strokeStyle = '#1e2a33'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(252, 60);                                   // bout du long bec
  x.lineTo(222, 55); x.quadraticCurveTo(204, 40, 182, 34);           // front
  x.quadraticCurveTo(138, 22, 96, 36); x.quadraticCurveTo(60, 48, 34, 58);   // dos
  x.lineTo(14, 44); x.quadraticCurveTo(10, 56, 22, 62); x.quadraticCurveTo(10, 72, 14, 84); x.lineTo(36, 66); // queue et nageoire caudale
  x.quadraticCurveTo(72, 76, 108, 80); x.quadraticCurveTo(160, 84, 196, 72); x.lineTo(226, 64); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#3e4e5c'; x.beginPath(); x.moveTo(112, 30); x.quadraticCurveTo(122, 6, 140, 4); x.quadraticCurveTo(138, 18, 142, 30); x.closePath(); x.fill(); x.stroke(); // aileron dorsal triangulaire
  x.beginPath(); x.moveTo(168, 72); x.quadraticCurveTo(160, 92, 148, 98); x.quadraticCurveTo(158, 82, 150, 74); x.closePath(); x.fill(); x.stroke();             // nageoire pectorale courte
  x.fillStyle = '#111'; x.beginPath(); x.arc(204, 48, 2.6, 0, TAU); x.fill();
  return c;
}
function dessinerAileron() { const c = toile(64, 48), x = c.getContext('2d'); x.fillStyle = '#3e4e5c'; x.strokeStyle = '#1e2a33'; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(8, 40); x.quadraticCurveTo(22, 8, 40, 4); x.quadraticCurveTo(38, 22, 56, 40); x.closePath(); x.fill(); x.stroke(); return c; }
function dessinerPoisson() { const c = toile(48, 24), x = c.getContext('2d'); x.fillStyle = '#cfe3ee'; x.strokeStyle = '#4a6a7a'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(22, 12, 15, 6, 0, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.moveTo(8, 12); x.lineTo(1, 4); x.lineTo(1, 20); x.closePath(); x.fill(); x.stroke(); return c; }

export const dessins = { dessinerArtilleur, dessinerPaille, dessinerDauphin, dessinerAileron, dessinerPoisson };
// ------------------------------------------------------------------ module
/** C : { THREE, scene, rnd, clamp, W(), H(), geo, toW, pxW, ecran, part, PN, gerbe, sonPlouf, meteo, nuit(), etat(), canons(), navires(), ennemis(), fait(id, montrer), muet() } */
export function creerVivant(C) {
  const { THREE, scene, rnd, clamp } = C;
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; };
  const sprite = (map, ordre, centre) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false })); s.renderOrder = ordre; s.visible = false; if (centre) s.center.set(centre[0], centre[1]); scene.add(s); return s; };
  const place = (s, x, y, zw, w, h) => { s.position.copy(C.toW(x, y, zw)); const k = C.pxW(zw); s.scale.set(w * k, h * k, 1); };

  const S = { bruit: 0, equipe: [], dauphins: null, oiseau: null, nbFuites: 0, t: 0 };
  const jouer = () => ['menu', 'jeu', 'renforts', 'placement'].includes(C.etat());

  // ---------------------------------------------------------------- équipage
  const kArt = { eco: 1.5, equilibre: 2, eleve: 2.6, ultra: 3, auto: 2 }[(C.profil && C.profil()) || 'auto'] || 2;
  const texArt = [0, 1, 2].map(v => [0, 1, 2, 3, 4, 5].map(p => tex(dessinerArtilleur(p, v, kArt))));
  function creerServant(i) { const v = i % 3, s = sprite(texArt[v][0], 2.2, [0.5, 0]); return { i, v, spr: s, etat: 'veille', t: Math.random() * 5, x: 0, y: 0, vis: 0, abriT: 0, joieT: 0, face: 1, pose: 0, init: false }; }
  function majEquipe(dt) {
    const canons = C.canons(), W = C.W(), H = C.H(), hs = clamp(H * 0.155, 42, 112), ws = hs * 0.7, yb = C.geo.mur + Math.min(8, H * 0.012);
    while (S.equipe.length < canons.length) S.equipe.push(creerServant(S.equipe.length));
    while (S.equipe.length > canons.length) { const g = S.equipe.pop(); scene.remove(g.spr); g.spr.material.dispose(); }
    const ennemis = C.ennemis(), navires = C.navires().filter(s => s.etat === 'nav' && !s.ami);
    S.equipe.forEach((g, i) => {
      const c = canons[i], u = c.userData; g.t += dt;
      const cote = u.cx < W / 2 ? -1 : 1, bw = u.bw || H * 0.26;
      let cible = u.cx + cote * bw * 0.52, etat = 'veille';
      // danger : un boulet ennemi va tomber près de ce canon
      let danger = false; for (const b of ennemis) { const k = b.t / b.T; if (k > 0.42 && Math.abs(b.x1 - u.cx) < bw * 1.5) { danger = true; break; } }
      if (danger) g.abriT = 0.85; else g.abriT = Math.max(0, g.abriT - dt);
      g.joieT = Math.max(0, g.joieT - dt);
      if (u.detruit) etat = 'absent';
      else if (g.abriT > 0) etat = 'abri';
      else if (u.mT != null) etat = 'meche';
      else if (g.joieT > 0) etat = 'joie';
      else if (!u.prete && C.etat() === 'jeu') etat = 'charge';
      if (g.etat !== etat) { g.etat = etat; g.t = 0; }
      // position selon l'état : à la culasse pour la mèche, à l'écart pour s'abriter, hors écran quand le canon est détruit
      if (etat === 'meche') cible = u.cx + cote * bw * 0.34; else if (etat === 'abri') cible = u.cx + cote * bw * 0.95; else if (etat === 'charge') cible = u.cx + cote * bw * 0.44;
      if (etat === 'absent') cible = cote < 0 ? -ws : W + ws;
      cible = clamp(cible, etat === 'absent' ? -ws * 2 : 16, etat === 'absent' ? W + ws * 2 : W - 16);
      if (!g.init) { g.x = cible; g.init = true; }
      const vit = (etat === 'absent' || etat === 'abri' ? 5.5 : 2.6) * dt; const avant = g.x; g.x += (cible - g.x) * Math.min(1, vit);
      const marche = Math.abs(g.x - avant) / Math.max(dt, 1e-3) > 14;
      g.vis += ((etat === 'absent' && Math.abs(g.x - cible) < ws * 0.6 ? 0 : (C.etat() === 'fin' ? 0 : 1)) - g.vis) * Math.min(1, dt * 4);
      // pose
      let pose = 0, saut = 0, ecr = 1;
      if (etat === 'charge') { const cyc = Math.floor(g.t * 2.4) % 2; pose = u.rech > 0.86 ? 0 : (cyc ? 2 : 1); }
      else if (etat === 'meche') pose = 5; else if (etat === 'abri') pose = 3; else if (etat === 'joie') { pose = 4; saut = Math.abs(Math.sin(g.t * 9)) * hs * 0.3; }
      else if (etat === 'absent') pose = 0;
      if (marche && etat !== 'meche') saut = Math.max(saut, Math.abs(Math.sin(g.t * 14)) * hs * 0.06); // pas rapides
      if (C.meteo.pluie > 0.4 && (etat === 'veille' || etat === 'charge')) ecr = 0.94;                 // dos rond sous la pluie
      // regard : vers le canon quand il travaille, sinon vers le navire le plus proche
      let regard = -cote; if (etat === 'veille' && navires.length) { let m = null, md = 1e9; for (const s of navires) { const d = Math.abs(s.sx - g.x); if (d < md) { md = d; m = s; } } if (m) regard = m.sx >= g.x ? 1 : -1; }
      if (etat === 'absent') regard = cote;
      g.face += (regard - g.face) * Math.min(1, dt * 8);
      const spr = g.spr; spr.material.map = texArt[g.v][pose]; spr.material.opacity = clamp(g.vis, 0, 1);
      spr.material.rotation = clamp(C.meteo.vent, -1, 1) * 0.045 * (etat === 'abri' ? 0 : 1);
      const respire = etat === 'veille' ? Math.sin(g.t * 2.1 + g.i) * hs * 0.01 : 0;
      place(spr, g.x, yb - saut - respire, 0.7, ws * (Math.abs(g.face) < 0.2 ? 0.2 : g.face), hs * ecr);
      spr.visible = g.vis > 0.02;
    });
  }

  // ---------------------------------------------------------------- paille-en-queue
  // Oiseau 3D articulé (oiseau3d.js), éclairé par la scène ; le comportement reste une machine à états, le mouvement est physique.
  const rig = creerOiseau3D(THREE, { profil: (C.profil && C.profil()) || 'auto', petit: !!C.petit, ordre: 1.5 }); scene.add(rig.grp);
  const poissonSpr = sprite(tex(dessinerPoisson()), 1.6, [0.5, 0.5]);
  const O = S.oiseau = { spr: rig.grp, rig, etat: 'absent', prochain: 9, t: 0, dir: 1, x: 0, y: 0, y0: 0, vit: 0, sub: '', subT: 0, glisse: 0, dernierPlongeon: -99, poisson: 0, vuPlongeon: false, nbPlongeons: 0, px: 0, py: 0, vy: 0, vxs: 0, volee: 0, altT: 0 };
  function majOiseau(dt) {
    if (C.sansOiseau) { rig.grp.visible = false; O.etat = 'absent'; return; } // le paille-en-queue est retiré du jeu (demande du 5 déc. 2026)
    const W = C.W(), H = C.H(), geo = C.geo; if (!geo.hy) return; const o = O;
    const calme = C.meteo.orage < 0.55 && C.nuit() < 0.6;
    if (o.etat === 'absent') { rig.grp.visible = false; poissonSpr.visible = false; o.prochain -= dt; if (o.prochain <= 0 && calme && S.bruit < 0.3 && (C.etat() === 'jeu' || C.etat() === 'menu')) { Object.assign(o, { etat: 'vol', t: 0, dernierPlongeon: -99, dir: Math.random() < 0.5 ? 1 : -1, y0: geo.hy * rnd(0.3, 0.68), vit: W * rnd(0.055, 0.085), sub: '', glisse: 0, vy: 0, vxs: 0, altT: rnd(0, 6) }); o.vxs = o.dir * o.vit; o.x = o.dir > 0 ? -0.12 * W : 1.12 * W; o.y = o.y0; o.px = o.x; o.py = o.y; if (C.etat() === 'jeu') C.fait('paille', false); } return; }
    o.t += dt; let ech = 1, visible = true, mode = 'vol';
    // la peur : un coup de canon, le tonnerre ou une tempête qui monte font fuir l'oiseau
    if (o.etat !== 'fuite' && (S.bruit > 0.65 || !calme)) { o.etat = 'fuite'; o.t = 0; o.sub = ''; poissonSpr.visible = false; S.nbFuites++; if (Math.random() < 0.5) o.dir = -o.dir || 1; }
    if (o.etat === 'vol') {
      // vol : la vitesse respire (vent, battements), l'altitude suit une houle lente avec de l'inertie, le vol plané fait perdre un peu de hauteur
      o.glisse -= dt; if (o.glisse <= 0 && Math.random() < dt * 0.22) o.glisse = rnd(1.4, 3);
      o.altT += dt; const yT = o.y0 + Math.sin(o.altT * 0.9) * H * 0.016 + Math.sin(o.altT * 0.37 + 1.3) * H * 0.02 + (o.glisse > 0 ? H * 0.025 * Math.min(1, (3 - o.glisse) / 1.2) : 0);
      const cibleVx = o.dir * o.vit * (1 + 0.08 * Math.sin(o.altT * 1.7) + (o.glisse > 0 ? 0.06 : 0)); o.vxs += (cibleVx - o.vxs) * Math.min(1, dt * 1.2);
      o.vy += ((yT - o.y) * 2.6 - o.vy * 2.0) * dt; o.x += o.vxs * dt; o.y += o.vy * dt; mode = o.glisse > 0 ? 'plane' : 'vol';
      // plongeon de pêche : seulement quand tout est calme, au-dessus de la mer, pas trop souvent
      if (S.bruit < 0.12 && o.t - o.dernierPlongeon > 9 && o.x > 0.16 * W && o.x < 0.84 * W && (o.force || Math.random() < dt * 0.09)) { o.force = false; o.etat = 'plongeon'; o.sub = 'descente'; o.subT = 0; o.dernierPlongeon = o.t; o.yMer = geo.hy + rnd(8, Math.max(14, geo.k * 0.2)); o.yDebut = o.y; o.reussi = Math.random() < 0.55; }
      if (o.x < -0.2 * W || o.x > 1.2 * W) { o.etat = 'absent'; o.prochain = rnd(26, 50); }
    } else if (o.etat === 'plongeon') {
      o.subT += dt;
      if (o.sub === 'descente') { mode = 'plonge'; const k = clamp(o.subT / 0.85, 0, 1), e = k * k; o.x += o.dir * o.vit * 0.7 * dt; o.y = o.yDebut + (o.yMer - o.yDebut) * e; ech = 1 - 0.28 * e;
        if (k >= 1) { o.sub = 'sous'; o.subT = 0; C.gerbe(o.x, o.yMer, 0.34); if (!C.muet()) C.sonPlouf(0.22, 1.9); } }
      else if (o.sub === 'sous') { mode = 'plonge'; visible = false; o.x += o.dir * o.vit * 0.2 * dt; if (o.subT > 0.45) { o.sub = 'remonte'; o.subT = 0; o.nbPlongeons++; if (o.reussi) o.poisson = 1.8; C.gerbe(o.x, o.yMer, 0.26); if (!o.vuPlongeon && C.etat() === 'jeu') { o.vuPlongeon = true; C.fait('plongeon', true); } } }
      else { mode = 'remonte'; const k = clamp(o.subT / 1.1, 0, 1), e = 1 - (1 - k) * (1 - k); o.x += o.dir * o.vit * 1.1 * dt; o.y = o.yMer + (o.y0 - o.yMer) * e; if (k >= 1) { o.etat = 'vol'; o.glisse = 0; o.vy = 0; o.vxs = o.dir * o.vit; } }
    } else { // fuite : montée franche, battements rapides
      mode = 'fuite'; o.vxs += (o.dir * o.vit * 2.3 - o.vxs) * Math.min(1, dt * 2.5); o.vy += (-H * 0.09 - o.vy) * Math.min(1, dt * 1.6); o.x += o.vxs * dt; o.y += o.vy * dt;
      if (o.x < -0.2 * W || o.x > 1.2 * W || o.y < -0.1 * H) { o.etat = 'absent'; o.prochain = rnd(18, 34); }
    }
    if (o.poisson > 0) { o.poisson -= dt; }
    // mouvement réel : c'est lui qui pilote le tangage, la queue et le battement
    const ivx = (o.x - o.px) / Math.max(dt, 1e-3), ivy = (o.y - o.py) / Math.max(dt, 1e-3); o.px = o.x; o.py = o.y;
    const bodyPx = H * 0.088 * ech, zw = C.zCiel + 2.5, bob = rig.vie(dt, { vx: ivx, vy: ivy, dir: o.dir, mode, echelle: bodyPx });
    rig.eclairer(C.nuit(), C.meteo.orage); rig.poser(C.toW(o.x, o.y - bob * bodyPx, zw), bodyPx * C.pxW(zw));
    rig.grp.visible = visible && o.etat !== 'absent' && C.nuit() < 0.92;
    poissonSpr.visible = o.poisson > 0 && o.etat !== 'fuite' && visible; if (poissonSpr.visible) place(poissonSpr, o.x + o.dir * bodyPx * 0.78, o.y + bodyPx * 0.1, C.zCiel + 2.4, bodyPx * 0.5 * o.dir, bodyPx * 0.25);
  }

  // ---------------------------------------------------------------- dauphins à long bec
  const texD = [tex(dessinerDauphin(false)), tex(dessinerDauphin(true))], texAil = tex(dessinerAileron());
  const D = S.dauphins = { etat: 'absent', cd: 6, dir: 1, Z: 3, X: 0, vX: 0, membres: [], vu: false, t: 0, peur: 0, saute: 0 };
  const hostiles = () => C.navires().filter(s => s.etat === 'nav' && !s.ami).length;
  function creerMembre(k, n) { return { oz: (k - (n - 1) / 2) * 0.16 + rnd(-0.05, 0.05), ox: (k - (n - 1) / 2) * rnd(0.7, 1.1), spr: sprite(texD[0], 1.4, [0.5, 0.5]), ail: sprite(texAil, 1.3, [0.5, 0]), jt: -1, jd: 1, ah: 0, vrille: false, next: rnd(0.4, 2.2), x0: 0, y0: 0, dir: 1, tourne: 0 }; }
  const Lpx = Z => clamp(C.W() * 0.24 / Z, 30, 150);
  function lancerPod() {
    const W = C.W(); D.etat = 'nage'; D.t = 0; D.peur = 0; D.dir = Math.random() < 0.5 ? 1 : -1; D.Z = rnd(2.5, 4.2);
    const xm = (W / 2) / Math.max(1, C.geo.kx) * D.Z * 1.2; D.X = -D.dir * xm; D.vX = D.dir * (W * rnd(0.05, 0.075)) * D.Z / Math.max(1, C.geo.kx);
    const n = Math.floor(rnd(2, 4)); D.membres.forEach(m => { scene.remove(m.spr); scene.remove(m.ail); m.spr.material.dispose(); m.ail.material.dispose(); }); D.membres = []; for (let k = 0; k < n; k++) D.membres.push(creerMembre(k, n));
    if (!D.vu && C.etat() === 'jeu') { D.vu = true; C.fait('dauphin', true); }
  }
  function finPod(cd) { D.etat = 'absent'; D.cd = cd; D.membres.forEach(m => { m.spr.visible = false; m.ail.visible = false; }); }
  function majDauphins(dt) {
    const W = C.W(), H = C.H(), geo = C.geo; if (!geo.hy) return;
    const calme = C.meteo.orage < 0.3 && C.meteo.houle < 0.7 && C.nuit() < 0.65;
    if (D.etat === 'absent') { D.cd -= dt; if (D.cd <= 0 && calme && S.bruit < 0.15 && ((C.etat() === 'menu') || (C.etat() === 'jeu' && hostiles() === 0))) lancerPod(); return; }
    D.t += dt;
    if (D.etat === 'nage') { if (S.bruit > 0.5 || !calme) D.peur += dt * 4; else if (hostiles() > 0) D.peur += dt * 1.3; else D.peur = Math.max(0, D.peur - dt); if (D.peur > 0.9 || (C.etat() !== 'jeu' && C.etat() !== 'menu' && C.etat() !== 'renforts')) { D.etat = 'fuite'; D.t = 0; D.membres.forEach(m => { if (m.jt < 0) m.next = rnd(0.02, 0.35); }); } }
    D.X += D.vX * dt * (D.etat === 'fuite' ? 2.4 : 1);
    const xm = (W / 2) / Math.max(1, geo.kx) * D.Z * 1.3; if (Math.abs(D.X) > xm) { finPod(rnd(22, 42)); return; }
    if (D.etat === 'fuite' && D.t > 3.2 && D.membres.every(m => m.jt < 0)) { finPod(rnd(14, 26)); return; }
    const L = Lpx(D.Z);
    for (const m of D.membres) {
      const base = C.ecran(D.X + m.ox * D.Z * 0.12, D.Z + m.oz); let sx = base.x, sy = base.y;
      if (m.jt < 0) {
        m.next -= dt; const nager = D.etat === 'nage';
        // aileron qui fend l'eau, avec un sillage
        m.ail.visible = true; place(m.ail, sx, sy + L * 0.04, 0.5, L * 0.3 * D.dir, L * 0.22); m.ail.material.opacity = D.etat === 'fuite' ? 0.0 : 0.95;
        if (nager && Math.random() < dt * 5) C.part(C.PN, { x: sx - D.dir * L * 0.12, y: sy + L * 0.06, vx: -D.dir * rnd(6, 16), vy: rnd(-3, 3), fr: 0.5, vie: 0.7, s0: L * 0.08, s1: L * 0.22, r: 0.92, g: 0.98, b: 1, a: 0.5, z: 0.9 });
        m.spr.visible = false;
        if (m.next <= 0) { m.jt = 0; m.jd = rnd(0.85, 1.2); m.ah = H * rnd(0.065, 0.11) * clamp(3 / D.Z, 0.7, 1.3); m.vrille = Math.random() < 0.45; m.x0 = sx; m.y0 = sy; m.dir = D.dir; m.tourne = rnd(1, 2.5); m.ail.visible = false; D.saute++; C.gerbe(sx, sy, 0.3 * L / 60); if (!C.muet() && Math.random() < 0.6) C.sonPlouf(0.14, 1.5); }
      } else {
        m.jt += dt; const u = clamp(m.jt / m.jd, 0, 1), dx = m.dir * L * 1.25 * u;
        const x = m.x0 + dx + D.vX * 0, y = m.y0 - m.ah * 4 * u * (1 - u);
        const dyUp = m.ah * 4 * (1 - 2 * u) / m.jd, dxs = Math.abs(L * 1.25 / m.jd) + 1e-3;
        m.spr.material.map = texD[m.dir > 0 ? 0 : 1]; m.spr.material.rotation = Math.atan2(dyUp * m.dir, dxs) * 0.9;
        const tw = m.vrille ? 0.35 + 0.65 * Math.abs(Math.cos(u * Math.PI * m.tourne)) : 1;  // le dauphin à long bec tourne sur lui-même en l'air
        place(m.spr, x, y, 0.5, L * tw * m.dir, L * 0.44); m.spr.visible = true; m.spr.material.opacity = 1;
        if (u >= 1) { m.jt = -1; m.next = D.etat === 'fuite' ? 99 : rnd(1.2, 3.2); C.gerbe(x, m.y0, 0.34 * L / 60); if (!C.muet() && Math.random() < 0.6) C.sonPlouf(0.16, 1.4); m.spr.visible = false; }
      }
    }
  }

  // ---------------------------------------------------------------- API
  function maj(dt) {
    S.t += dt; S.bruit = Math.max(0, S.bruit - dt * 0.35);
    try { majEquipe(dt); majOiseau(dt); majDauphins(dt); } catch (e) { if (!S.err) { S.err = e; console.warn('[KwVivant]', e); } }
  }
  function evt(type, d) {
    d = d || {};
    if (type === 'tir') S.bruit = Math.min(1.5, S.bruit + 0.8);
    else if (type === 'tonnerre') S.bruit = Math.min(1.5, S.bruit + 1);
    else if (type === 'impact') { S.bruit = Math.min(1.5, S.bruit + 0.35); const m = D.membres[0]; if (D.etat === 'nage' && d.y != null && Math.abs(d.x - C.ecran(D.X, D.Z).x) < C.W() * 0.3) D.peur += 1; }
    else if (type === 'coule') { S.bruit = Math.min(1.5, S.bruit + 0.5); S.equipe.forEach(g => { if (g.etat !== 'abri' && g.etat !== 'absent') g.joieT = 1.5 + Math.random() * 0.4; }); }
    else if (type === 'canonDetruit') S.bruit = Math.min(1.5, S.bruit + 1);
  }
  function reset() { S.bruit = 0; S.equipe.forEach(g => { g.init = false; g.vis = 0; g.joieT = 0; g.abriT = 0; }); }
  function etatInterne() { return { equipe: S.equipe.map(g => g.etat), vis: S.equipe.map(g => +g.vis.toFixed(2)), oiseau: O.etat, aile: O.rig.etat(), oiseauSub: O.sub, plongeons: O.nbPlongeons, fuites: S.nbFuites, dauphins: D.etat, membres: D.membres.length, sauts: D.saute, bruit: +S.bruit.toFixed(2) }; }
  const test = { forcerOiseau() { O.prochain = 0; }, forcerDauphins() { D.cd = 0; }, plongeon() { O.dernierPlongeon = -99; O.force = true; }, get oiseau() { return O; }, get dauphins() { return D; } };
  // Précompilation : rend visibles un instant les objets cachés (oiseau, dauphin) et envoie les textures au GPU, puis les recache
  function prechauffer(renderer, fin) { if (fin) { rig.grp.visible = false; return; } rig.grp.visible = true; try { for (const v of texArt) for (const t of v) renderer.initTexture(t); } catch (e) {} }
  return { maj, evt, reset, etat: etatInterne, test, prechauffer };
}
