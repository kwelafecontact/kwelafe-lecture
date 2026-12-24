// Fèrm Péi : les lieux du village d'autrefois (église, mosquée, temple tamoul, boutique chinoise, vouve, fumoir, cultures vivrières).
// Chaque fonction dessine à partir du point (0,0) = centre du bas du bâtiment.
import * as BAP from './batiments-photo.js';
const hz = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const ombre = (c, w) => { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 4, w, 12, 0, 0, 7); c.fill(); };
const arche = (c, x, y, w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y); c.closePath(); c.fill(); };

// ------------------------------------------------------------------ l'église : nef, clocher carré, flèche et cloche
export const EGLISE = { x: 800, y: 312, w: 190 };
export function dessinerEglise(c, t, sonne) {
  if (BAP.batiment(c, 'eglise', t)) return;
  ombre(c, 120);
  const mur = '#f1e8d2', ombr = '#d8cba8', toit = '#b2543a', pierre = '#a89a7a';
  // ailes basses
  for (const s of [-1, 1]) { c.fillStyle = mur; c.fillRect(s > 0 ? 62 : -102, -46, 40, 46); c.fillStyle = toit; c.beginPath(); c.moveTo(s > 0 ? 58 : -106, -46); c.lineTo(s > 0 ? 82 : -82, -64); c.lineTo(s > 0 ? 106 : -58, -46); c.closePath(); c.fill(); arche(c, s > 0 ? 82 : -82, -6, 12, 26, '#3a6a8a'); }
  // nef et façade
  c.fillStyle = ombr; c.fillRect(-64, -88, 128, 88); c.fillStyle = mur; c.fillRect(-60, -86, 120, 86);
  c.fillStyle = toit; c.beginPath(); c.moveTo(-72, -86); c.lineTo(0, -128); c.lineTo(72, -86); c.closePath(); c.fill(); c.strokeStyle = '#7a3220'; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(-70 + k * 24, -88); c.lineTo(-62 + k * 22, -86); c.stroke(); }
  // clocher carré au centre
  c.fillStyle = ombr; c.fillRect(-23, -170, 46, 90); c.fillStyle = mur; c.fillRect(-21, -170, 42, 88);
  c.strokeStyle = pierre; c.lineWidth = 2; c.strokeRect(-21, -170, 42, 88); c.fillStyle = pierre; c.fillRect(-25, -112, 50, 4); c.fillRect(-25, -172, 50, 5);
  // baie de la cloche et cloche qui balance
  arche(c, 0, -134, 24, 40, '#2a2018'); c.save(); c.translate(0, -154); c.rotate(sonne ? Math.sin(t * 9) * 0.42 : 0); c.fillStyle = '#d8a820'; c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(-9, 12, -10, 22); c.lineTo(10, 22); c.quadraticCurveTo(9, 12, 3, 0); c.closePath(); c.fill(); c.fillStyle = '#7a5a10'; c.beginPath(); c.arc(0, 24, 2.4, 0, 7); c.fill(); c.restore();
  c.fillStyle = '#5a5a62'; for (let k = 0; k < 4; k++) c.fillRect(-9 + k * 6, -150, 1.6, 30);   // abat-sons
  // flèche, croix, coq
  c.fillStyle = '#6a7a8a'; c.beginPath(); c.moveTo(-26, -172); c.lineTo(0, -228); c.lineTo(26, -172); c.closePath(); c.fill(); c.strokeStyle = '#4a5a6a'; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = '#7e8e9e'; c.beginPath(); c.moveTo(0, -228); c.lineTo(26, -172); c.lineTo(8, -172); c.closePath(); c.fill();
  c.strokeStyle = '#e0c040'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -228); c.lineTo(0, -246); c.moveTo(-6, -239); c.lineTo(6, -239); c.stroke();
  // porte, rosace, vitraux, escalier
  c.fillStyle = pierre; arche(c, 0, 0, 34, 56, pierre); arche(c, 0, 0, 28, 52, '#6a3a1c'); c.strokeStyle = '#3a200c'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -52); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#e8c04a'; c.fillRect(-4, -26, 2, 3); c.fillRect(2, -26, 2, 3);
  c.fillStyle = '#e8e0cc'; c.beginPath(); c.arc(0, -72, 11, 0, 7); c.fill(); c.strokeStyle = pierre; c.lineWidth = 2; c.stroke(); for (let k = 0; k < 8; k++) { c.fillStyle = ['#c83a3a', '#2a6ab8', '#e8c030', '#2a9a5a'][k % 4]; c.beginPath(); c.moveTo(0, -72); c.arc(0, -72, 9, k * 0.785, (k + 1) * 0.785); c.closePath(); c.fill(); }
  for (const s of [-1, 1]) { arche(c, s * 40, -14, 14, 44, pierre); arche(c, s * 40, -15, 10, 40, '#4a8ac8'); c.fillStyle = '#e8c030'; c.fillRect(s * 40 - 1, -50, 2, 34); c.fillStyle = '#c83a3a'; c.fillRect(s * 40 - 5, -36, 4, 6); }
  c.fillStyle = '#c8c0a8'; for (let k = 0; k < 3; k++) c.fillRect(-26 - k * 5, -k * 4 - 0.01 + 0, 52 + k * 10, 4 + 0);
  // croix du fronton + ciel de jardin
  c.fillStyle = '#4a9a3a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 108, -6, 9, 0, 7); c.fill(); }
}

// ------------------------------------------------------------------ la mosquée : salle de prière, dôme, croissant et un minaret
export const MOSQUEE = { x: 2250, y: 312, w: 190 };
export function dessinerMosquee(c, t, priere) {
  if (BAP.batiment(c, 'mosquee', t)) return;
  ombre(c, 120);
  const blanc = '#f8f4ea', om = '#ddd6c2', vert = '#1f8a5a', or = '#e0b030';
  // minaret (à droite)
  const mx = 88; c.fillStyle = om; c.fillRect(mx - 14, -176, 28, 176); c.fillStyle = blanc; c.fillRect(mx - 12, -176, 24, 176);
  for (const y of [-60, -110]) { c.fillStyle = vert; c.fillRect(mx - 18, y, 36, 5); c.fillStyle = om; c.fillRect(mx - 16, y + 5, 32, 3); }
  for (const y of [-34, -84, -140]) { arche(c, mx, y + 18, 8, 22, '#1a4a3a'); }
  c.fillStyle = vert; c.beginPath(); c.moveTo(mx - 15, -176); c.quadraticCurveTo(mx - 15, -206, mx, -214); c.quadraticCurveTo(mx + 15, -206, mx + 15, -176); c.closePath(); c.fill();
  c.strokeStyle = or; c.lineWidth = 2.4; c.beginPath(); c.moveTo(mx, -214); c.lineTo(mx, -226); c.stroke(); c.beginPath(); c.arc(mx + 1, -232, 6, 0.9, 5.4); c.stroke(); c.fillStyle = or; c.beginPath(); c.arc(mx + 4, -232, 1.6, 0, 7); c.fill();
  // salle principale
  c.fillStyle = om; c.fillRect(-84, -78, 158, 78); c.fillStyle = blanc; c.fillRect(-80, -76, 150, 76);
  c.fillStyle = vert; c.fillRect(-84, -80, 158, 6); c.fillRect(-84, -8, 158, 8);
  // dôme central et petits dômes
  const dome = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - r, y); c.bezierCurveTo(x - r, y - r * 1.5, x - r * 0.3, y - r * 1.55, x, y - r * 1.9); c.bezierCurveTo(x + r * 0.3, y - r * 1.55, x + r, y - r * 1.5, x + r, y); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1.2; c.stroke(); };
  c.fillStyle = om; c.fillRect(-34, -100, 68, 24); c.fillStyle = blanc; c.fillRect(-32, -100, 64, 24);
  dome(0, -100, 36, vert); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-12, -128, 7, 16, 0.4, 0, 7); c.fill();
  c.strokeStyle = or; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -168); c.lineTo(0, -182); c.stroke(); c.beginPath(); c.arc(1, -188, 6, 0.9, 5.4); c.stroke();
  for (const s of [-1, 1]) dome(s * 58, -78, 15, '#2a9a6a');
  // portail en arc outrepassé et fenêtres
  c.fillStyle = om; arche(c, 0, 0, 36, 62, om); arche(c, 0, 0, 30, 58, '#1a5a40'); c.fillStyle = or; c.fillRect(-1, -52, 2, 52);
  c.strokeStyle = or; c.lineWidth = 1.2; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(0, -40 + k * 5, 10 - k, 0, Math.PI); c.stroke(); }
  for (const x of [-62, -40, 40, 60]) { arche(c, x, -18, 12, 38, om); arche(c, x, -18, 9, 35, '#2a8a8a'); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - 3, -46, 2, 20); }
  // muret d'enceinte avec arcatures et tapis de prière visible à la prière
  c.fillStyle = om; c.fillRect(-110, -20, 22, 20); c.fillStyle = blanc; c.fillRect(-108, -18, 18, 18);
  if (priere) { c.fillStyle = '#9a2a3a'; for (let k = 0; k < 5; k++) c.fillRect(-60 + k * 24, 6, 14, 5); }
}

// ------------------------------------------------------------------ le temple tamoul (kovil) : gopuram, mur à rayures, mât, lampes
export const TEMPLE = { x: 3000, y: 312, w: 190 };
export function dessinerTemple(c, t, fete) {
  if (BAP.batiment(c, 'temple', t)) return;
  ombre(c, 120);
  // mur d'enceinte rouge et blanc
  for (let k = 0; k < 14; k++) { c.fillStyle = k % 2 ? '#f6f0e0' : '#c8402a'; c.fillRect(-100 + k * 14.3, -34, 14.3, 34); }
  c.fillStyle = '#e8b030'; c.fillRect(-102, -38, 204, 5); c.fillStyle = '#b02a1a'; c.fillRect(-102, -34, 204, 3);
  for (let k = -3; k <= 3; k++) { c.fillStyle = '#e8b030'; c.beginPath(); c.arc(k * 28, -41, 5, Math.PI, 0); c.fill(); }   // frise de petits dômes
  // gopuram : étages de plus en plus étroits, colorés, couverts de statuettes
  const couleurs = ['#d8402a', '#e8a020', '#2a8ab8', '#3a9a4a', '#c8408a', '#e8c030', '#d8402a'];
  let y = -34, w = 92;
  c.fillStyle = '#e8d8b0'; c.fillRect(-w / 2 - 6, y - 40, w + 12, 40);
  arche(c, 0, y, 28, 36, '#3a1a0a'); c.fillStyle = '#e8b030'; c.fillRect(-16, y - 40, 32, 4);
  for (const s of [-1, 1]) { c.fillStyle = '#c8402a'; c.fillRect(s * 28 - 4, y - 34, 8, 34); c.fillStyle = '#e8b030'; c.fillRect(s * 28 - 5, y - 36, 10, 3); }   // piliers de l'entrée
  y -= 40;
  for (let k = 0; k < 6; k++) {
    const h = 24 - k, w2 = w - k * 12;
    c.fillStyle = couleurs[k]; c.beginPath(); c.moveTo(-w2 / 2 - 4, y); c.lineTo(-w2 / 2 + 3, y - h); c.lineTo(w2 / 2 - 3, y - h); c.lineTo(w2 / 2 + 4, y); c.closePath(); c.fill();
    c.fillStyle = '#e8d8b0'; c.fillRect(-w2 / 2 - 5, y - 3, w2 + 10, 4); c.fillStyle = '#b03a1a'; c.fillRect(-w2 / 2, y - h - 2, w2, 3);
    for (let m = 0; m < Math.floor(w2 / 11); m++) { const sx = -w2 / 2 + 6 + m * 11; c.fillStyle = (m + k) % 2 ? '#fff6d0' : '#3a1a3a'; c.beginPath(); c.arc(sx, y - h / 2 - 1, 3.1, 0, 7); c.fill(); c.fillRect(sx - 1.4, y - h / 2 + 2, 2.8, 5); }   // dieux et déesses sculptés
    y -= h + 2;
  }
  // toit en berceau et kalasha dorés
  c.fillStyle = '#d8402a'; c.beginPath(); c.moveTo(-26, y); c.quadraticCurveTo(0, y - 24, 26, y); c.closePath(); c.fill();
  for (const x of [-18, 0, 18]) { c.fillStyle = '#e8b030'; c.beginPath(); c.ellipse(x, y - 8 - (x === 0 ? 6 : 0), 4, 5.6, 0, 0, 7); c.fill(); c.fillRect(x - 0.8, y - 20 - (x === 0 ? 6 : 0), 1.6, 8); }
  // mât du drapeau (dwajasthambam) et petit sanctuaire
  c.strokeStyle = '#e8b030'; c.lineWidth = 4; c.beginPath(); c.moveTo(-132, 0); c.lineTo(-132, -118); c.stroke(); c.fillStyle = '#e8b030'; c.beginPath(); c.arc(-132, -120, 5, 0, 7); c.fill();
  c.fillStyle = '#d8302a'; c.beginPath(); c.moveTo(-132, -112); const fl = Math.sin(t * 4) * 4; c.quadraticCurveTo(-120, -112 + fl, -108, -106 + fl); c.lineTo(-132, -96); c.closePath(); c.fill();
  c.fillStyle = '#f6f0e0'; c.fillRect(112, -42, 36, 42); c.fillStyle = '#c8402a'; c.beginPath(); c.moveTo(108, -42); c.lineTo(130, -62); c.lineTo(152, -42); c.closePath(); c.fill(); c.fillStyle = '#e8b030'; c.beginPath(); c.arc(130, -66, 3.6, 0, 7); c.fill();
  arche(c, 130, 0, 14, 26, '#3a1a0a');
  // lampes à huile et guirlandes de fleurs de bienvenue
  for (const x of [-46, 46]) { c.fillStyle = '#e8b030'; c.fillRect(x - 3, -9, 6, 9); const f = fete ? 1 : 0.55 + 0.25 * Math.sin(t * 9 + x); c.fillStyle = `rgba(255,200,60,${f})`; c.beginPath(); c.ellipse(x, -13, 2.6, 5 * f + 2, 0, 0, 7); c.fill(); }
  c.strokeStyle = '#f0a020'; c.lineWidth = 3; c.beginPath(); c.moveTo(-16, -34); c.quadraticCurveTo(0, -22, 16, -34); c.stroke(); for (let k = 0; k < 7; k++) { c.fillStyle = k % 2 ? '#ff8a20' : '#ffd030'; c.beginPath(); c.arc(-14 + k * 4.7, -28 - Math.sin(k / 6 * 3.14) * -4, 2.2, 0, 7); c.fill(); }
}

// ------------------------------------------------------------------ la boutique chinoise (boutik shinoi) et son tableau de prix
export const BOUTIQUE = { x: 1500, y: 570 };
function ardoise(c, prix, ouvert) {
  c.fillStyle = '#3a2a1a'; c.fillRect(92, -62, 4, 62); c.fillStyle = '#2a3a30'; rr(c, 96, -66, 70, 52, 4); c.fill(); c.strokeStyle = '#c8a060'; c.lineWidth = 2.2; c.stroke();
  c.fillStyle = '#f6f0d8'; c.font = '700 9.4px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; const L = [['Luil', prix.luil], ['Farine', prix.farine], ['Riz', prix.ris], ['Sik', prix.sik]]; L.forEach(([n, p], k) => { c.fillText(n + ' ' + p + ' ☆', 102, -56 + k * 11.5); });
}
export function dessinerBoutique(c, t, prix, ouvert) {
  if (BAP.batiment(c, 'boutique', t)) { BAP.ecriteau(c, 'BOUTIK SHINOI', -6, 40, ouvert ? 'OUVERT' : 'FERMÉ', ouvert); c.save(); c.translate(-8, 62); ardoise(c, prix, ouvert); c.restore(); return; }
  ombre(c, 100);
  c.fillStyle = '#8a5a30'; c.fillRect(-84, -78, 168, 78); c.fillStyle = '#2e6a4a'; c.fillRect(-80, -74, 160, 70);
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1; for (let k = 0; k < 14; k++) { c.beginPath(); c.moveTo(-80 + k * 11.5, -74); c.lineTo(-80 + k * 11.5, -4); c.stroke(); }
  // toit en tôle et enseigne
  c.fillStyle = '#8a929a'; c.beginPath(); c.moveTo(-98, -78); c.lineTo(-70, -108); c.lineTo(70, -108); c.lineTo(98, -78); c.closePath(); c.fill(); c.strokeStyle = '#5a626a'; c.lineWidth = 1.2; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(-90 + k * 20, -80); c.lineTo(-66 + k * 16, -108); c.stroke(); }
  c.fillStyle = '#c8302a'; rr(c, -62, -100, 124, 22, 5); c.fill(); c.strokeStyle = '#e8c040'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#ffe070'; c.font = '700 14px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BOUTIK SHINOI', 0, -89);
  // lanternes rouges
  for (const x of [-72, 72]) { c.strokeStyle = '#4a2a10'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, -78); c.lineTo(x, -70); c.stroke(); c.fillStyle = '#d82a2a'; c.beginPath(); c.ellipse(x, -60, 8, 10, 0, 0, 7); c.fill(); c.fillStyle = '#e8c040'; c.fillRect(x - 4, -71, 8, 2.4); c.fillRect(x - 4, -50, 8, 2.4); c.strokeStyle = '#e8c040'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, -49); c.lineTo(x, -40); c.stroke(); }
  // comptoir ouvert, volets, étagères et marchandises
  c.fillStyle = ouvert ? '#3a2410' : '#5a3a1c'; c.fillRect(-48, -64, 96, 46);
  if (ouvert) { c.fillStyle = '#6a4a28'; c.fillRect(-46, -52, 92, 3); c.fillRect(-46, -36, 92, 3); for (let k = 0; k < 6; k++) { c.fillStyle = ['#e8c030', '#f0e8d0', '#c8402a', '#4a9a3a', '#e8a040', '#2a6ab8'][k]; c.fillRect(-42 + k * 14, -62 + (k % 2) * 2, 7, 10 - (k % 2) * 2); c.fillRect(-40 + k * 14, -48, 9, 12); } }
  else { c.fillStyle = '#7a5a30'; c.fillRect(-48, -64, 96, 46); c.strokeStyle = '#4a3220'; for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(-48, -62 + k * 6); c.lineTo(48, -62 + k * 6); c.stroke(); } }
  c.fillStyle = '#b07a3a'; c.fillRect(-52, -20, 104, 6); c.fillStyle = '#7a4a22'; c.fillRect(-50, -14, 100, 14);
  // sacs de riz et de farine, bouteilles d'huile
  for (const [x, col] of [[-74, '#f2e8c8'], [-62, '#e8d8a8']]) { c.fillStyle = col; rr(c, x - 7, -24, 14, 24, 4); c.fill(); c.strokeStyle = '#8a7a50'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#c8402a'; c.fillRect(x - 5, -15, 10, 3); }
  for (const x of [62, 70, 78]) { c.fillStyle = 'rgba(232,190,60,.95)'; rr(c, x - 3, -22, 6, 16, 2); c.fill(); c.fillRect(x - 1.4, -27, 2.8, 6); c.fillStyle = '#fff6c0'; c.fillRect(x - 2, -17, 4, 4); }
  // ardoise des prix
  c.fillStyle = '#3a2a1a'; c.fillRect(92, -62, 4, 62); c.fillStyle = '#2a3a30'; rr(c, 96, -66, 70, 52, 4); c.fill(); c.strokeStyle = '#c8a060'; c.lineWidth = 2.2; c.stroke();
  c.fillStyle = '#f6f0d8'; c.font = '700 9.4px system-ui,sans-serif'; c.textAlign = 'left'; const L = [['Luil', prix.luil], ['Farine', prix.farine], ['Riz', prix.ris], ['Sik', prix.sik]]; L.forEach(([n, p], k) => { c.fillText(n + ' ' + p + ' ☆', 102, -56 + k * 11.5); });
  c.fillStyle = ouvert ? '#7aea8a' : '#ea8a7a'; c.font = '700 9px system-ui,sans-serif'; c.fillText(ouvert ? 'OUVERT' : 'FERMÉ', 102, -10);
}

// ------------------------------------------------------------------ la vouve : nasse artisanale réunionnaise posée dans un canal de rivière
export function dessinerVouve(c, x, y, t, etat) {   // etat : 0 posée, 1 des bichiques dans la nasse
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(80,140,170,.35)'; c.beginPath(); c.ellipse(0, 2, 36, 8, 0, 0, 7); c.fill();
  c.strokeStyle = '#6a4a22'; c.lineWidth = 2.6; for (const dx of [-30, 30]) { c.beginPath(); c.moveTo(dx, 6); c.lineTo(dx + 1, -26); c.stroke(); }   // piquets de bois plantés dans le canal
  // cône de filet fin : gueule large tournée vers le courant, queue étroite attachée
  const gx = -26, qx = 30;
  c.fillStyle = 'rgba(235,235,215,.35)'; c.beginPath(); c.moveTo(gx, -16); c.lineTo(qx, -7); c.lineTo(qx, -1); c.lineTo(gx, 4); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(70,60,40,.75)'; c.lineWidth = 1; for (let k = 0; k <= 5; k++) { const u = k / 5, x2 = gx + (qx - gx) * u, h1 = -16 + 9 * u, h2 = 4 - 5 * u; c.beginPath(); c.ellipse(x2, (h1 + h2) / 2, 2 + 2 * (1 - u), Math.abs(h2 - h1) / 2, 0, 0, 7); c.stroke(); }
  for (let k = 0; k <= 6; k++) { const v = k / 6; c.beginPath(); c.moveTo(gx, -16 + 20 * v); c.lineTo(qx, -7 + 6 * v); c.stroke(); }
  c.strokeStyle = '#a07a3a'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(gx, -6, 4.5, 10, 0, 0, 7); c.stroke();   // cerceau d'entrée en bambou
  c.fillStyle = '#8a6a3a'; c.fillRect(qx - 2, -9, 5, 10);   // fond noué
  if (etat) { c.fillStyle = 'rgba(235,245,250,.95)'; for (let k = 0; k < 12; k++) c.fillRect(8 + hz(k, 3) * 18, -8 + hz(k, 7) * 7, 2, 1); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.beginPath(); c.ellipse(-22, 6, 10 + (t * 6 % 8), 3 + (t * 2 % 3), 0, 0, 7); c.stroke();
  c.restore();
}

// ------------------------------------------------------------------ le fumoir de l'arrière-cour : boucané et saucisses fumées
export function dessinerFumoir(c, t, fume) {
  if (BAP.batiment(c, 'fumoir', t, { actif: fume })) { if (fume) { const f = .6 + .4 * Math.sin(t * 9) * Math.sin(t * 5.3), g = c.createRadialGradient(-6, -16, 1, -6, -16, 22); g.addColorStop(0, `rgba(255,150,50,${.55 * f})`); g.addColorStop(1, 'rgba(255,110,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(-6, -16, 22, 0, 7); c.fill(); } return; }
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 3, 24, 6, 0, 0, 7); c.fill();
  c.fillStyle = '#6a4a28'; c.fillRect(-18, -46, 36, 46); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(-18 + k * 6, -46); c.lineTo(-18 + k * 6, 0); c.stroke(); }
  c.fillStyle = '#8a929a'; c.beginPath(); c.moveTo(-23, -46); c.lineTo(0, -62); c.lineTo(23, -46); c.closePath(); c.fill();
  c.fillStyle = '#1e140c'; c.fillRect(-11, -38, 22, 32);          // ouverture
  c.strokeStyle = '#5a3a1a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-11, -36); c.lineTo(11, -36); c.stroke();
  for (let k = 0; k < 3; k++) { c.fillStyle = '#7a2a1a'; c.beginPath(); c.ellipse(-7 + k * 7, -26, 2.6, 7, 0, 0, 7); c.fill(); }          // boucané et saucisses suspendues
  c.strokeStyle = '#8a3a22'; c.lineWidth = 2.6; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(-8 + k * 14, -34); c.quadraticCurveTo(-4 + k * 14, -18, -9 + k * 14, -12); c.stroke(); }
  const n = fume ? 7 : 2; for (let k = 0; k < n; k++) { const a = ((t * 0.45 + k / n) % 1); c.globalAlpha = (1 - a) * (fume ? 0.55 : 0.2); c.fillStyle = '#c8c8c8'; c.beginPath(); c.arc(Math.sin(t * 1.3 + k * 2) * 7 + a * 10, -66 - a * 56, 5 + a * 10, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (fume) { c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(0, -14 - Math.sin(t * 12) * 3, 6, -4); c.fill(); }
}

// ------------------------------------------------------------------ cultures vivrières dessinées dans le fond : maïs, patate douce, chouchou
export function dessinerChampVivrier(c, nom, x0, y0, x1, y1) {
  c.save(); c.beginPath(); c.rect(x0, y0 - 40, x1 - x0, y1 - y0 + 50); c.clip();
  c.fillStyle = '#6a4a2c'; rr(c, x0, y0, x1 - x0, y1 - y0, 14); c.fill(); c.fillStyle = '#5a3c22'; for (let r = 0; r < Math.floor((y1 - y0) / 16); r++) c.fillRect(x0 + 6, y0 + 8 + r * 16, x1 - x0 - 12, 5);
  const rangs = Math.floor((y1 - y0) / 30);
  if (nom === 'mais') {
    for (let r = 0; r < rangs; r++) for (let k = 0; k < Math.floor((x1 - x0) / 18); k++) { const x = x0 + 14 + k * 18 + hz(k, r) * 4, y = y0 + 26 + r * 30, h = 34 + hz(r, k) * 10;
      c.strokeStyle = '#4a8a2a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
      c.strokeStyle = '#5aa030'; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y - h * 0.4); c.quadraticCurveTo(x + s * 12, y - h * 0.6, x + s * 16, y - h * 0.3); c.stroke(); c.beginPath(); c.moveTo(x, y - h * 0.65); c.quadraticCurveTo(x + s * 9, y - h * 0.9, x + s * 13, y - h * 0.7); c.stroke(); }
      c.strokeStyle = '#c8a840'; c.lineWidth = 1.4; for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + q * 3, y - h - 8); c.stroke(); }
      c.fillStyle = '#e8c840'; c.beginPath(); c.ellipse(x + 3, y - h * 0.55, 2.4, 6, 0.2, 0, 7); c.fill(); }
  } else if (nom === 'patate') {
    for (let r = 0; r < rangs; r++) { c.fillStyle = '#7a5a36'; rr(c, x0 + 10, y0 + 18 + r * 30, x1 - x0 - 20, 14, 7); c.fill();
      for (let k = 0; k < Math.floor((x1 - x0) / 11); k++) { const x = x0 + 16 + k * 11 + hz(r, k) * 3, y = y0 + 22 + r * 30 + hz(k, r) * 6; c.fillStyle = hz(k, r) > 0.5 ? '#3a9a3a' : '#4aaa44'; c.beginPath(); c.moveTo(x, y + 4); c.bezierCurveTo(x - 7, y - 4, x - 4, y - 9, x, y - 5); c.bezierCurveTo(x + 4, y - 9, x + 7, y - 4, x, y + 4); c.fill(); } }
  } else {   // chouchou : treille de bois couverte de lianes, fruits verts pendants
    for (let r = 0; r < Math.max(2, rangs - 1); r++) { const y = y0 + 40 + r * 34;
      c.strokeStyle = '#7a5a30'; c.lineWidth = 3; for (let k = 0; k <= Math.floor((x1 - x0) / 46); k++) { c.beginPath(); c.moveTo(x0 + 14 + k * 46, y + 12); c.lineTo(x0 + 14 + k * 46, y - 40); c.stroke(); }
      c.beginPath(); c.moveTo(x0 + 10, y - 40); c.lineTo(x1 - 10, y - 40); c.stroke(); c.strokeStyle = 'rgba(122,90,48,.7)'; c.lineWidth = 1.2; for (let k = 0; k < Math.floor((x1 - x0) / 12); k++) { c.beginPath(); c.moveTo(x0 + 12 + k * 12, y - 40); c.lineTo(x0 + 12 + k * 12, y - 14); c.stroke(); }
      for (let k = 0; k < Math.floor((x1 - x0) / 10); k++) { const x = x0 + 12 + k * 10 + hz(k, r) * 4, yy = y - 40 + hz(r, k) * 18; c.fillStyle = hz(k, r + 3) > 0.4 ? '#3a8a3a' : '#5aa040'; c.beginPath(); c.arc(x, yy, 6.4, 0, 7); c.fill(); }
      for (let k = 0; k < Math.floor((x1 - x0) / 38); k++) { const x = x0 + 24 + k * 38 + hz(r, k) * 8; c.fillStyle = '#9ad060'; c.beginPath(); c.moveTo(x, y - 22); c.bezierCurveTo(x - 6, y - 18, x - 5, y - 8, x, y - 6); c.bezierCurveTo(x + 5, y - 8, x + 6, y - 18, x, y - 22); c.fill(); c.strokeStyle = '#6a9a3a'; c.lineWidth = 1; c.stroke(); } }
  }
  c.restore();
}

// La barque de pêche réunionnaise : environ 5,50 m x 1,30 m, en bois peint, étrave relevée avec ferrure, hors-bord de 6 à 25 ch,
// caisse isotherme, bidon d'essence, lignes et bouées, lampe à pétrole pour la pêche de nuit (source : Ifremer, Biais et Taquet).
export const BARQUES = [
  { nom: 'Ti Soley', coque: '#d8362c', bande: '#fff2cc', liseré: '#1f6fb5', moteur: '#c8402a' },
  { nom: 'La Perle', coque: '#1f78c8', bande: '#ffd23f', liseré: '#d8362c', moteur: '#2a2a2a' },
  { nom: 'Bonn Shans', coque: '#f0b429', bande: '#2f9a5a', liseré: '#b3261e', moteur: '#3a3a3a' },
  { nom: 'Zoizo Bleu', coque: '#27a58a', bande: '#fff2cc', liseré: '#e8742a', moteur: '#c8402a' },
];
export function dessinerBarque(c, x, y, dir, t, b, o = {}) {
  const { echouee = false, moteurOn = false, nuit = false, pecheur = false } = o, no = BARQUES.findIndex(q => q.nom === b.nom);
  c.save(); c.translate(x, y); if (BAP.navire(c, 'barque' + no, t, { dir, echoue: echouee, moteur: moteurOn, nuit, nom: b.nom })) { c.restore(); return; } c.restore();
  c.save(); c.translate(x, y + (echouee ? 0 : Math.sin(t * 1.8 + x * 0.01) * 1.6)); c.scale(dir, 1); if (!echouee) c.rotate(Math.sin(t * 1.3 + x * 0.02) * 0.025);
  // ombre ou eau autour
  if (echouee) { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 14, 66, 9, 0, 0, 7); c.fill(); }
  else { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(0, 13, 72 + Math.sin(t * 2) * 3, 8, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 13, 80 + Math.sin(t * 2 + 1) * 4, 10, 0, 0, 7); c.stroke();
    if (moteurOn) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; for (let k = 1; k <= 3; k++) { c.beginPath(); c.moveTo(-64 - k * 16, 10 + k * 1.5); c.quadraticCurveTo(-82 - k * 16, 14, -96 - k * 18, 10 + k * 3); c.stroke(); } } }
  // ferrure de quille, coque (étrave à droite, tableau arrière à gauche)
  c.beginPath(); c.moveTo(-60, -6); c.lineTo(-58, 12); c.quadraticCurveTo(-20, 20, 30, 15); c.quadraticCurveTo(56, 8, 72, -16); c.quadraticCurveTo(40, -2, -60, -6); c.closePath();
  const g = c.createLinearGradient(0, -16, 0, 18); g.addColorStop(0, b.coque); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = b.coque; c.fill(); c.fillStyle = g; c.fill();
  c.strokeStyle = '#3a2410'; c.lineWidth = 2; c.stroke();
  c.save(); c.clip(); c.fillStyle = b.bande; c.beginPath(); c.moveTo(-60, -2); c.quadraticCurveTo(0, 2, 70, -13); c.lineTo(70, -9); c.quadraticCurveTo(0, 8, -60, 3); c.fill();
  c.strokeStyle = b.liseré; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-60, -5); c.quadraticCurveTo(0, -1, 72, -15); c.stroke();
  c.strokeStyle = '#8f98a0'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-58, 12); c.quadraticCurveTo(-20, 19, 30, 14); c.quadraticCurveTo(54, 7, 71, -15); c.stroke(); c.restore();
  // bordé de bois visible (planches) et nom peint
  c.strokeStyle = 'rgba(60,30,10,.35)'; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(-56, -6 + k * 4.5); c.quadraticCurveTo(-8, -3 + k * 5, 52, -9 + k * 4); c.stroke(); }
  c.save(); c.scale(dir, 1); c.fillStyle = '#1b1b1b'; c.font = '800 8px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(b.nom, 4 * dir, 10); c.restore();
  // bancs (bois), caisse isotherme bleue, bidon, rame
  c.fillStyle = '#b07a3a'; c.fillRect(-36, -10, 30, 4); c.fillRect(8, -11, 26, 4);
  c.fillStyle = '#2e86d6'; c.strokeStyle = '#17508a'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(-34, -22, 24, 13, 3); c.fill(); c.stroke(); c.fillStyle = '#d8ecff'; c.fillRect(-32, -21, 20, 3);
  c.fillStyle = '#e8d12a'; c.strokeStyle = '#7a6a10'; c.beginPath(); c.roundRect(-54, -16, 9, 12, 2); c.fill(); c.stroke(); c.fillStyle = '#7a6a10'; c.fillRect(-51, -19, 3, 3);
  c.strokeStyle = '#6a4220'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-24, -8); c.lineTo(46, -17); c.stroke(); c.fillStyle = '#6a4220'; c.beginPath(); c.ellipse(48, -17.5, 6, 2, -0.12, 0, 7); c.fill();
  // lignes de pêche : cannes, bouées orange, seau d'appâts
  c.strokeStyle = '#2a2a2a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(12, -10); c.lineTo(52, -42); c.stroke(); c.lineWidth = 0.7; c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(52, -42); c.quadraticCurveTo(66, -28, 66, -4); c.stroke();
  c.fillStyle = '#ff7a1a'; for (const bx of [-6, 2, 10]) { c.beginPath(); c.arc(bx, -7, 3, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(bx - 0.6, -10, 1.2, 6); c.fillStyle = '#ff7a1a'; }
  // lampe à pétrole de la pêche-cavale
  c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(60, -14); c.lineTo(60, -34); c.stroke(); c.fillStyle = nuit ? '#ffe27a' : '#b89a40'; c.beginPath(); c.roundRect(56, -42, 8, 9, 2); c.fill();
  if (nuit) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,214,110,.35)'; c.beginPath(); c.arc(60, -38, 20, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }
  // hors-bord (à l'arrière)
  c.fillStyle = b.moteur; c.strokeStyle = '#1b1b1b'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-70, -17, 15, 15, 3); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '700 5px system-ui'; c.textAlign = 'center'; c.fillText('25', -62.5, -7);
  c.fillStyle = '#2a2a2a'; c.fillRect(-64, -3, 4, 18); c.fillStyle = '#4a4a4a'; c.beginPath(); c.ellipse(-62, 16, 5, 2.6, 0, 0, 7); c.fill();
  c.strokeStyle = '#2a2a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-70, -12); c.lineTo(-84, -14); c.stroke();
  c.restore();
}
