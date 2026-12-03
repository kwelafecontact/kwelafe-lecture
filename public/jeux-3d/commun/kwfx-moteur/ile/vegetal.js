/* KwVegetal 1.0 — plantes vivantes procédurales qui réagissent au climat (Canvas 2D, sans image).
   Chaque plante a un état biologique simplifié : eau, santé, croissance, floraison, dégâts de vent,
   et un ressort de balancement. Modèle de jeu, pas une simulation écophysiologique. */
(function (g, f) { const m = f(g.KwRuntime || (typeof require === 'function' ? require('./runtime.js') : null)); if (typeof module === 'object' && module.exports) module.exports = m; else g.KwVegetal = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function (RT) {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* Tolérances par étage (°C, besoin en eau) : choix de jeu cohérents avec les étages réunionnais. */
  const TOL = {
    littoral: { tMin: 14, tOpt: 27, tMax: 38, eau: 0.3, sel: 1 }, semiSeche: { tMin: 12, tOpt: 26, tMax: 38, eau: 0.25 },
    basseHumide: { tMin: 14, tOpt: 25, tMax: 34, eau: 0.6 }, montagne: { tMin: 4, tOpt: 17, tMax: 28, eau: 0.65 },
    tamarinaie: { tMin: 0, tOpt: 14, tMax: 26, eau: 0.5 }, altimontain: { tMin: -6, tOpt: 9, tMax: 22, eau: 0.35 },
    defaut: { tMin: 8, tOpt: 24, tMax: 35, eau: 0.45 }
  };
  /* Paramètres de forme et de souplesse par silhouette. */
  const FORME = {
    palmier: { gen: 'frondes', h: 1, raideur: 0.6, fronds: 11, len: 0.42, droop: 0.55, tronc: '#8a7a64', fol: '#3f8a3a' },
    cocotier: { gen: 'frondes', h: 1.05, raideur: 0.5, fronds: 12, len: 0.46, droop: 0.75, courbe: 0.25, noix: true, tronc: '#9b8466', fol: '#4c9a3c' },
    fougereArbo: { gen: 'frondes', h: 0.7, raideur: 0.8, fronds: 13, len: 0.38, droop: 0.35, fine: true, tronc: '#4a3a2c', fol: '#3d8f3f' },
    vacoa: { gen: 'frondes', h: 0.7, raideur: 0.9, fronds: 16, len: 0.3, droop: 0.2, echasses: true, rigide: true, tronc: '#7d6b55', fol: '#5d8f45' },
    dracaena: { gen: 'frondes', h: 0.6, raideur: 0.9, fronds: 9, len: 0.18, droop: 0.1, rigide: true, tronc: '#6d5e48', fol: '#4f8d3a' },
    bananier: { gen: 'frondes', h: 0.55, raideur: 0.4, fronds: 7, len: 0.36, droop: 0.4, large: true, tronc: '#6f9a4a', fol: '#58a43f' },
    papayer: { gen: 'frondes', h: 0.6, raideur: 0.7, fronds: 9, len: 0.2, droop: 0.2, palme: true, fruits: '#f0a63a', tronc: '#9d9a7a', fol: '#4f9a3c' },
    strelitzia: { gen: 'frondes', h: 0.12, raideur: 0.7, fronds: 6, len: 0.3, droop: 0.05, large: true, fleurTete: true, tronc: '#4f7a3a', fol: '#3f7d3a' },
    touffe: { gen: 'frondes', h: 0.04, raideur: 0.8, fronds: 14, len: 0.28, droop: 0.15, rigide: true, tronc: '#59693a', fol: '#6c8f4a' },
    fougere: { gen: 'frondes', h: 0.02, raideur: 0.6, fronds: 10, len: 0.32, droop: 0.4, fine: true, tronc: '#3d5a2c', fol: '#4b9a45' },
    arbre: { gen: 'branches', h: 0.55, raideur: 0.85, prof: 5, ecart: 0.5, feuille: 0.05, couronne: 0.5, tronc: '#6a5040', fol: '#3e7f3a' },
    grandArbre: { gen: 'branches', h: 0.62, raideur: 0.95, prof: 6, ecart: 0.55, feuille: 0.055, couronne: 0.45, tronc: '#5d4636', fol: '#2f6f33' },
    parasol: { gen: 'branches', h: 0.42, raideur: 0.85, prof: 5, ecart: 0.85, feuille: 0.05, couronne: 0.9, plat: true, tronc: '#6b5444', fol: '#3d8a3a' },
    tamarin: { gen: 'branches', h: 0.5, raideur: 0.8, prof: 6, ecart: 0.75, feuille: 0.04, couronne: 0.8, tordu: 0.5, plat: true, croissant: true, tronc: '#5a4a3c', fol: '#5c7f45' },
    frangipanier: { gen: 'branches', h: 0.35, raideur: 0.9, prof: 4, ecart: 0.6, feuille: 0.07, couronne: 0.6, bouts: true, tronc: '#8f8a7a', fol: '#4d8a3e' },
    fruitier: { gen: 'branches', h: 0.45, raideur: 0.85, prof: 5, ecart: 0.6, feuille: 0.055, couronne: 0.6, fruitsBranches: true, tronc: '#5b4636', fol: '#2f7a35' },
    arbuste: { gen: 'branches', h: 0.18, raideur: 0.7, prof: 4, ecart: 0.7, feuille: 0.045, couronne: 0.6, tronc: '#6a5444', fol: '#4b8a3e' },
    arbusteFleuri: { gen: 'branches', h: 0.16, raideur: 0.7, prof: 4, ecart: 0.75, feuille: 0.05, couronne: 0.6, tronc: '#6a5444', fol: '#4a8a3a' },
    branle: { gen: 'branches', h: 0.2, raideur: 0.75, prof: 5, ecart: 0.45, feuille: 0.025, couronne: 0.4, aiguilles: true, tronc: '#5a4a3a', fol: '#5f7f3e' },
    filao: { gen: 'branches', h: 0.6, raideur: 0.55, prof: 5, ecart: 0.4, feuille: 0.035, couronne: 0.3, aiguilles: true, pleureur: true, tronc: '#6a5646', fol: '#4c6f45' },
    conifere: { gen: 'conifere', h: 1, raideur: 0.95, tronc: '#5a4334', fol: '#2c5a3a' },
    herbe: { gen: 'tiges', h: 0.25, raideur: 0.3, tiges: 16, tronc: '#6f9a45', fol: '#7aa84a' },
    canne: { gen: 'tiges', h: 0.75, raideur: 0.45, tiges: 9, noeuds: true, plumet: true, tronc: '#a6b06a', fol: '#6fa040' },
    bambou: { gen: 'tiges', h: 0.7, raideur: 0.55, tiges: 7, noeuds: true, tronc: '#9aa75a', fol: '#6f9a45' },
    fleur: { gen: 'tiges', h: 0.22, raideur: 0.35, tiges: 6, fleurs: true, tronc: '#4f8a3a', fol: '#4f8a3a' },
    anthurium: { gen: 'tiges', h: 0.2, raideur: 0.5, tiges: 5, spathe: true, tronc: '#3f7a3a', fol: '#2f6a32' },
    orchidee: { gen: 'tiges', h: 0.18, raideur: 0.35, tiges: 3, orchidee: true, tronc: '#4f7a3a', fol: '#3f7a3a' },
    liane: { gen: 'liane', h: 0.5, raideur: 0.3, tronc: '#5a6a3a', fol: '#3f8a3a' }
  };

  function create(espece, opts = {}) {
    const tol = TOL[(espece.etages && espece.etages[0]) || 'defaut'] || TOL.defaut;
    const forme = FORME[espece.archetype] || FORME.arbre;
    return {
      espece, tol, forme, graine: opts.graine ?? (Math.abs(hash(espece.id)) % 100000), x: opts.x || 0,
      eau: 0.6, sante: 0.9, croissance: opts.croissance ?? 0.75, floraison: 0, degats: 0, feuilles: 1,
      angle: 0, vitesse: 0, age: 0, stress: '', humeur: 'bien'
    };
  }
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  /* Mise à jour biologique et mécanique. c = état KwClimat, vent = {x, force}. */
  function update(p, c, dt, vent) {
    const t = p.tol, temp = c.temperature;
    p.age += dt;
    // Eau : absorption selon le sol et la pluie, transpiration selon chaleur, lumière, vent.
    const transp = (0.006 + Math.max(0, temp - t.tOpt) * 0.0025) * (0.4 + c.lumiere) * (1 + (vent.force || 0) * 0.5) * (1.4 - t.eau);
    p.eau = clamp(p.eau + (c.sol * 0.03 + c.pluie * 0.05) * dt - transp * dt * 2.2, 0, 1);
    // Confort thermique (0..1).
    const froid = clamp((temp - t.tMin) / Math.max(1, t.tOpt - t.tMin), 0, 1), chaud = clamp((t.tMax - temp) / Math.max(1, t.tMax - t.tOpt), 0, 1);
    const thermo = Math.min(froid, chaud), hydro = clamp(p.eau / Math.max(0.15, t.eau * 0.8), 0, 1) * (p.eau > 0.97 && t.eau < 0.4 ? 0.8 : 1);
    const confort = thermo * hydro;
    p.sante = clamp(p.sante + (confort - 0.45) * dt * 0.05, 0.02, 1);
    // Croissance photosynthétique.
    p.croissance = clamp(p.croissance + c.lumiere * confort * p.sante * dt * 0.004, 0.05, 1);
    // Floraison : plante en forme, lumière, eau suffisante ; fanée par la sécheresse ou la tempête.
    const fleurit = p.espece.fleur && p.sante > 0.55 && p.croissance > 0.45 && hydro > 0.5 && c.lumiere > 0.3 && (vent.force || 0) < 0.8;
    p.floraison = clamp(p.floraison + (fleurit ? 0.03 : -0.05) * dt, 0, 1);
    // Vent : ressort amorti ; au-delà d'un seuil, perte de feuilles (cyclone), puis repousse.
    const f = (vent.x || 0) * (1.1 - p.forme.raideur) * 0.9;
    const k = 6 + p.forme.raideur * 14, amort = 2.2;
    for (let rest = dt; rest > 1e-6; rest -= 1 / 60) { const h = Math.min(rest, 1 / 60); p.vitesse += ((f - p.angle) * k - p.vitesse * amort) * h; p.angle += p.vitesse * h; } p.angle = clamp(p.angle, -0.9, 0.9);
    if ((vent.force || 0) > 0.95 && !p.forme.rigide) p.degats = clamp(p.degats + ((vent.force - 0.95) * 0.6) * dt, 0, 0.8);
    else p.degats = clamp(p.degats - 0.004 * dt * p.sante, 0, 1);
    p.feuilles = clamp(1 - p.degats - (1 - p.sante) * 0.35, 0.1, 1);
    p.stress = hydro < 0.4 && hydro <= thermo ? 'soif' : thermo < 0.3 ? (temp < t.tOpt ? 'froid' : 'chaleur') : hydro < 0.4 ? 'soif' : p.degats > 0.2 ? 'vent' : '';
    p.humeur = p.sante > 0.7 && !p.stress ? 'épanouie' : p.sante > 0.4 ? (p.stress ? 'stressée (' + p.stress + ')' : 'correcte') : 'souffrante';
    return p;
  }
  function arroser(p, q = 0.3) { p.eau = clamp(p.eau + q, 0, 1); }

  /* ---- Rendu ---- */
  function mix(c1, c2, t) { const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); const r = Math.round(lerp(a >> 16, b >> 16, t)), gg = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) | (r << 16) | (gg << 8) | bl).toString(16).slice(1); }
  function feuillage(p, base) { let c = base; if (p.sante < 0.7) c = mix(c, '#b59a3a', (0.7 - p.sante) * 1.2); if (p.eau < 0.25) c = mix(c, '#9a8a4a', (0.25 - p.eau) * 2); return c; }
  function ombre(c, t = 0.25) { return mix(c, '#0d1a12', t); }
  function lumineux(c, t = 0.25) { return mix(c, '#fff6c8', t); }

  /* Dessine la plante p au pied (x, y), hauteur H en pixels. env = { t (s), vent (-1..1), lumiere, nuit }. */
  function draw(ctx, p, x, y, H, env = {}) {
    const r = RT.rng(p.graine), F = p.forme, time = env.t || 0;
    const sway = p.angle + Math.sin(time * (1.3 + r() * 0.6) + p.graine) * 0.03 * (0.4 + Math.abs(env.vent || 0));
    const droopSoif = clamp((0.35 - p.eau) * 1.6, 0, 0.6);
    const scale = H * (0.45 + 0.55 * p.croissance);
    const fol = feuillage(p, F.fol);
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // ombre portée au sol
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 2, scale * 0.25, scale * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    if (F.gen === 'frondes') frondes(ctx, p, F, r, scale, sway, droopSoif, fol, time);
    else if (F.gen === 'branches') branches(ctx, p, F, r, scale, sway, droopSoif, fol, time, Math.max(2, F.prof - (env.reduction || 0)));
    else if (F.gen === 'conifere') conifere(ctx, p, F, r, scale, sway, fol);
    else if (F.gen === 'liane') liane(ctx, p, F, r, scale, sway, fol, time);
    else tiges(ctx, p, F, r, scale, sway, droopSoif, fol, time);
    ctx.restore();
  }
  function trunkPath(ctx, h, sway, courbe, w0, w1, col) {
    const n = 10, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, bend = (sway * t * t + courbe * t) * h * 0.6; pts.push([bend, -h * t, lerp(w0, w1, t)]); }
    const grad = ctx.createLinearGradient(-w0, 0, w0, 0); grad.addColorStop(0, ombre(col, 0.35)); grad.addColorStop(0.45, lumineux(col, 0.1)); grad.addColorStop(1, ombre(col, 0.45));
    ctx.fillStyle = grad; ctx.beginPath();
    pts.forEach(([px, py, w], i) => i ? ctx.lineTo(px - w / 2, py) : ctx.moveTo(px - w / 2, py));
    for (let i = n; i >= 0; i--) ctx.lineTo(pts[i][0] + pts[i][2] / 2, pts[i][1]);
    ctx.closePath(); ctx.fill();
    return pts[n];
  }
  function frondes(ctx, p, F, r, s, sway, droopSoif, fol, time) {
    const h = s * F.h;
    if (F.echasses) { ctx.strokeStyle = ombre(F.tronc, 0.2); ctx.lineWidth = s * 0.012; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.05, 0); ctx.quadraticCurveTo(i * s * 0.03, -h * 0.15, 0, -h * 0.3); ctx.stroke(); } }
    const top = h > 2 ? trunkPath(ctx, h, sway, F.courbe || 0, s * (F.large ? 0.06 : 0.035), s * (F.large ? 0.045 : 0.025), F.tronc) : [0, 0];
    if (F.echasses) { for (let i = 0; i < 6; i++) { ctx.strokeStyle = 'rgba(80,60,40,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(top[0] * (i / 6), -h * (0.35 + i * 0.1), s * 0.02, 0, Math.PI); ctx.stroke(); } }
    const n = Math.max(3, Math.round(F.fronds * p.feuilles));
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + (i / (n - 1) - 0.5) * Math.PI * (F.rigide ? 1.5 : 1.8) + (r() - 0.5) * 0.2;
      const len = s * F.len * (0.75 + r() * 0.35);
      const wave = Math.sin(time * 2.2 + i * 1.7) * 0.06 * (1 - F.raideur + 0.2);
      const a = a0 + sway * 0.9 + wave;
      const droop = (F.droop + droopSoif) * Math.abs(Math.cos(a0));
      const ex = top[0] + Math.cos(a) * len, ey = top[1] + Math.sin(a) * len * (1 - droop) + droop * len * 0.6;
      const cx = top[0] + Math.cos(a) * len * 0.5, cy = top[1] + Math.sin(a) * len * 0.6 - len * 0.12;
      const c = i % 2 ? fol : lumineux(fol, 0.12);
      if (F.large) { // feuille de bananier ou strelitzia : limbe large, déchiré par le vent
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(top[0], top[1]);
        ctx.quadraticCurveTo(cx - len * 0.12, cy - len * 0.1, ex, ey); ctx.quadraticCurveTo(cx + len * 0.12, cy + len * 0.12, top[0], top[1]); ctx.fill();
        ctx.strokeStyle = ombre(c, 0.3); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
        if (p.degats > 0.05 || p.espece.archetype === 'bananier') { ctx.strokeStyle = 'rgba(0,0,0,.25)'; for (let k = 1; k < 5; k++) { const t = k / 5; ctx.beginPath(); ctx.moveTo(lerp(top[0], ex, t), lerp(top[1], ey, t)); ctx.lineTo(lerp(top[0], ex, t) + len * 0.08, lerp(top[1], ey, t) + len * 0.08); ctx.stroke(); } }
      } else { // palme pennée : rachis + folioles
        ctx.strokeStyle = ombre(c, 0.2); ctx.lineWidth = Math.max(1, s * 0.006); ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
        const leaflets = F.fine ? 16 : F.rigide ? 0 : 12; ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, s * (F.fine ? 0.004 : 0.007));
        if (F.rigide) { ctx.lineWidth = Math.max(2, s * 0.012); ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke(); }
        for (let k = 1; k <= leaflets; k++) {
          const t = k / (leaflets + 1), it = 1 - t, bx = it * it * top[0] + 2 * it * t * cx + t * t * ex, by = it * it * top[1] + 2 * it * t * cy + t * t * ey;
          const ll = len * 0.18 * Math.sin(t * Math.PI) * (F.fine ? 0.8 : 1), na = a + Math.PI / 2;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(na + 0.6) * ll, by + Math.sin(na + 0.6) * ll + ll * (0.3 + droopSoif)); ctx.moveTo(bx, by); ctx.lineTo(bx - Math.cos(na - 0.6) * ll, by - Math.sin(na - 0.6) * ll + ll * (0.3 + droopSoif)); ctx.stroke();
        }
      }
    }
    if (F.noix) { ctx.fillStyle = '#6b5a2a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(top[0] + (i - 1.5) * s * 0.018, top[1] + s * 0.02, s * 0.014, 0, Math.PI * 2); ctx.fill(); } }
    if (F.fruits) { ctx.fillStyle = F.fruits; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(top[0] + (i - 2) * s * 0.014, top[1] + s * 0.03 + (i % 2) * s * 0.02, s * 0.01, s * 0.016, 0, 0, Math.PI * 2); ctx.fill(); } }
    if (F.fleurTete && p.floraison > 0.05) { const fx = top[0] + sway * s * 0.1, fy = -s * 0.36; ctx.fillStyle = p.espece.fleur; ctx.globalAlpha = p.floraison; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + s * 0.03 + k * s * 0.012, fy - s * 0.05 - k * s * 0.01); ctx.lineTo(fx + s * 0.05, fy - s * 0.005); ctx.fill(); } ctx.fillStyle = '#3a4fd0'; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + s * 0.06, fy + s * 0.01); ctx.lineTo(fx + s * 0.02, fy + s * 0.012); ctx.fill(); ctx.globalAlpha = 1; }
    if (p.espece.archetype === 'bananier' && p.croissance > 0.6) { ctx.fillStyle = '#8fae3a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(top[0] + s * 0.03, top[1] + s * 0.05 + i * s * 0.012, s * 0.02, s * 0.006, 0.4, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#7a1f3a'; ctx.beginPath(); ctx.ellipse(top[0] + s * 0.035, top[1] + s * 0.13, s * 0.012, s * 0.022, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  function branches(ctx, p, F, r, s, sway, droopSoif, fol, time, PROF = F.prof) {
    const h = s * F.h, leaves = [], flowers = [];
    const tordu = F.tordu || 0;
    function branch(x, y, ang, len, w, d) {
      const bendA = ang + sway * (1 - d / (PROF + 1)) * 0.6 * (d + 1) * 0.35 + (r() - 0.5) * tordu * 0.6;
      const ex = x + Math.cos(bendA) * len, ey = y + Math.sin(bendA) * len;
      ctx.strokeStyle = d < 2 ? F.tronc : ombre(F.tronc, 0.1); ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(bendA + tordu * 0.5) * len * 0.5, y + Math.sin(bendA + tordu * 0.5) * len * 0.5, ex, ey); ctx.stroke();
      if (d >= PROF || len < 3) { leaves.push([ex, ey, bendA]); if (p.espece.fleur && r() < 0.5) flowers.push([ex, ey]); return; }
      const kids = F.plat && d > 1 ? 3 : 2;
      for (let k = 0; k < kids; k++) {
        let na = bendA + (k - (kids - 1) / 2) * F.ecart * (1 + r() * 0.3);
        if (F.plat) na = lerp(na, na < -Math.PI / 2 ? -Math.PI * 0.95 : -Math.PI * 0.05, 0.18 * d / PROF);
        if (F.pleureur && d > 2) na = lerp(na, Math.PI / 2, 0.25);
        branch(ex, ey, na, len * (0.68 + r() * 0.12) * (PROF < F.prof ? 1 + (F.prof - PROF) * 0.12 : 1), Math.max(1, w * 0.68), d + 1);
      }
    }
    // tronc
    branch(0, 0, -Math.PI / 2, h * 0.55, Math.max(2, s * 0.045), 0);
    // feuillage : touffes autour des extrémités ; quantité selon feuilles restantes
    const leafR = s * F.feuille * (1 + (F.prof - PROF) * 0.35), keep = p.feuilles;
    for (const [lx, ly, la] of leaves) {
      if (r() > keep) continue;
      const wob = Math.sin(time * 3 + lx * 0.1) * 1.5 * (0.5 + Math.abs(sway) * 3);
      if (F.aiguilles) {
        ctx.strokeStyle = fol; ctx.lineWidth = 1;
        for (let k = 0; k < 7; k++) { const a = la + (r() - 0.5) * 1.6 + (F.pleureur ? 1.2 : 0); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.cos(a) * leafR * 1.4 + wob, ly + Math.sin(a) * leafR * 1.4 + droopSoif * leafR); ctx.stroke(); }
      } else if (F.croissant) {
        ctx.fillStyle = r() < 0.5 ? fol : lumineux(fol, 0.15);
        for (let k = 0; k < 6; k++) { const a = la + (r() - 0.5) * 2.4; ctx.beginPath(); ctx.ellipse(lx + Math.cos(a) * leafR * 1.4 + wob, ly + Math.sin(a) * leafR * 0.8 + droopSoif * leafR, leafR * 1.4, leafR * 0.38, a + 0.6, 0, Math.PI * 2); ctx.fill(); }
      } else {
        const g = ctx.createRadialGradient(lx - leafR * 0.3, ly - leafR * 0.4, leafR * 0.1, lx, ly, leafR * 1.6);
        g.addColorStop(0, lumineux(fol, 0.25)); g.addColorStop(1, ombre(fol, 0.25)); ctx.fillStyle = g;
        const rr = leafR * (F.couronne + 0.8) * 1.5 * (0.8 + r() * 0.4); ctx.beginPath(); ctx.arc(lx + wob, ly + droopSoif * leafR, rr, 0, Math.PI * 2); ctx.arc(lx + wob + rr * 0.7, ly + droopSoif * leafR + rr * 0.3, rr * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (p.floraison > 0.02 && p.espece.fleur) {
      ctx.globalAlpha = clamp(p.floraison * 1.2, 0, 1);
      for (const [fx, fy] of flowers) { const fr = s * (F.bouts ? 0.018 : 0.012) * (0.6 + p.floraison * 0.6); petals(ctx, fx + Math.sin(time * 3 + fx) * 1.5, fy - fr * 0.5, fr, p.espece.fleur, F.bouts ? 5 : 5, time); }
      ctx.globalAlpha = 1;
    }
    if (F.fruitsBranches && p.croissance > 0.6 && p.sante > 0.5) { ctx.fillStyle = p.espece.fleur || '#e0a030'; for (const [fx, fy] of leaves) if (r() < 0.25) { ctx.beginPath(); ctx.arc(fx, fy + s * 0.012, s * 0.009, 0, Math.PI * 2); ctx.fill(); } }
  }
  function petals(ctx, x, y, rr, col, n, time) {
    ctx.fillStyle = col;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + time * 0.1; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * rr * 0.6, y + Math.sin(a) * rr * 0.6, rr * 0.6, rr * 0.32, a, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f6d34a'; ctx.beginPath(); ctx.arc(x, y, rr * 0.25, 0, Math.PI * 2); ctx.fill();
  }
  function conifere(ctx, p, F, r, s, sway, fol) {
    const h = s * F.h; const top = trunkPath(ctx, h, sway * 0.4, 0, s * 0.03, s * 0.01, F.tronc);
    const layers = 9;
    for (let i = 0; i < layers; i++) { const t = i / layers, y = -h * (0.2 + t * 0.8), w = s * 0.18 * (1 - t) * p.feuilles + s * 0.02, bx = sway * h * 0.6 * (0.2 + t * 0.8) ** 2; ctx.fillStyle = i % 2 ? fol : lumineux(fol, 0.1); ctx.beginPath(); ctx.moveTo(bx - w, y + s * 0.03); ctx.lineTo(bx, y - s * 0.07); ctx.lineTo(bx + w, y + s * 0.03); ctx.fill(); }
  }
  function liane(ctx, p, F, r, s, sway, fol, time) {
    // support (tuteur ou tronc mort)
    ctx.strokeStyle = '#6b5644'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * F.h); ctx.stroke();
    ctx.strokeStyle = F.tronc; ctx.lineWidth = 2; ctx.beginPath();
    const h = s * F.h * p.croissance;
    for (let i = 0; i <= 40; i++) { const t = i / 40, x = Math.sin(t * 14) * s * 0.03 + sway * t * s * 0.1, y = -t * h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    for (let i = 0; i < 18 * p.feuilles; i++) { const t = i / 18, x = Math.sin(t * 14) * s * 0.03 + sway * t * s * 0.1, y = -t * h; ctx.fillStyle = i % 2 ? fol : lumineux(fol, 0.12); ctx.beginPath(); ctx.ellipse(x + (i % 2 ? 6 : -6), y, s * 0.02, s * 0.011, (i % 2 ? 0.5 : -0.5) + Math.sin(time * 2 + i) * 0.1, 0, Math.PI * 2); ctx.fill(); if (p.espece.fleur && p.floraison > 0.1 && i % 3 === 0) { ctx.globalAlpha = p.floraison; petals(ctx, x + (i % 2 ? 10 : -10), y - 4, s * 0.012, p.espece.fleur, 5, time); ctx.globalAlpha = 1; } }
  }
  function tiges(ctx, p, F, r, s, sway, droopSoif, fol, time) {
    const n = Math.max(2, Math.round(F.tiges * (0.5 + p.feuilles * 0.5)));
    for (let i = 0; i < n; i++) {
      const bx = (i / Math.max(1, n - 1) - 0.5) * s * (F.noeuds ? 0.12 : 0.18), hh = s * F.h * (0.7 + r() * 0.4);
      const ph = Math.sin(time * 2.6 + i * 0.9) * 0.08 * (1.2 - F.raideur);
      const lean = (sway + ph) + (bx / s) * 0.8 + droopSoif * (r() < 0.5 ? -1 : 1) * 0.6;
      const ex = bx + lean * hh * 0.7, ey = -hh * (1 - Math.abs(lean) * 0.25);
      ctx.strokeStyle = F.tronc; ctx.lineWidth = F.noeuds ? Math.max(2, s * 0.012) : Math.max(1, s * 0.005);
      ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx, -hh * 0.5, ex, ey); ctx.stroke();
      if (F.noeuds) { ctx.strokeStyle = ombre(F.tronc, 0.35); ctx.lineWidth = 1; for (let k = 1; k < 6; k++) { const t = k / 6, it = 1 - t, nx = it * it * bx + 2 * it * t * bx + t * t * ex, ny = 2 * it * t * (-hh * 0.5) + t * t * ey; ctx.beginPath(); ctx.moveTo(nx - 3, ny); ctx.lineTo(nx + 3, ny); ctx.stroke(); } }
      // feuilles rubanées
      ctx.strokeStyle = fol; ctx.lineWidth = Math.max(1, s * 0.006);
      const lv = F.noeuds ? 3 : 2;
      for (let k = 0; k < lv; k++) { const t = 0.4 + k * 0.2, lx = lerp(bx, ex, t), ly = lerp(0, ey, t), side = (k + i) % 2 ? 1 : -1, ll = s * (F.noeuds ? 0.14 : 0.08); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx + side * ll * 0.6 + lean * ll, ly - ll * 0.3, lx + side * ll + lean * ll * 1.5, ly + ll * (0.2 + droopSoif)); ctx.stroke(); }
      if (F.plumet && p.floraison > 0.1) { ctx.globalAlpha = 0.7 * p.floraison; ctx.fillStyle = '#efe6cf'; ctx.beginPath(); ctx.ellipse(ex + lean * 8, ey - 10, 4, 14, lean, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      if (p.espece.fleur && p.floraison > 0.05 && !F.plumet) {
        ctx.globalAlpha = clamp(p.floraison * 1.3, 0, 1);
        if (F.spathe) { ctx.fillStyle = p.espece.fleur; ctx.beginPath(); ctx.ellipse(ex, ey, s * 0.03, s * 0.024, lean - 0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#f2e27a'; ctx.fillRect(ex - 1, ey - s * 0.035, 3, s * 0.03); }
        else if (F.orchidee) { const rr = s * 0.022; ctx.fillStyle = p.espece.fleur; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; ctx.beginPath(); ctx.ellipse(ex + Math.cos(a) * rr, ey + Math.sin(a) * rr, rr * 0.9, rr * 0.3, a, 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = p.espece.fleur; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(ex + rr, ey + rr * 3, ex - rr * 0.5, ey + rr * 4); ctx.stroke(); }
        else petals(ctx, ex, ey, s * 0.022, p.espece.fleur, 6, time);
        ctx.globalAlpha = 1;
      }
    }
  }
  /* Paramètre H à passer à draw() pour qu'une plante adulte mesure environ « hauteur » pixels. */
  function echelle(F, hauteur) {
    const rel = F.gen === 'branches' ? F.h * 1.55 + F.feuille * 2 : F.gen === 'frondes' ? F.h + F.len * 0.7 : F.gen === 'conifere' ? F.h * 1.05 : F.gen === 'liane' ? F.h : F.h * 1.15;
    return hauteur / Math.max(0.12, rel);
  }
  return { VERSION: '1.0.0', create, update, arroser, draw, echelle, FORME, TOL, mix };
});
