// Fèrm Péi : la vie du village d'autrefois (simulation).
// Un jour dure 12 minutes (1 heure de jeu = 30 s). Chaque villageois a son métier : il se réveille, travaille
// (canne, café, girofle, bois, bêtes, marché), déjeune, rend visite à un ami, soupe, danse le samedi soir et dort.
// La charrette à bœufs porte la canne coupée jusqu'à la rhumerie. Le marché vend le café, le girofle et la canne.
// Des événements bloquent la vie du village (arbre tombé, roue cassée) : seul le joueur peut les lever.
import { VILLAGEOIS } from './donnees.js';

export const METIERS = [   // un ou plusieurs métiers par villageois
  { m: ['cafe', 'soins'], nom: 'cueille le café et soigne les bêtes' },
  { m: ['canne', 'charrette'], nom: 'coupe la canne et mène la charrette' },
  { m: ['marche'], nom: 'tient le marché' },
  { m: ['bois'], nom: 'coupe du bois' },
  { m: ['canne'], nom: 'coupe la canne' },
  { m: ['girofle', 'marche'], nom: 'cueille le girofle et vend au marché' },
  { m: ['charrette', 'bois'], nom: 'conduit la charrette et coupe du bois' },
  { m: ['marche', 'cafe'], nom: 'vend le café au marché' },
  { m: ['canne', 'girofle'], nom: 'coupe la canne et cueille le girofle' },
  { m: ['soins'], nom: 'soigne les bêtes' },
];
const ACT = {
  canne: { ic: '🪓', txt: 'Je coupe la canne', d: 13 }, cafe: { ic: '☕', txt: 'Je cueille le café', d: 14 },
  girofle: { ic: '🌿', txt: 'Je cueille le girofle', d: 14 }, bois: { ic: '🪓', txt: 'Je coupe du bois', d: 14 },
  soins: { ic: '🌾', txt: 'Je soigne les bêtes', d: 12 }, marche: { ic: '🧺', txt: 'Je vends au marché', d: 18 },
};
const PRIX = { canne: 3, cafe: 9, girofle: 12 };
export const MARCHE = { x: 960, y: 452 }, CHAMP = { x: 2080, y: 424 };
const JOUR_S = 720, LONG_JOUR = 24;
const fase = (h, jour) => h < 5.5 || h >= 22 ? 'nuit' : h < 7 ? 'reveil' : h < 12 ? 'travail' : h < 13.5 ? 'dej' : h < 17 ? 'travail' : h < 19 ? 'visite' : h < 22 ? (jour % 7 === 6 ? 'fete' : 'soir') : 'nuit';
const NOM_FASE = { nuit: '🌙 Nuit', reveil: '🐓 Réveil', travail: '⚒ Au travail', dej: '🍲 Déjeuner', visite: '🤝 Visites', soir: '🏠 Soirée', fete: '🎶 Bal du samedi' };
const rnd = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.floor(Math.random() * l.length)];

export function creerVie(A) {
  const V = { cart: null, cool: 60, evt: null, bubbles: [] };
  const sim = () => { const S = A.S(); if (!S) return null; if (!S.sim) S.sim = { h: 6, jour: 1, stock: { canne: 0, cafe: 0, girofle: 0 }, vendu: 0, cartes: 0 }; return S.sim; };
  V.sim = sim;
  V.phase = () => { const s = sim(); return s ? fase(s.h, s.jour) : 'travail'; };
  V.ms = ms => { const s = sim(); return s ? Date.UTC(2026, 0, 1) + ((s.h - 4 + 48) % 24) * 3600000 : ms; };   // éclairage : l'heure du jeu
  const heureTxt = s => { const h = Math.floor(s.h), m = Math.floor((s.h - h) * 60 / 10) * 10; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };

  // ------------------------------------------------------------- choix d'une activité
  const lieu = (cle, p) => {
    const nb = Math.max(1, A.nbParcelles());
    if (cle === 'bois') { try { const i = (p.id * 3 + Math.floor(Math.random() * 4)) % 8, q = A.posArbre(i); return { x: q.x + 24, y: q.y + 16 }; } catch (e) { /* repli ci-dessous */ } }
    if (cle === 'soins') { const b = A.BAT[choix(['poulailler', 'etable', 'cabris'])]; return { x: b.x + rnd(-40, 40), y: b.y + 26 }; }
    if (cle === 'marche') { const k = p.id % 5; return { x: MARCHE.x - 120 + k * 60, y: MARCHE.y + 34 }; }
    const q = A.parcPos(Math.floor(Math.random() * nb)); return { x: q.x + rnd(-30, 30), y: q.y + 40 };
  };
  const choisir = p => {
    const s = sim(), f = fase(s.h, s.jour), mt = METIERS[p.id % METIERS.length], base = { fase: f, t: 0 };
    const maison = { x: p.abri, y: p.y0 + 14 };
    if (V.evt && V.evt.type === 'arbre' && (f === 'travail')) return { ...base, k: 'attente', ...near(V.evt, p), ic: '⛔', txt: 'La route est bloquée !', d: 1e9 };
    if (f === 'nuit') return { ...base, k: 'dormir', ...maison, dort: true, ic: '💤', txt: 'Je dors', d: 1e9 };
    if (f === 'reveil') return { ...base, k: 'reveil', ...maison, ic: '🐓', txt: 'Bonjour le jour !', d: 1e9 };
    if (f === 'dej' || f === 'soir') return { ...base, k: 'repas', ...maison, ic: '🍲', txt: f === 'dej' ? 'Je déjeune' : 'Je soupe en famille', d: 1e9 };
    if (f === 'visite') { const ami = passantsAutre(p), q = { x: ami.abri + 30, y: ami.y0 + 16 }; return { ...base, k: 'visite', ...q, ic: '🤝', txt: 'Je rends visite à ' + VILLAGEOIS[ami.id].nom.split(' ')[0], d: 1e9 }; }
    if (f === 'fete') return { ...base, k: 'fete', x: MARCHE.x + (p.id % 5 - 2) * 46 + rnd(-8, 8), y: MARCHE.y + 120 + Math.floor(p.id / 5) * 34, ic: '🎶', txt: 'On danse !', danse: true, d: 1e9 };
    // travail
    let cle = choix(mt.m);
    if (cle === 'marche' && !(s.h >= 8 && s.h < 12 || s.h >= 14 && s.h < 17)) cle = mt.m.find(x => x !== 'marche') || 'soins';
    if (cle === 'charrette') {
      if (V.cart || s.stock.canne >= 3 && !V.cart) return { ...base, k: 'charrette', x: CHAMP.x - 40, y: CHAMP.y + 50, ic: '🐂', txt: 'La charrette est prête', d: 1e9 };
      cle = 'canne';
    }
    if (cle === 'marche') return { ...base, k: 'marche', ...lieu(cle, p), ...ACT.marche };
    return { ...base, k: cle, ...lieu(cle, p), ...ACT[cle] };
  };
  const near = (e, p) => ({ x: e.x + (p.id % 5 - 2) * 34, y: e.y + 40 + Math.floor(p.id / 5) * 22 });
  const passantsAutre = p => { const l = A.passants().filter(q => q !== p); return l[(p.id + 1 + (sim().jour % 4)) % l.length] || p; };

  const fin = (p, v) => {      // ce que produit un geste de travail terminé
    const s = sim(), ec = A.ecran(p.x, p.y - 70);
    if (v.k === 'canne' || v.k === 'cafe' || v.k === 'girofle') { s.stock[v.k]++; A.flotte(p.x, p.y - 96, '+1 ' + (v.k === 'canne' ? 'canne' : v.k === 'cafe' ? 'café' : 'girofle'), '#e8f8c0'); }
    else if (v.k === 'bois') { if (A.place(1)) { A.ajouter('boiseuca', 1); A.flotte(p.x, p.y - 96, '+1 bois', '#f0d8b0'); } }
    else if (v.k === 'soins') { for (const id of ['poulailler', 'etable', 'cabris']) (A.betes()[id] || []).forEach(b => b.heureux = 1); A.flotte(p.x, p.y - 96, '♥', '#ffc0d0'); }
    else if (v.k === 'marche') vendre(p);
    A.son('tink', 0.12, 1.1 + Math.random() * 0.5, 500, 700); void ec;
  };
  const vendre = p => {
    const s = sim(), k = ['girofle', 'cafe', 'canne'].find(c => s.stock[c] >= (c === 'canne' ? 6 : 1)); if (!k) return;
    s.stock[k]--; const gain = PRIX[k]; s.vendu += gain; A.gagner(gain, A.ecran(MARCHE.x, MARCHE.y - 40));
    A.flotte(MARCHE.x, MARCHE.y - 70, '+' + gain + ' ☆ ' + (k === 'cafe' ? 'café' : k), '#fff2b0');
  };

  // ------------------------------------------------------------- un villageois vit sa vie
  V.tick = (dt, p) => {
    const s = sim(); if (!s) return false;
    if (p.job || p.ret) { p.dort = false; p.agit = false; p.danse = false; return false; }
    if (A.orage()) { p.dort = false; p.agit = false; p.danse = false; p.vie = null; return false; }
    let v = p.vie; const f = fase(s.h, s.jour);
    if (!v || v.fini || v.fase !== f || (V.evt && V.evt.type === 'arbre' && v.k !== 'attente' && v.k !== 'dormir' && f === 'travail')) { if (v && v.dort && f !== 'nuit') p.dort = false; v = p.vie = choisir(p); }
    if (v.k === 'charrette' && V.cart) { const c = V.cart; v.x = c.x - 52 * c.dir; v.y = c.y + 14; }
    const dx = v.x - p.x, dy = v.y - p.y, d = Math.hypot(dx, dy), vit = (v.k === 'charrette' && V.cart ? 60 : 92);
    if (d > 6) { const pas = Math.min(d, vit * dt); p.x += dx / d * pas; p.y += dy / d * pas; if (Math.abs(dx) > 2) p.dir = Math.sign(dx); p.ph += dt * 9; p.pause = 0; p.agit = false; p.danse = false; return true; }
    p.pause = 1; v.t += dt; p.agit = v.k !== 'dormir' && v.k !== 'repas' && v.k !== 'reveil' && v.k !== 'attente' && v.k !== 'charrette'; p.danse = !!v.danse;
    if (v.dort) p.dort = true;
    if (v.k === 'repas' || v.k === 'visite') p.agit = false;
    if (v.t >= v.d) { fin(p, v); v.fini = true; }
    return true;
  };

  // ------------------------------------------------------------- le temps, les événements, la charrette
  let chipH = null, chipA = null, chipT = 0;
  V.maj = dt => {
    const s = sim(); if (!s) return; dt = Math.max(0, Math.min(0.1, dt));
    const avant = s.h; s.h += dt * LONG_JOUR / JOUR_S;
    if (s.h >= 24) { s.h -= 24; s.jour++; A.toast(`Jour ${s.jour} : le village a gagné ${s.vendu} ☆ au marché hier.`, 3200); s.vendu = 0; }
    const f = fase(s.h, s.jour), fa = fase(avant, s.jour);
    if (f !== fa && f === 'fete') A.toast('Samedi soir : bal au marché, tout le village danse !', 3200);
    if (f === 'fete' && Math.random() < dt * 0.8) { const e = A.ecran(MARCHE.x + rnd(-100, 100), MARCHE.y + 80); A.FX('etincelles', { x: e.x, y: e.y, intensite: 0.4 }); }
    // événement qui bloque la vie du village
    V.cool -= dt;
    if (!V.evt && V.cool <= 0 && f === 'travail') {
      if (V.cart && !V.cart.bloque && Math.random() < 0.5) { V.cart.bloque = true; V.evt = { type: 'roue', x: V.cart.x, y: V.cart.y, ic: '⚙️', txt: 'Roue de charrette cassée !' }; }
      else if (!V.cart) { V.evt = { type: 'arbre', x: rnd(900, 2800), y: 432, ic: '🌳', txt: 'Un arbre bloque la route !' }; }
      if (V.evt) { A.toast('⚠ ' + V.evt.txt + ' Touche-le pour aider.', 3600); A.son('tink', 0.5, 0.6, 300, 200); }
      V.cool = 20;
    }
    if (V.evt && V.evt.type === 'roue' && V.cart) { V.evt.x = V.cart.x; V.evt.y = V.cart.y; }
    // charrette à bœufs
    const c = V.cart;
    if (!c && s.stock.canne >= 3 && f === 'travail' && !V.evt) {
      const cond = A.passants().find(p => !p.job && !p.dort && METIERS[p.id % METIERS.length].m.includes('charrette'));
      if (cond) { s.stock.canne -= 3; const u = A.BAT.rhumerie; V.cart = { x: CHAMP.x, y: CHAMP.y + 14, dir: -1, wp: [{ x: CHAMP.x - 200, y: 432 }, { x: u.x + 220, y: 432 }, { x: u.x + 110, y: u.y + 20 }], i: 0, bloque: false, ph: 0, charge: 3 }; A.toast('La charrette à bœufs part livrer la canne à la rhumerie.', 2600); }
    } else if (c && !c.bloque && !(V.evt && V.evt.type === 'arbre') && f !== 'nuit') {
      const w = c.wp[c.i], dx = w.x - c.x, dy = w.y - c.y, d = Math.hypot(dx, dy), pas = 62 * dt;
      if (d < 8) { c.i++; if (c.i >= c.wp.length) { A.ajouter('kann', c.charge); A.gagner(10, A.ecran(c.x, c.y)); A.xp(2); A.flotte(c.x, c.y - 90, `+${c.charge} canne livrée`, '#e8f8c0'); V.cart = null; } }
      else { c.x += dx / d * pas; c.y += dy / d * pas; c.dir = Math.sign(dx) || c.dir; c.ph += dt * 3; }
    }
    // pastilles de l'écran
    chipT -= dt; if (chipT > 0) return; chipT = 0.5;
    const h = `${heureTxt(s)} · Jour ${s.jour} · ${NOM_FASE[f]}`;
    if (!chipH) { chipH = document.createElement('div'); chipH.id = 'vie-horloge'; chipH.style.cssText = 'position:fixed;right:10px;top:112px;z-index:5;background:rgba(255,252,240,.94);border:2px solid #5a3a1c;border-radius:16px;padding:4px 12px;font:700 13px system-ui,sans-serif;color:#4a2c12;pointer-events:none'; document.body.appendChild(chipH); }
    if (h !== chipH.textContent) chipH.textContent = h;
    const a = V.evt ? '⚠ ' + V.evt.txt : '';
    if (a && !chipA) { chipA = document.createElement('button'); chipA.id = 'vie-alerte'; chipA.style.cssText = 'position:fixed;right:10px;top:146px;z-index:6;background:#fff0e0;border:2px solid #c8402a;border-radius:16px;padding:6px 12px;font:700 13px system-ui,sans-serif;color:#9a2410;cursor:pointer'; chipA.onclick = () => { if (V.evt) A.centrer(V.evt.x, V.evt.y); }; document.body.appendChild(chipA); }
    if (chipA) { chipA.style.display = a ? 'block' : 'none'; if (a) chipA.textContent = a + ' (voir)'; }
  };

  V.evtSous = p => V.evt && Math.hypot(p.x - V.evt.x, p.y - (V.evt.y - 30)) < 70 ? V.evt : null;
  V.resoudre = () => {
    const e = V.evt; if (!e) return; V.evt = null; V.cool = rnd(45, 90);
    if (e.type === 'roue' && V.cart) V.cart.bloque = false;
    const ec = A.ecran(e.x, e.y - 40); A.FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.8 }); A.son('parfait', 0.5, 1, 600, 1300);
    A.flotte(e.x, e.y - 90, 'Merci ! La vie reprend', '#fff'); A.xp(3); A.toast('Merci ! Le village reprend sa vie.', 2200);
  };

  // ------------------------------------------------------------- dessin
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const dessinerCharrette = (c, x, y, dir, ph, charge, D) => {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 10, 66, 12, 0, 0, 7); c.fill();
    c.save(); c.scale(dir, 1);
    D.dessinerBete(c, 'zebu', 0 - 78, 4, 66, 1, ph, 0, 0);          // les bœufs devant, la charrette derrière
    c.fillStyle = '#7a4a22'; c.fillRect(-46, -2, 40, 5);               // timon
    c.fillStyle = '#9a6a30'; rr(c, 0, -34, 78, 30, 4); c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(12 + i * 18, -34); c.lineTo(12 + i * 18, -4); c.stroke(); }
    for (let i = 0; i < Math.max(0, charge); i++) { c.strokeStyle = '#7ea83a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(4 + i * 8, -34); c.lineTo(34 + i * 10, -62 - (i % 2) * 6); c.stroke(); c.strokeStyle = '#a8d060'; c.lineWidth = 2; c.stroke(); }
    for (const wx of [18, 62]) { c.save(); c.translate(wx, 0); c.rotate(ph * 0.9 * (wx > 30 ? 1 : 1)); c.strokeStyle = '#3a2410'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.stroke(); c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.stroke(); c.rotate(Math.PI / 4); } c.restore(); }
    c.restore(); c.restore();
  };
  V.dessiner = (c, ajout, t, D) => {
    const s = sim(); if (!s) return;
    ajout(MARCHE.x, MARCHE.y, () => {          // le marché lontan
      c.save(); c.translate(MARCHE.x, MARCHE.y);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 40, 190, 20, 0, 0, 7); c.fill();
      for (let i = 0; i < 3; i++) { const x = -135 + i * 135;
        c.fillStyle = '#7a4a22'; c.fillRect(x - 54, -68, 6, 108); c.fillRect(x + 48, -68, 6, 108);
        for (let k = 0; k < 6; k++) { c.fillStyle = (k + i) % 2 ? '#fff6e0' : ['#c8402a', '#e8a020', '#2f9a5a'][i]; c.beginPath(); c.moveTo(x - 60 + k * 20, -70); c.lineTo(x - 40 + k * 20, -70); c.lineTo(x - 40 + k * 20, -44); c.quadraticCurveTo(x - 50 + k * 20, -36, x - 60 + k * 20, -44); c.fill(); }
        c.fillStyle = '#b07a3a'; c.fillRect(x - 52, -4, 104, 14); c.fillStyle = '#8a5a28'; c.fillRect(x - 52, 10, 104, 28);
        c.font = '22px serif'; c.textAlign = 'center'; c.fillText(['☕', '🌿', '🎋'][i], x - 22, -10); c.fillText(['🥭', '🍌', '🍍'][i], x + 22, -10); }
      c.fillStyle = '#fff6e0'; c.strokeStyle = '#5a3a1c'; c.lineWidth = 3; rr(c, -90, -112, 180, 30, 10); c.fill(); c.stroke();
      c.fillStyle = '#5a3a1c'; c.font = '700 17px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Marché lontan', 0, -97); c.restore();
    });
    ajout(CHAMP.x, CHAMP.y + 14, () => { if (!V.cart) dessinerCharrette(c, CHAMP.x, CHAMP.y + 14, -1, 0, Math.min(2, s.stock.canne), D); });   // la charrette attend au champ
    if (V.cart) { const k = V.cart; ajout(k.x, k.y, () => dessinerCharrette(c, k.x, k.y, k.dir, k.ph, k.charge, D)); }
    if (V.evt) { const e = V.evt; ajout(e.x, e.y + 2, () => {
      c.save(); c.translate(e.x, e.y);
      if (e.type === 'arbre') { c.fillStyle = '#6a3e1a'; rr(c, -90, -22, 180, 30, 14); c.fill(); c.fillStyle = '#4a8a3a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-80 + i * 32, -26 + (i % 2) * 8, 22, 0, 7); c.fill(); } }
      const a = 0.6 + 0.3 * Math.sin(t * 6); c.globalAlpha = a; c.strokeStyle = '#c8402a'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 105, 34, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
      c.font = '34px serif'; c.textAlign = 'center'; c.fillText('⚠️', 0, -70 - Math.abs(Math.sin(t * 4)) * 8); c.restore(); }); }
  };
  V.pastille = (c, p, t, zoomOK) => {    // petit pictogramme de l'activité au-dessus de chaque villageois
    const v = p.vie; if (!v || p.job || !v.ic || p.dort) return;
    const y = p.y - 76 - Math.sin(t * 3 + p.id) * 1.5;
    c.save(); c.globalAlpha = 0.92; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, y, 12, 0, 7); c.fill(); c.font = '14px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.ic, p.x, y + 1);
    if (zoomOK) { c.font = '700 11px system-ui,sans-serif'; const w = c.measureText(v.txt).width + 12; c.fillStyle = 'rgba(255,252,240,.92)'; rr(c, p.x - w / 2, y - 40, w, 20, 8); c.fill(); c.fillStyle = '#4a2c12'; c.fillText(v.txt, p.x, y - 30); }
    c.restore();
  };
  return V;
}
